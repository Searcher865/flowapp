const TestCase = require('../models/testCaseModel');
const Element = require('../models/elementModel'); // Import Element model
const AppError = require('../utils/AppError');
const Instance = require('../models/instanceModel');
const logger = require('../config/logger');
const mongoose = require('mongoose'); // Import mongoose

// Helper function to distribute elements into folderElements and testcaseElements
async function distributeElements(elements) {
  const folderElements = [];
  const testcaseElements = [];

  for (const el of elements) {
    const elementData = await Element.findById(el.nodeId);
    if (elementData) {
      if (elementData.type === 'folder') {
        folderElements.push(el);
      } else {
        testcaseElements.push(el);
      }
    }
    if (el.elements && Array.isArray(el.elements)) {
        const distributedChildren = await distributeElements(el.elements);
        el.elements = distributedChildren;
    }
  }

  return { folderElements, testcaseElements };
}

// Helper function to find a parent element recursively
function findParentInTestCase(elements, parentNodeId, parentSequenceNumber = null) {
  const allElements = [...(elements.folderElements || []), ...(elements.testcaseElements || [])];
  for (const el of allElements) {
    // If a specific parent sequence is required, match it
    if (parentSequenceNumber !== null) {
      if (el.nodeId === parentNodeId && el.sequenceNumber === parentSequenceNumber) {
        return el;
      }
    } else { // Otherwise, find the first match by nodeId
      if (el.nodeId === parentNodeId) {
        return el;
      }
    }

    if (el.elements) {
      const found = findParentInTestCase(el.elements, parentNodeId, parentSequenceNumber);
      if (found) {
        return found;
      }
    }
  }
  return null;
}

function mergeChildren(existingChildren, newChildren) {
  if (!existingChildren || !newChildren) return;

  const existingChildrenMap = new Map(existingChildren.map(child => {
    const key = child.testcaseID ? child.testcaseID.toString() : (child._id ? child._id.toString() : null);
    if (!key) return [null, null];
    return [key, child];
  }).filter(item => item[0]));

  for (const newChild of newChildren) {
    const newKey = newChild.testcaseID ? newChild.testcaseID.toString() : (newChild._id ? newChild._id.toString() : null);
    if (!newKey) continue;

    if (!existingChildrenMap.has(newKey)) {
      existingChildren.push(newChild);
    } else {
      // Recursively merge children if the node already exists
      const existingChild = existingChildrenMap.get(newKey);
      mergeChildren(existingChild.children, newChild.children);
    }
  }
}

const TestCaseTreeLevel = require('../models/testCaseTreeLevelModel');
const TestCaseTreeService = require('./testCaseTreeService'); // Import TestCaseTreeService
const processSteps = require('../logic/stepProcessor'); // Import the new step processor

class TestCaseService {
  constructor(testCaseTreeProcessorService) {
    this.testCaseTreeProcessorService = testCaseTreeProcessorService;
    this.testCaseTreeService = new TestCaseTreeService(); // Instantiate TestCaseTreeService
  }

  async createTestCase(testCaseData) {
    if (testCaseData.elements) {
      testCaseData.elements = await distributeElements(testCaseData.elements);
    }
    const newTestCase = await TestCase.create(testCaseData);

    // Trigger the tree processing after creating a test case
    if (this.testCaseTreeProcessorService) {
      this.testCaseTreeProcessorService.processAndStoreTree().catch(err => {
        logger.error("Error processing tree after creating test case:", err);
      });
    }

    return newTestCase;
  }

  async getAllTestCases() {
    const testCases = await TestCase.find();
    return testCases;
  }

  async getTestCaseById(id) {
    const testCase = await TestCase.findById(id);
    if (!testCase) {
      throw new AppError('No test case found with that ID', 404);
    }
    return testCase;
  }

  async updateTestCase(id, updateData) {
    if (updateData.elements) {
        // If elements are provided as a flat array, distribute them
        if(Array.isArray(updateData.elements)) {
            updateData.elements = await distributeElements(updateData.elements);
        }
    }
    const testCase = await TestCase.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });
    if (!testCase) {
      throw new AppError('No test case found with that ID', 404);
    }

    if (this.testCaseTreeProcessorService) {
      this.testCaseTreeProcessorService.processAndStoreTree().catch(err => {
        logger.error("Error processing tree after updating test case:", err);
      });
    }

    return testCase;
  }

  async deleteTestCase(id) {
    const testCase = await TestCase.findById(id);
    if (!testCase) {
      throw new AppError('No test case found with that ID', 404);
    }

    // Get all steps (edges) associated with the test case being deleted
    const stepsInDeletedTestCase = testCase.steps; // This is an array of ObjectIds

    await TestCase.findByIdAndDelete(id); // Delete the test case itself

    // Also delete from the test case tree levels
    await TestCaseTreeLevel.deleteMany({ "nodeData.testcaseID": id });

    let deletedEdgeIds = [];

    // Now, for each step that was in the deleted test case, check if it's orphaned.
    if (stepsInDeletedTestCase && stepsInDeletedTestCase.length > 0) {
      // Find all test cases that are NOT the one being deleted
      const otherTestCases = await TestCase.find({ _id: { $ne: id } });
      const otherTestCaseStepIds = new Set();

      // Collect all step IDs from other test cases
      otherTestCases.forEach(tc => {
        tc.steps.forEach(stepId => otherTestCaseStepIds.add(stepId.toString()));
      });

      for (const stepId of stepsInDeletedTestCase) {
        // If this stepId is NOT found in any other test case's steps array, it's orphaned
        if (!otherTestCaseStepIds.has(stepId.toString())) {
          await Element.findByIdAndDelete(stepId); // Delete the orphaned edge
          deletedEdgeIds.push(stepId.toString());
        }
      }
    }

    // Trigger the tree processing after deleting a test case
    if (this.testCaseTreeProcessorService) {
      this.testCaseTreeProcessorService.processAndStoreTree({ notify: false }).catch(err => {
        logger.error("Error processing tree after deleting test case:", err);
      });
    }

    return { deletedEdgeIds };
  }

  async duplicateTestCase(id) {
    const originalTestCase = await TestCase.findById(id).lean(); // Use .lean() for a plain JS object
    if (!originalTestCase) {
      throw new AppError('No test case found with that ID', 404);
    }

    // Create a deep copy and remove the _id to allow for a new one to be generated
    const newTestCaseData = { ...originalTestCase };
    delete newTestCaseData._id;

    // Modify the name
    newTestCaseData.name = `${originalTestCase.name} (copy)`;

    // Create and save the new test case
    const newTestCase = await TestCase.create(newTestCaseData);

    if (this.testCaseTreeProcessorService) {
      this.testCaseTreeProcessorService.processAndStoreTree().catch(err => {
        logger.error("Error processing tree after duplicating test case:", err);
      });
    }

    return newTestCase;
  }

  async removeElementById(testCaseId, elementId) {
    const testCase = await TestCase.findById(testCaseId);
    if (!testCase) {
      throw new AppError('No test case found with that ID', 404);
    }

    let removedNodeId = null;

    function findAndRenumber(elements) {
      let removed = false;
      for (const arr of [elements.folderElements, elements.testcaseElements]) {
        if (!arr) continue;
        const index = arr.findIndex(el => el._id.toString() === elementId);
        if (index !== -1) {
          removedNodeId = arr[index].nodeId; // Capture the nodeId
          arr.splice(index, 1);
          removed = true;
          break;
        }
      }

      if (removed) {
        const allElements = [
          ...(elements.folderElements || []),
          ...(elements.testcaseElements || [])
        ].sort((a, b) => a.sequenceNumber - b.sequenceNumber);

        allElements.forEach((el, i) => {
          el.sequenceNumber = i + 1;
        });
        return true;
      }

      const allElements = [...(elements.folderElements || []), ...(elements.testcaseElements || [])];
      for (const el of allElements) {
        if (el.elements && findAndRenumber(el.elements)) {
          return true;
        }
      }
      return false;
    }

    const found = findAndRenumber(testCase.elements);

    if (!found) {
      throw new AppError('Element not found in this test case', 404);
    }

    // If an element was removed, update its testCases array
    if (removedNodeId) {
      await Element.findByIdAndUpdate(removedNodeId, { $pull: { testCases: testCaseId } });
    }

    await testCase.save();

    if (this.testCaseTreeProcessorService) {
      this.testCaseTreeProcessorService.processAndStoreTree().catch(err => {
        logger.error("Error processing tree after removing an element:", err);
      });
    }

    return testCase;
  }

  async editElementById(testCaseId, elementId, newNumberStr) {
    logger.info(`[editElementById] Called with testCaseId: ${testCaseId}, elementId: ${elementId}, newNumberStr: ${newNumberStr}`);
    const newNumber = parseInt(newNumberStr, 10);
    if (isNaN(newNumber) || newNumber < 1) {
      logger.error(`[editElementById] Invalid new sequence number provided: ${newNumberStr}`);
      throw new AppError('Invalid new sequence number provided', 400);
    }

    const testCase = await TestCase.findById(testCaseId);
    if (!testCase) {
      logger.error(`[editElementById] No test case found with that ID: ${testCaseId}`);
      throw new AppError('No test case found with that ID', 404);
    }

    // Recursive helper to find and edit the element
    async function findAndEdit(elements, currentPath = '') {
        logger.info(`[findAndEdit] Entering at path: ${currentPath}`);
        const allElements = [...(elements.folderElements || []), ...(elements.testcaseElements || [])];
        let elementToEdit = null;

        // Find the element to edit
        for (const arr of [elements.folderElements, elements.testcaseElements]) {
            if (!arr) continue;
            const found = arr.find(el => el._id.toString() === elementId);
            if (found) {
                elementToEdit = found;
                break;
            }
        }

        if (elementToEdit) {
            const oldNumber = elementToEdit.sequenceNumber;
            logger.info(`[findAndEdit] Element ${elementToEdit._id} (nodeId: ${elementToEdit.nodeId}): oldNumber=${oldNumber}, newNumber=${newNumber}`);
            
            const allSiblings = [...(elements.folderElements || []), ...(elements.testcaseElements || [])];
            const elementIndex = allSiblings.findIndex(el => el._id.toString() === elementId);
            
            if (elementIndex === -1) {
                return false; // Should not happen if elementToEdit was found
            }

            const [movedElement] = allSiblings.splice(elementIndex, 1);

            let insertIndex = newNumber - 1;
            if (insertIndex < 0) insertIndex = 0;
            if (insertIndex > allSiblings.length) insertIndex = allSiblings.length;

            allSiblings.splice(insertIndex, 0, movedElement);

            allSiblings.forEach((el, index) => {
                el.sequenceNumber = index + 1;
            });

            const nodeIds = allSiblings.map(el => el.nodeId);
            const elementDetails = await Element.find({ '_id': { $in: nodeIds } }).lean();
            const elementMap = new Map(elementDetails.map(el => [el._id.toString(), el]));

            const newFolderElements = [];
            const newTestcaseElements = [];

            allSiblings.forEach(el => {
                const detail = elementMap.get(el.nodeId.toString());
                if (detail.type === 'folder') {
                    newFolderElements.push(el);
                } else {
                    newTestcaseElements.push(el);
                }
            });

            elements.folderElements = newFolderElements;
            elements.testcaseElements = newTestcaseElements;
            
            return true;
        }

        // Recurse into nested elements
        for (const el of allElements) {
            if (el.elements) {
                logger.info(`[findAndEdit] Recursing into element ${el._id} (nodeId: ${el.nodeId}) at path: ${currentPath}/${el._id}`);
                if (await findAndEdit(el.elements, `${currentPath}/${el._id}`)) {
                    return true; // Found and edited in a sub-array
                }
            }
        }
        logger.info(`[findAndEdit] Exiting at path: ${currentPath}. Element not found here.`);
        return false; // Not found
    }

    const found = await findAndEdit(testCase.elements);

        // Mark the 'elements' field as modified so Mongoose saves the changes
        testCase.markModified('elements');
        await testCase.save();

    if (this.testCaseTreeProcessorService) {
      this.testCaseTreeProcessorService.processAndStoreTree().catch(err => {
        logger.error("Error processing tree after editing an element:", err);
      });
    }

    return testCase;
  }

  async addNodeToTestCase(testCaseId, nodeId, chosenParentSequenceNumber = null) {
    const testCase = await TestCase.findById(testCaseId);
    if (!testCase) {
      throw new AppError('No test case found with that ID', 404);
    }
    
    if (!testCase.elements) {
        testCase.elements = { folderElements: [], testcaseElements: [] };
    }

    const nodeToAdd = await Element.findById(nodeId);
    if (!nodeToAdd) {
      throw new AppError('Node to add not found', 404);
    }

    // Add the testCaseId to the element's testCases array
    await Element.findByIdAndUpdate(nodeId, { $addToSet: { testCases: testCaseId } });

    // Case 1: Node has a parent (it's a nested node)
    if (nodeToAdd.parentNode) {
      const parentElementInTestCase = findParentInTestCase(testCase.elements, nodeToAdd.parentNode.toString(), chosenParentSequenceNumber);

      if (!parentElementInTestCase) {
        throw new AppError('Прежде чем добавить вложенный элемент в тест кейс, добавьте request в тест кейс', 400);
      }

      if (!parentElementInTestCase.elements) {
        parentElementInTestCase.elements = { folderElements: [], testcaseElements: [] };
      }

      const allChildElements = [
        ...(parentElementInTestCase.elements.folderElements || []),
        ...(parentElementInTestCase.elements.testcaseElements || [])
      ];
      const maxChildSequence = allChildElements.reduce((max, el) => Math.max(max, el.sequenceNumber), 0);
      const newChildSequence = maxChildSequence + 1;

      const targetArray = nodeToAdd.type === 'folder' ? parentElementInTestCase.elements.folderElements : parentElementInTestCase.elements.testcaseElements;
      targetArray.push({ nodeId, sequenceNumber: newChildSequence });
      await testCase.save();
      
      return testCase;
    }

    // Case 2: Node is a top-level node
    const allTopLevelElements = [
      ...(testCase.elements.folderElements || []),
      ...(testCase.elements.testcaseElements || [])
    ];
    const maxSequenceNumber = allTopLevelElements.reduce((max, el) => Math.max(max, el.sequenceNumber), 0);
    const sequenceNumber = maxSequenceNumber + 1;

    const targetArray = nodeToAdd.type === 'folder' ? testCase.elements.folderElements : testCase.elements.testcaseElements;
    targetArray.push({ nodeId, sequenceNumber });
    await testCase.save();

    if (this.testCaseTreeProcessorService) {
      this.testCaseTreeProcessorService.processAndStoreTree().catch(err => {
        logger.error("Error processing tree after adding a node:", err);
      });
    }

    return testCase;
  }

  async generateEdgesForTestCase(testCaseId) {
    const testCase = await this.getTestCaseById(testCaseId);
    if (!testCase) {
      throw new AppError('No test case found with that ID', 404);
    }

    let flowId = testCase.flowId; // Assuming flowId is directly on the testCase or can be derived
    if (!flowId) {
      // Attempt to get flowId from the first element if not directly on testCase
      if (testCase.elements && testCase.elements.folderElements && testCase.elements.folderElements.length > 0) {
        const firstElement = await Element.findById(testCase.elements.folderElements[0].nodeId).lean();
        if (firstElement) {
          flowId = firstElement.flowId;
        }
      } else if (testCase.elements && testCase.elements.testcaseElements && testCase.elements.testcaseElements.length > 0) {
        const firstElement = await Element.findById(testCase.elements.testcaseElements[0].nodeId).lean();
        if (firstElement) {
          flowId = firstElement.flowId;
        }
      }
    }

    if (!flowId) {
      throw new AppError('Flow ID not found for test case elements', 400);
    }

    return await processSteps(testCase, flowId);
  }

  async getTestCasesByInstanceId(instanceId) {
    const elements = await Element.find({ instanceId });
    if (!elements.length) {
      return [];
    }

    const elementIds = elements.map(el => el._id.toString());
    const allTestCases = await TestCase.find().lean();

    const checkNodeId = (elements, ids) => {
        const allElements = [...(elements.folderElements || []), ...(elements.testcaseElements || [])];
        for (const el of allElements) {
            if (ids.includes(el.nodeId.toString())) {
            return true;
            }
            if (el.elements) {
            if (checkNodeId(el.elements, ids)) {
                return true;
            }
            }
        }
        return false;
    };

    const filteredTestCases = allTestCases.filter(tc => 
      tc.elements && checkNodeId(tc.elements, elementIds)
    );

    return filteredTestCases;
  }

  async getTestCasesByElementId(elementId) {
    const allTestCases = await TestCase.find().lean();

    const checkNodeId = (elements, id) => {
        const allElements = [...(elements.folderElements || []), ...(elements.testcaseElements || [])];
        for (const el of allElements) {
            if (el.nodeId.toString() === id) {
            return true;
            }
            if (el.elements) {
            if (checkNodeId(el.elements, id)) {
                return true;
            }
            }
        }
        return false;
    };

    const filteredTestCases = allTestCases.filter(tc => 
      tc.elements && checkNodeId(tc.elements, elementId)
    );

    return filteredTestCases;
  }

  async getTestCasesByEdgeId(edgeId) {
    const testCases = await TestCase.find({ steps: edgeId }).lean();
    return testCases;
  }

  async getTestCaseDetails(id) {
    const testCase = await TestCase.findById(id).lean();
    if (!testCase) {
      throw new AppError('No test case found with that ID', 404);
    }

    const nodeIds = new Set();
    const collectNodeIds = (elements) => {
      if (!elements) return;
      const allElements = [...(elements.folderElements || []), ...(elements.testcaseElements || [])];
      for (const el of allElements) {
        if (el.nodeId) nodeIds.add(el.nodeId);
        if (el.elements) {
          collectNodeIds(el.elements);
        }
      }
    };
    collectNodeIds(testCase.elements);

    const elements = await Element.find({ _id: { $in: Array.from(nodeIds) } }).lean();
    const elementMap = new Map(elements.map(el => [el._id.toString(), el]));

    const instanceIds = elements.map(el => el.instanceId).filter(id => id);
    const instances = await Instance.find({ _id: { $in: instanceIds } }).lean();
    const instanceMap = new Map(instances.map(inst => [inst._id.toString(), inst]));

    const buildDetails = (elements) => {
      if (!elements || !elements.testcaseElements) return [];
      return elements.testcaseElements.map(el => {
        const fullEl = elementMap.get(el.nodeId.toString());
        if (!fullEl || fullEl.type !== 'request' || !fullEl.instanceId) return null;

        const instance = instanceMap.get(fullEl.instanceId.toString());
        if (!instance) return null;

        const requestChildren = {
          requestName: null,
          headers: [],
          body: null,
          preScripts: [],
          postScripts: [],
        };

        if (el.elements) {
          const childElements = [...(el.elements.folderElements || []), ...(el.elements.testcaseElements || [])];
          for (const child of childElements) {
            const childElement = elementMap.get(child.nodeId.toString());
            if (!childElement || !childElement.instanceId) continue;
            
            const childInstance = instanceMap.get(childElement.instanceId.toString());
            if (!childInstance) continue;

            switch (childElement.type) {
              case 'request-name':
                if (childInstance.name) requestChildren.requestName = { name: childInstance.name, instanceId: childInstance.id };
                break;
              case 'headers':
                if (childInstance.name) requestChildren.headers.push({ name: childInstance.name, instanceId: childInstance.id });
                break;
              case 'body':
                if (childInstance.name) requestChildren.body = { name: childInstance.name, instanceId: childInstance.id };
                break;
              case 'pre-script':
                if (childInstance.name) requestChildren.preScripts.push({ name: childInstance.name, instanceId: childInstance.id });
                break;
              case 'post-script':
                if (childInstance.name) requestChildren.postScripts.push({ name: childInstance.name, instanceId: childInstance.id });
                break;
            }
          }
        }

        return {
          name: instance.name,
          method: instance.data?.method,
          sequenceNumber: el.sequenceNumber,
          nodeId: el.nodeId,
          id: el._id,
          children: requestChildren,
        };
      }).filter(Boolean).sort((a, b) => a.sequenceNumber - b.sequenceNumber);
    };

    const detailedRequests = buildDetails(testCase.elements);

    return { ...testCase, requests: detailedRequests };
  }

  async getTestCaseTreeForElement(elementId) {
    logger.info(`[TestCaseService] getTestCaseTreeForElement called for elementId: ${elementId}`);

    // 1. Find all test cases that contain the given elementId.
    const matchingTestCases = await TestCase.find({
      $or: [
        { "elements.folderElements.nodeId": elementId },
        { "elements.testcaseElements.nodeId": elementId },
        { "elements.folderElements.elements.folderElements.nodeId": elementId },
        { "elements.folderElements.elements.testcaseElements.nodeId": elementId },
        { "elements.testcaseElements.elements.folderElements.nodeId": elementId },
        { "elements.testcaseElements.elements.testcaseElements.nodeId": elementId },
      ]
    }).lean();

    logger.info(`[TestCaseService] Found ${matchingTestCases.length} matching test cases.`);

    if (matchingTestCases.length === 0) {
      return [];
    }

    const testCaseObjectIds = matchingTestCases.map(tc => new mongoose.Types.ObjectId(tc._id));
    logger.info(`[TestCaseService] Matching testCaseObjectIds: ${JSON.stringify(testCaseObjectIds)}`);

    // 2. Find all TestCaseTreeLevel documents that belong to these test cases and their ancestors.
    const allRelevantTreeLevels = new Map();
    const initialTreeLevels = await TestCaseTreeLevel.find({ "nodeData.testcaseID": { $in: testCaseObjectIds } }).lean();

    for (const node of initialTreeLevels) {
      allRelevantTreeLevels.set(node._id, node);
    }

    let parentHashesToFetch = new Set(initialTreeLevels.map(node => node.parentPathHash).filter(Boolean));

    while (parentHashesToFetch.size > 0) {
      const currentParentHashes = Array.from(parentHashesToFetch);
      parentHashesToFetch.clear();

      const parentNodes = await TestCaseTreeLevel.find({ _id: { $in: currentParentHashes } }).lean();

      for (const parentNode of parentNodes) {
        if (!allRelevantTreeLevels.has(parentNode._id)) {
          allRelevantTreeLevels.set(parentNode._id, parentNode);
          if (parentNode.parentPathHash) {
            parentHashesToFetch.add(parentNode.parentPathHash);
          }
        }
      }
    }

    const treeLevels = Array.from(allRelevantTreeLevels.values());
    logger.info(`[TestCaseService] Found ${treeLevels.length} total relevant tree levels.`);

    // 3. Build the tree structure.
    const nodes = {};
    const tree = [];

    // Initialize all nodes in a map for easy lookup
    treeLevels.forEach(node => {
      nodes[node._id] = {
        ...node.nodeData,
        _id: node._id,
        idHash: node._id,
        children: []
      };
    });

    // Build the tree by assigning children to their parents
    treeLevels.forEach(node => {
      if (node.parentPathHash && nodes[node.parentPathHash]) {
        // Ensure children array exists
        if (!nodes[node.parentPathHash].children) {
          nodes[node.parentPathHash].children = [];
        }
        nodes[node.parentPathHash].children.push(nodes[node._id]);
      } else if (!node.parentPathHash) { // This is a root node
        tree.push(nodes[node._id]);
      }
    });

    // Sort children for consistent output (optional, but good for debugging/testing)
    const sortChildren = (nodeList) => {
      nodeList.sort((a, b) => a.order - b.order);
      nodeList.forEach(node => {
        if (node.children && node.children.length > 0) {
          sortChildren(node.children);
        }
      });
    };

    sortChildren(tree);

    logger.info(`[TestCaseService] Final tree has ${tree.length} root nodes.`);
    return tree;
  }

  async getTestCaseTreeByInstance(instanceId) {
    logger.info(`[TestCaseService] getTestCaseTreeByInstance called for instanceId: ${instanceId}`);
    // 1. Find all elements with the same instanceId
    const elementsWithSameInstance = await Element.find({ instanceId }).lean();
    logger.info(`[TestCaseService] Found ${elementsWithSameInstance.length} elements with instanceId ${instanceId}.`);
    if (!elementsWithSameInstance.length) {
        return [];
    }
    const elementIdsWithSameInstance = elementsWithSameInstance.map(el => el._id.toString());

    // 2. Find all test cases that contain any of these elements
    const allTestCases = await TestCase.find().lean();
    const matchingTestCases = [];

    const findElementInTestCase = (elements, targetElementIds) => {
        if (!elements) return false;
        const allElements = [...(elements.folderElements || []), ...(elements.testcaseElements || [])];
        for (const el of allElements) {
            if (el.nodeId && targetElementIds.includes(el.nodeId.toString())) {
                return true;
            }
            if (el.elements && findElementInTestCase(el.elements, targetElementIds)) {
                return true;
            }
        }
        return false;
    };

    for (const tc of allTestCases) {
        if (tc.elements && findElementInTestCase(tc.elements, elementIdsWithSameInstance)) {
            matchingTestCases.push(tc);
        }
    }
    logger.info(`[TestCaseService] Found ${matchingTestCases.length} matching test cases for instanceId ${instanceId}.`);

    // 3. Build the tree structure
    const consolidatedRootNodes = new Map();

    for (const tc of matchingTestCases) {
        const individualTree = await this.testCaseTreeService.buildTreeForSingleTestCase(tc._id);
        if (individualTree && individualTree.length > 0) {
            for (const rootNode of individualTree) {
                const rootKey = rootNode.testcaseID ? rootNode.testcaseID.toString() : (rootNode._id ? rootNode._id.toString() : null);
                if (!rootKey) continue;

                if (!consolidatedRootNodes.has(rootKey)) {
                    consolidatedRootNodes.set(rootKey, rootNode);
                } else {
                    const existingRoot = consolidatedRootNodes.get(rootKey);
                    mergeChildren(existingRoot.children, rootNode.children);
                }
            }
        }
    }

    const finalTree = Array.from(consolidatedRootNodes.values());
    logger.info(`[TestCaseService] getTestCaseTreeByInstance returning finalTree with ${finalTree.length} root nodes.`);
    return finalTree;
  }

  async getTestCaseTreeRootsByInstance(instanceId) {
    const fullTree = await this.getTestCaseTreeByInstance(instanceId);

    const rootNodesWithoutChildren = fullTree.map(node => {
        const { children, ...rest } = node;
        return rest;
    });

    return rootNodesWithoutChildren;
  }

  async getTestCaseTreeChildrenByInstance(instanceId, parentPathHash) {
    const fullTree = await this.getTestCaseTreeByInstance(instanceId);

    let foundNode = null;

    const findNode = (nodes, targetId) => {
      for (const node of nodes) {
        const key = node.testcaseID ? node.testcaseID.toString() : (node._id ? node._id.toString() : null);
        if (key === targetId) {
          foundNode = node;
          return true;
        }
        if (node.children && node.children.length > 0) {
          if (findNode(node.children, targetId)) {
            return true;
          }
        }
      }
      return false;
    };

    findNode(fullTree, parentPathHash);

    if (foundNode && foundNode.children) {
      // Return a shallow copy of the direct children, without their nested children arrays
      const directChildren = foundNode.children.map(child => {
        const { children, ...rest } = child;
        return rest;
      });
      return directChildren;
    } else {
      return [];
    }
  }

  async getTestCaseTreeRootsForElement(elementId) {
    logger.info(`[TestCaseService] getTestCaseTreeRootsForElement called for elementId: ${elementId}`);
    const fullTree = await this.getTestCaseTreeForElement(elementId);

    const rootNodesWithoutChildren = fullTree.map(node => {
      const { children, ...rest } = node; // Destructure to exclude children
      return rest;
    });

    logger.info(`[TestCaseService] Returning rootNodes for element ${elementId}:`, rootNodesWithoutChildren);
    return rootNodesWithoutChildren;
  }

  async getTestCaseTreeChildrenForElement(elementId, parentPathHash) {
    logger.info(`[TestCaseService] getTestCaseTreeChildrenForElement called for elementId: ${elementId}, parentPathHash: ${parentPathHash}`);
    const fullTree = await this.getTestCaseTreeForElement(elementId);

    let foundNode = null;

    const findNode = (nodes, targetId) => {
      for (const node of nodes) {
        const key = node.testcaseID ? node.testcaseID.toString() : (node._id ? node._id.toString() : null);
        if (key === targetId) {
          foundNode = node;
          return true;
        }
        if (node.children && node.children.length > 0) {
          if (findNode(node.children, targetId)) {
            return true;
          }
        }
      }
      return false;
    };

    findNode(fullTree, parentPathHash);

    if (foundNode && foundNode.children) {
      // Return a shallow copy of the direct children, without their nested children arrays
      const directChildren = foundNode.children.map(child => {
        const { children, ...rest } = child;
        return rest;
      });
      logger.info(`[TestCaseService] Returning direct children for parentPathHash ${parentPathHash}:`, directChildren);
      return directChildren;
    } else {
      logger.info(`[TestCaseService] Node with parentPathHash ${parentPathHash} not found or has no children.`);
      return [];
    }
  }
}

module.exports = TestCaseService;
