const TestCase = require('../models/testCaseModel');
const Element = require('../models/elementModel');
const Instance = require('../models/instanceModel');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');
const rimraf = require('rimraf');
const logger = require('../config/logger');

const RUN_COLLECTION_BASE_DIR = path.join(__dirname, '../runCollection');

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

class NewmanExportService {
  constructor(testCaseTreeService) {
    this.testCaseTreeService = testCaseTreeService;
    if (!fs.existsSync(RUN_COLLECTION_BASE_DIR)) {
      fs.mkdirSync(RUN_COLLECTION_BASE_DIR, { recursive: true });
    }
  }

  _createOrCleanupUserRunDirectory(userEmail) {
    const sanitizedEmail = userEmail.replace(/[@.]/g, '_');
    const userRunDir = path.join(RUN_COLLECTION_BASE_DIR, sanitizedEmail);

    if (fs.existsSync(userRunDir)) {
      rimraf.sync(userRunDir);
    }

    fs.mkdirSync(userRunDir, { recursive: true });
    return userRunDir;
  }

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
        const childElement = elementsMap.get(child.nodeId.toString());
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

          const scriptVariations = new Map();
          if (Array.isArray(scriptInstance.data.variations)) {
            scriptInstance.data.variations.forEach(variation => {
              scriptVariations.set(variation.name, variation);
            });
          }

          const processedBlocks = scriptInstance.data.blocks.map(block => {
            if (block.type === 'custom') {
              return block.text || '';
            }

            if (block.type === 'code-block' && block.codeBlockId) {
              const codeBlockInstance = instancesMap.get(block.codeBlockId.toString());
              if (!codeBlockInstance?.data) return '';

              let processedContent = codeBlockInstance.data.content || '';
              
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

          let singleScriptText = processedBlocks.join('\n');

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

  async generateNewmanCollection(testCaseIds = [], environmentId, userEmail) {
    const currentRunDir = this._createOrCleanupUserRunDirectory(userEmail);
    const COLLECTION_FILE = path.join(currentRunDir, 'collection.json');

    const collection = await this.getNewmanCollectionJson(testCaseIds, environmentId, userEmail);

    fs.writeFileSync(COLLECTION_FILE, JSON.stringify(collection, null, 2));
    return COLLECTION_FILE;
  }

  async getNewmanCollectionJson(testCaseIds = [], environmentId, userEmail) {
    let tree = await this.testCaseTreeService.getTestCaseTree();

    // Filter the tree if specific testCaseIds are provided
    if (testCaseIds && testCaseIds.length > 0) {
      const filterTree = (treeItems) => {
        return treeItems.filter(item => {
          if (item.type === 'testcase') {
            return testCaseIds.includes(item.testcaseID.toString());
          } else if (item.type === 'folder') {
            item.children = filterTree(item.children);
            return item.children.length > 0;
          }
          return false;
        });
      };
      tree = filterTree(tree);
    }

    const allElements = await Element.find().lean();
    const allInstances = await Instance.find().lean();
    const allTestCases = await TestCase.find().lean();

    const elementsMap = new Map(allElements.map(el => [el._id.toString(), el]));
    const instancesMap = new Map(allInstances.map(inst => [inst._id.toString(), inst]));
    const testCasesMap = new Map(allTestCases.map(tc => [tc._id.toString(), tc]));

    const buildItems = (treeItems) => {
      return treeItems.map(item => {
        if (item.type === 'folder') {
          return {
            name: item.name,
            item: buildItems(item.children),
          };
        } else if (item.type === 'testcase') {
          const testCase = testCasesMap.get(item.testcaseID.toString());
          if (!testCase) return null;

          const hasPapi = testCase.elements?.folderElements?.some(el => {
            const fullElement = elementsMap.get(el.nodeId.toString());
            if (!fullElement || !fullElement.instanceId) return false;
            const instance = instancesMap.get(fullElement.instanceId.toString());
            return instance?.name === 'PAPI';
          }) || false;

          const hasSpa = testCase.elements?.folderElements?.some(el => {
            const fullElement = elementsMap.get(el.nodeId.toString());
            if (!fullElement || !fullElement.instanceId) return false;
            const instance = instancesMap.get(fullElement.instanceId.toString());
            return instance?.name === 'SPA';
          }) || false;

          const testCaseElements = [...(testCase.elements?.folderElements || []), ...(testCase.elements?.testcaseElements || [])].sort((a, b) => a.sequenceNumber - b.sequenceNumber);

          const requestItems = testCaseElements.map(testCaseElement => {
            const fullElement = elementsMap.get(testCaseElement.nodeId.toString());
            if (!fullElement || fullElement.type !== 'request') return null;

            return this._buildRequestItem(fullElement, testCaseElement, hasPapi, hasSpa, elementsMap, instancesMap);
          }).filter(Boolean);

          return {
            name: item.name,
            item: requestItems,
          };
        }
        return null;
      }).filter(Boolean);
    };

    const collection = {
      info: { _postman_id: uuidv4(), name: "Base collection", schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json" },
      item: buildItems(tree),
    };

    return collection;
  }

  async generatePostmanCollectionJSON() {
    let tree = await this.testCaseTreeService.getTestCaseTree();

    const allElements = await Element.find().lean();
    const allInstances = await Instance.find().lean();
    const allTestCases = await TestCase.find().lean();

    const elementsMap = new Map(allElements.map(el => [el._id.toString(), el]));
    const instancesMap = new Map(allInstances.map(inst => [inst._id.toString(), inst]));
    const testCasesMap = new Map(allTestCases.map(tc => [tc._id.toString(), tc]));

    const buildItems = (treeItems) => {
      return treeItems.map(item => {
        if (item.type === 'folder') {
          return {
            name: item.name,
            item: buildItems(item.children),
          };
        } else if (item.type === 'testcase') {
          const testCase = testCasesMap.get(item.testcaseID.toString());
          if (!testCase) return null;

          const hasPapi = testCase.elements?.folderElements?.some(el => {
            const fullElement = elementsMap.get(el.nodeId.toString());
            if (!fullElement || !fullElement.instanceId) return false;
            const instance = instancesMap.get(fullElement.instanceId.toString());
            return instance?.name === 'PAPI';
          }) || false;

          const hasSpa = testCase.elements?.folderElements?.some(el => {
            const fullElement = elementsMap.get(el.nodeId.toString());
            if (!fullElement || !fullElement.instanceId) return false;
            const instance = instancesMap.get(fullElement.instanceId.toString());
            return instance?.name === 'SPA';
          }) || false;

          const testCaseElements = [...(testCase.elements?.folderElements || []), ...(testCase.elements?.testcaseElements || [])].sort((a, b) => a.sequenceNumber - b.sequenceNumber);

          const requestItems = testCaseElements.map(testCaseElement => {
            const fullElement = elementsMap.get(testCaseElement.nodeId.toString());
            if (!fullElement || fullElement.type !== 'request') return null;

            return this._buildRequestItem(fullElement, testCaseElement, hasPapi, hasSpa, elementsMap, instancesMap);
          }).filter(Boolean);

          return {
            name: item.name,
            item: requestItems,
          };
        }
        return null;
      }).filter(Boolean);
    };

    const collection = {
      info: { _postman_id: uuidv4(), name: "Base collection", schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json" },
      item: buildItems(tree),
    };

    return collection;
  }
}

module.exports = NewmanExportService;
