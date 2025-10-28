const TestCase = require('../models/testCaseModel');
const Element = require('../models/elementModel');
const { AppError } = require('../utils/AppError');
const Instance = require('../models/instanceModel');
const logger = require('../config/logger');
const { v4: uuidv4 } = require('uuid');

function parsePostmanUrl(urlString) {
  if (!urlString) {
    return { raw: "", host: [""], path: [] };
  }
  const url = {
    raw: urlString,
  };
  let urlWithoutProtocol = urlString;

  if (urlString.startsWith('https://')) {
    url.protocol = 'https';
    urlWithoutProtocol = urlString.substring(8);
  } else if (urlString.startsWith('http://')) {
    url.protocol = 'http';
    urlWithoutProtocol = urlString.substring(7);
  }

  const parts = urlWithoutProtocol.split('/');
  url.host = parts.length > 0 ? [parts[0]] : [''];
  url.path = parts.slice(1);
  return url;
}

class ExportService {

  _buildRequestItem(fullElement, testCaseElement, hasPapi, hasSpa, elementsMap, instancesMap) {
    if (!fullElement.instanceId) {
      logger.error(`Element with ID ${fullElement._id} is missing instanceId.`);
      return null;
    }

    const instance = instancesMap.get(fullElement.instanceId.toString());
    if (!instance) {
      logger.error(`Instance not found for instanceId: ${fullElement.instanceId}`);
      return null;
    }

    const instanceData = instance.data || {};
    const instanceName = instance.name || 'Request';

    const requestItem = {
      id: uuidv4(),
      name: instanceName,
      event: [],
      request: {
        method: instanceData.method || 'GET',
        header: [],
      },
      response: []
    };

    let urlObject;
    if (hasPapi && instanceData.urlPapi) {
      urlObject = parsePostmanUrl(instanceData.urlPapi);
    } else if (hasSpa && instanceData.urlSpaApi) {
      urlObject = parsePostmanUrl(instanceData.urlSpaApi);
    } else {
      urlObject = parsePostmanUrl(instanceData.url || '');
    }
    requestItem.request.url = urlObject;

    if (testCaseElement.elements) {
      const children = [...(testCaseElement.elements.folderElements || []), ...(testCaseElement.elements.testcaseElements || [])].sort((a, b) => a.sequenceNumber - b.sequenceNumber);
      const allPreScriptInstances = [];
      const allPostScriptInstances = [];

      for (const child of children) {
        const childElement = elementsMap.get(child.nodeId);
        if (!childElement || !childElement.instanceId) continue;

        const childInstance = instancesMap.get(childElement.instanceId.toString());
        if (!childInstance) continue;

        switch (childElement.type) {
          case 'request-name':
            requestItem.name = childInstance.name || requestItem.name;
            break;
          case 'headers':
            if (childInstance.data && Array.isArray(childInstance.data.headers)) {
              childInstance.data.headers.forEach(header => {
                if (header.key) {
                  requestItem.request.header.push({ key: header.key, value: header.value, type: 'text' });
                }
              });
            }
            break;
          case 'body':
            if (childInstance.data && childInstance.data.content) {
              requestItem.request.body = {
                mode: 'raw',
                raw: childInstance.data.content,
                options: { raw: { language: 'json' } }
              };
            }
            break;
          case 'pre-script':
            allPreScriptInstances.push(childInstance);
            break;
          case 'post-script':
            allPostScriptInstances.push(childInstance);
            break;
        }
      }

      const processScripts = (scriptInstances, listenType) => {
        if (scriptInstances.length === 0) return;

        const finalScriptLines = [];
        for (const scriptInstance of scriptInstances) {
          if (!scriptInstance.data || !Array.isArray(scriptInstance.data.blocks)) continue;

          // Get variations from the main script instance
          const scriptVariations = new Map();
          if (Array.isArray(scriptInstance.data.variations)) {
            scriptInstance.data.variations.forEach(variation => {
              scriptVariations.set(variation.name, variation);
            });
          }

          // Pass 1: Process code-blocks with their own variations
          const processedBlocks = scriptInstance.data.blocks.map(block => {
            if (block.type === 'custom') {
              return block.text || '';
            }

            if (block.type === 'code-block' && block.codeBlockId) {
              const codeBlockInstance = instancesMap.get(block.codeBlockId.toString());
              if (!codeBlockInstance?.data) return '';

              let processedContent = codeBlockInstance.data.content || '';
              
              // Apply ONLY the code-block's own variations
              if (Array.isArray(codeBlockInstance.data.variations)) {
                codeBlockInstance.data.variations.forEach(variation => {
                    const placeholder = `%%${variation.name}%%`;
                    const replacementCode = hasPapi ? variation.papiCode : (hasSpa ? variation.spaCode : '');
                    processedContent = processedContent.replaceAll(placeholder, replacementCode || '');
                });
              }
              return processedContent;
            }
            return '';
          });

          // Join partially processed blocks
          let singleScriptText = processedBlocks.join('\n');

          // Pass 2: Apply script-level variations to the entire script
          // This handles placeholders in custom text and enforces precedence
          scriptVariations.forEach((variation, name) => {
            const placeholder = `%%${name}%%`;
            const replacementCode = hasPapi ? variation.papiCode : (hasSpa ? variation.spaCode : '');
            singleScriptText = singleScriptText.replaceAll(placeholder, replacementCode || '');
          });

          finalScriptLines.push(singleScriptText);
        }

        const combinedScript = finalScriptLines.join('\n\n// -- New Script --\n\n');
        if (combinedScript) {
          requestItem.event.push({ 
            listen: listenType, 
            script: { 
              exec: combinedScript.split('\n'), 
              type: 'text/javascript',
              packages: {},
              requests: {}
            } 
          });
        }
      };

      processScripts(allPreScriptInstances, 'prerequest');
      processScripts(allPostScriptInstances, 'test');
    }
    return requestItem;
  }

  async generatePostmanCollection(testCaseIds = []) {
    let allTestCases = await TestCase.find().lean();
    
    // Filter test cases if specific IDs are provided
    if (testCaseIds && testCaseIds.length > 0) {
      allTestCases = allTestCases.filter(tc => testCaseIds.includes(tc._id.toString()));
    }

    const allElements = await Element.find().lean();
    const allInstances = await Instance.find().lean();

    const elementsMap = new Map(allElements.map(el => [el._id.toString(), el]));
    const instancesMap = new Map(allInstances.map(inst => [inst._id.toString(), inst]));

    const collection = {
      info: { _postman_id: uuidv4(), name: "Base collection", schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json" },
      item: [],
    };

    for (const testCase of allTestCases) {
      const testCaseElementsMap = new Map();
      const flattenElements = (elements) => {
        if (!Array.isArray(elements)) return;
        for (const el of elements) {
          testCaseElementsMap.set(el.nodeId, el);
          if (el.elements) flattenElements(el.elements);
        }
      };
      flattenElements(testCase.elements);

      const hasPapi = Array.from(testCaseElementsMap.values()).some(el => {
        const fullElement = elementsMap.get(el.nodeId);
        if (!fullElement || !fullElement.instanceId) return false;
        const instance = instancesMap.get(fullElement.instanceId.toString());
        return instance?.type === 'folder' && instance?.name === 'PAPI';
      });

      const hasSpa = Array.from(testCaseElementsMap.values()).some(el => {
        const fullElement = elementsMap.get(el.nodeId);
        if (!fullElement || !fullElement.instanceId) return false;
        const instance = instancesMap.get(fullElement.instanceId.toString());
        return instance?.type === 'folder' && instance?.name === 'SPA';
      });

      let currentParentItem = collection;
      const sortedElements = [...testCase.elements].sort((a, b) => a.sequenceNumber - b.sequenceNumber);

      for (const testCaseElement of sortedElements) {
        const fullElement = elementsMap.get(testCaseElement.nodeId);
        if (!fullElement) continue;

        if (fullElement.type === 'folder') {
          const instance = instancesMap.get(fullElement.instanceId.toString());
          const folderName = instance ? instance.name : (fullElement.data.label || 'Folder');
          let folderItem = currentParentItem.item.find(item => item.name === folderName && item.item);
          if (!folderItem) {
            folderItem = { name: folderName, item: [] };
            currentParentItem.item.push(folderItem);
          }
          currentParentItem = folderItem;
        } else if (fullElement.type === 'request') {
          const requestItem = this._buildRequestItem(fullElement, testCaseElement, hasPapi, hasSpa, elementsMap, instancesMap);
          if (requestItem) {
            currentParentItem.item.push(requestItem);
          }
        }
      }
    }
    return collection;
  }

  async prepareSingleRequest(testCaseId, testCaseElementId) {
    const testCase = await TestCase.findById(testCaseId).lean();
    if (!testCase) throw new AppError('Test case not found', 404);

    logger.info('testCase.elements:', JSON.stringify(testCase.elements, null, 2));
    logger.info('testCaseElementId:', testCaseElementId);


    const allElements = await Element.find().lean();
    const allInstances = await Instance.find().lean();
    const elementsMap = new Map(allElements.map(el => [el._id.toString(), el]));
    const instancesMap = new Map(allInstances.map(inst => [inst._id.toString(), inst]));

    const findElementRecursive = (elementsContainer, id) => {
      if (!elementsContainer) return null;

      const allElements = [...(elementsContainer.folderElements || []), ...(elementsContainer.testcaseElements || [])];

      for (const el of allElements) {
        if (el._id.toString() === id) return el;
        if (el.elements) {
          const found = findElementRecursive(el.elements, id);
          if (found) return found;
        }
      }
      return null;
    };

    const testCaseElement = findElementRecursive(testCase.elements, testCaseElementId);
    if (!testCaseElement) throw new AppError('Test case element not found', 404);

    const fullElement = elementsMap.get(testCaseElement.nodeId);
    if (!fullElement || fullElement.type !== 'request') {
      throw new AppError('The specified element is not a request', 400);
    }

    const testCaseElementsMap = new Map();
    const flattenElements = (elementsContainer) => {
      if (!elementsContainer) return;

      const allElements = [...(elementsContainer.folderElements || []), ...(elementsContainer.testcaseElements || [])];

      for (const el of allElements) {
        testCaseElementsMap.set(el.nodeId, el);
        if (el.elements) flattenElements(el.elements);
      }
    };
    flattenElements(testCase.elements);

    const hasPapi = Array.from(testCaseElementsMap.values()).some(el => {
        const fe = elementsMap.get(el.nodeId);
        if (!fe || !fe.instanceId) return false;
        const instance = instancesMap.get(fe.instanceId.toString());
        return instance?.type === 'folder' && instance?.name === 'PAPI';
    });

    const hasSpa = Array.from(testCaseElementsMap.values()).some(el => {
        const fe = elementsMap.get(el.nodeId);
        if (!fe || !fe.instanceId) return false;
        const instance = instancesMap.get(fe.instanceId.toString());
        return instance?.type === 'folder' && instance?.name === 'SPA';
    });

    const requestItem = this._buildRequestItem(fullElement, testCaseElement, hasPapi, hasSpa, elementsMap, instancesMap);
    return requestItem;
  }
}

module.exports = new ExportService();
