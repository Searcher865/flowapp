const { NotFoundError, BadRequestError } = require('../utils/AppError');
const logger = require('../config/logger');
const TestCase = require('../models/testCaseModel');

const { isNodeVisible } = require('../utils/geometry');

class ElementService {
  constructor(elementRepository) {
    this.elementRepository = elementRepository;
  }

  _combineAndDeduplicateElements(...elementArrays) {
    const allElements = [].concat(...elementArrays.filter(arr => Array.isArray(arr)));
    const uniqueElements = [];
    const seenIds = new Set();
    for (const el of allElements) {
      if (el && el._id && !seenIds.has(el._id.toString())) {
        uniqueElements.push(el);
        seenIds.add(el._id.toString());
      }
    }
    return uniqueElements;
  }

  _identifyNodeIds(elements) {
    return elements.map(e => e._id.toString());
  }

  _identifyAllConnectedNodeIds(connectedEdges) {
    const allConnectedNodeIds = new Set();
    connectedEdges.forEach(edge => {
      allConnectedNodeIds.add(edge.source.toString());
      allConnectedNodeIds.add(edge.target.toString());
    });
    return Array.from(allConnectedNodeIds);
  }

  async getElementsByViewport(flowId, viewport, includeChildren = true) {
    const { x, y, width, height } = viewport;
    
    // Expand the viewport to fetch nodes that might be partially visible
    const margin = 500; // A safe margin to catch large nodes outside the viewport
    const expandedViewportBox = [
      [x - margin, y - margin],
      [x + width + margin, y + height + margin]
    ];

    // 1. Fetch all root nodes that are potentially in the expanded viewport
    const potentialNodes = await this.elementRepository.findRootNodesInViewport(flowId, expandedViewportBox);

    // 2. Filter those nodes to get only the ones that are actually visible according to the 10% rule
    const visibleRootNodes = potentialNodes.filter(node => isNodeVisible(node, viewport));

    const visibleRootNodeIds = this._identifyNodeIds(visibleRootNodes);

    const edgesForVisibleNodes = await this.elementRepository.findEdgesForNodes(flowId, visibleRootNodeIds);
    const allConnectedNodeIds = this._identifyAllConnectedNodeIds(edgesForVisibleNodes);

    const connectedRootNodes = await this.elementRepository.findRootNodesByIds(flowId, allConnectedNodeIds);

    const allRootNodes = this._combineAndDeduplicateElements(visibleRootNodes, connectedRootNodes);

    let allChildren = [];
    if (includeChildren) {
        const requestNodes = allRootNodes.filter(node => node.type === 'request');
        if (requestNodes.length > 0) {
          const childrenPromises = requestNodes.map(reqNode => this.getChildren(reqNode._id));
          const childrenResults = await Promise.all(childrenPromises);
          allChildren = childrenResults.flat();
        }
    }

    const allNodes = this._combineAndDeduplicateElements(allRootNodes, allChildren);
    const allNodeIds = this._identifyNodeIds(allNodes);

    const finalEdges = await this.elementRepository.findEdgesForNodes(flowId, allNodeIds);
    const finalElements = this._combineAndDeduplicateElements(allNodes, finalEdges);

    logger.info(`[ElementService] Returning ${finalElements.length} elements for viewport.`);
    return finalElements;
  }

  getEdgesForNodes(flowId, nodeIds) {
    return this.elementRepository.findEdgesForNodes(flowId, nodeIds);
  }

  getElementsByType(flowId, types) {
    return this.elementRepository.find({ flowId, type: { $in: types } });
  }

  getElementsByTypes(flowId, types) {
    return this.elementRepository.find({ flowId, type: { $in: types } });
  }

  async getAllElements(flowId, queryParams = {}) {
    if (queryParams.testCases && queryParams.type === 'step') {
      const testCases = Array.isArray(queryParams.testCases) ? queryParams.testCases : [queryParams.testCases];
      const testCaseId = testCases[0]; // Assuming only one test case is passed

      const testCase = await TestCase.findById(testCaseId);

      if (testCase && testCase.steps) {
        return this.elementRepository.find({ _id: { $in: testCase.steps } });
      } else {
        return [];
      }
    }

    const query = { flowId: flowId };

    if (queryParams.testCases) {
      const testCases = Array.isArray(queryParams.testCases) ? queryParams.testCases : [queryParams.testCases];
      query.testCases = { $in: testCases };
    }

    if (queryParams.type) {
      query.type = queryParams.type;
    }

    return this.elementRepository.find(query);
  }

  findByInstanceId(instanceId) {
    return this.elementRepository.findByInstanceId(instanceId);
  }

  async getAncestors(elementId) {
    return this.elementRepository.findAncestors(elementId);
  }

  async getChildren(parentId) {
    logger.info(`[ElementService] getChildren called for parentId: ${parentId}`);
    const children = await this.elementRepository.findChildren(parentId);
    logger.info(`[ElementService] Found children for ${parentId}: ${children.length}`);
    return children;
  }

  createElement(elementData) {
    return this.elementRepository.create(elementData);
  }

  createDefaultElement(flowId) {
    const defaultElement = {
      flowId: flowId,
      type: 'request-name',
      position: { x: 50, y: 50 },
      data: { label: 'Название запроса' },
      dimensions: { width: 128, height: 86 }
    };
    return this.elementRepository.create(defaultElement);
  }

  async updateElement(id, updateData) {
    logger.info(`[ElementService] Updating element with ID: ${id}`);
    logger.info(`[ElementService] Update data: ${JSON.stringify(updateData)}`);

    const element = await this.elementRepository.findById(id);
    if (!element) {
      throw new NotFoundError('Element not found');
    }

    // If a parent is being assigned or changed
    if (updateData.hasOwnProperty('parentNode')) {
      // If the element already has a parent and the new parent is different (or null)
      if (element.parentNode && element.parentNode.toString() !== updateData.parentNode) {
        throw new BadRequestError('Cannot change or remove the parent of an element.');
      }
    }

    // Additional validation from original code
    if (updateData.parentNode) {
      const parent = await this.elementRepository.findById(updateData.parentNode);
      if (!parent) {
        throw new NotFoundError('Parent element not found');
      }
      if (element.type === 'request' && parent.type === 'request') {
        throw new BadRequestError('Cannot nest a request inside another request.');
      }
    }

    return this.elementRepository.update(id, updateData);
  }

  async deleteElements(nodeIds, flowId) {
    if (!nodeIds || nodeIds.length === 0) {
      return { deletedIds: [] };
    }

    const allIdsToDelete = new Set(nodeIds.map(id => id.toString()));

    // Find and add all connected edges
    const edges = await this.elementRepository.findEdgesForNodes(flowId, nodeIds);
    edges.forEach(edge => allIdsToDelete.add(edge._id.toString()));

    const finalIds = Array.from(allIdsToDelete);
    await this.elementRepository.deleteMany(finalIds);

    logger.info(`[ElementService] Deleted ${finalIds.length} elements (nodes and edges).`);
    return { deletedIds: finalIds };
  }

  async deleteElement(id) {
    const element = await this.elementRepository.findById(id);
    if (!element) {
      return { deletedIds: [] };
    }

    const nodeIdsToDelete = new Set([id.toString()]);

    // If it's a container, find all descendants
    if (element.type === 'request' || element.type === 'folder') {
      const findDescendants = async (parentId) => {
        const children = await this.elementRepository.findChildren(parentId);
        for (const child of children) {
          nodeIdsToDelete.add(child._id.toString());
          if (child.type === 'request' || child.type === 'folder') {
            await findDescendants(child._id.toString());
          }
        }
      };
      await findDescendants(id.toString());
    }

    // Use the centralized deleteElements method
    return this.deleteElements(Array.from(nodeIdsToDelete), element.flowId);
  }
}

module.exports = ElementService;
