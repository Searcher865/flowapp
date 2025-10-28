const logger = require('../config/logger');
const catchAsync = require('../utils/catchAsync');

class TestCaseController {
  constructor(testCaseService) {
    this.testCaseService = testCaseService;

    this.createTestCase = catchAsync(this.createTestCase.bind(this));
    this.getAllTestCases = catchAsync(this.getAllTestCases.bind(this));
    this.getTestCase = catchAsync(this.getTestCase.bind(this));
    this.updateTestCase = catchAsync(this.updateTestCase.bind(this));
    this.deleteTestCase = catchAsync(this.deleteTestCase.bind(this));
    this.addNodeToTestCase = catchAsync(this.addNodeToTestCase.bind(this));
    this.removeElementById = catchAsync(this.removeElementById.bind(this));
    this.editElementById = catchAsync(this.editElementById.bind(this));
    this.generateEdges = catchAsync(this.generateEdges.bind(this));
    this.getTestCasesByElementId = catchAsync(this.getTestCasesByElementId.bind(this));
    this.getTestCasesByInstanceId = catchAsync(this.getTestCasesByInstanceId.bind(this));
    this.duplicateTestCase = catchAsync(this.duplicateTestCase.bind(this));
    this.getTestCaseDetails = catchAsync(this.getTestCaseDetails.bind(this));
    this.getTestCaseTreeForElement = catchAsync(this.getTestCaseTreeForElement.bind(this));
    this.getTestCaseTreeRootsForElement = catchAsync(this.getTestCaseTreeRootsForElement.bind(this));
    this.getTestCaseTreeChildrenForElement = catchAsync(this.getTestCaseTreeChildrenForElement.bind(this));
    this.getTestCaseTreeByInstance = catchAsync(this.getTestCaseTreeByInstance.bind(this));
    this.getTestCaseTreeRootsByInstance = catchAsync(this.getTestCaseTreeRootsByInstance.bind(this));
    this.getTestCaseTreeChildrenByInstance = catchAsync(this.getTestCaseTreeChildrenByInstance.bind(this));
    this.getTestCasesByEdgeId = catchAsync(this.getTestCasesByEdgeId.bind(this));
  }

  async getTestCaseTreeChildrenByInstance(req, res, next) {
    const { instanceId, parentPathHash } = req.params;
    const children = await this.testCaseService.getTestCaseTreeChildrenByInstance(instanceId, parentPathHash);
    res.status(200).json({
      status: 'success',
      data: {
        children,
      },
    });
  }

  async getTestCaseTreeRootsByInstance(req, res, next) {
    const { instanceId } = req.params;
    const treeRoots = await this.testCaseService.getTestCaseTreeRootsByInstance(instanceId);
    logger.info(`[TestCaseController] getTestCaseTreeRootsByInstance returning treeRoots:`, treeRoots);
    res.status(200).json({
      status: 'success',
      data: {
        tree: treeRoots,
      },
    });
  }

  async getTestCaseTreeByInstance(req, res, next) {
    const { instanceId } = req.params;
    const tree = await this.testCaseService.getTestCaseTreeByInstance(instanceId);
    res.status(200).json({
      status: 'success',
      data: {
        tree,
      },
    });
  }

  async getTestCaseTreeChildrenForElement(req, res, next) {
    const { elementId, parentPathHash } = req.params;
    logger.info(`[TestCaseController] parentPathHash from req.params: ${parentPathHash}`);
    const children = await this.testCaseService.getTestCaseTreeChildrenForElement(elementId, parentPathHash);
    res.status(200).json({
      status: 'success',
      data: {
        children,
      },
    });
  }

  async getTestCasesByElementId(req, res, next) {
    try {
      const { elementId } = req.params;
      const testCases = await this.testCaseService.getTestCasesByElementId(elementId);
      res.status(200).json({
        status: 'success',
        results: testCases.length,
        data: {
          testCases,
        },
      });
    } catch (error) {
      logger.error('Error in getTestCasesByElementId:', error);
      next(error); // Pass the error to the error handling middleware
    }
  }

  async getTestCasesByInstanceId(req, res, next) {
    try {
      const { instanceId } = req.params;
      const testCases = await this.testCaseService.getTestCasesByInstanceId(instanceId);
      res.status(200).json({
        status: 'success',
        results: testCases.length,
        data: {
          testCases,
        },
      });
    } catch (error) {
      logger.error('Error in getTestCasesByInstanceId:', error);
      next(error); // Pass the error to the error handling middleware
    }
  }

  async createTestCase(req, res, next) {
    const newTestCase = await this.testCaseService.createTestCase(req.body);
    res.status(201).json({
      status: 'success',
      data: {
        testCase: newTestCase,
      },
    });
  }

  async addNodeToTestCase(req, res, next) {
    const { testCaseId } = req.params;
    const { nodeId, chosenParentSequenceNumber } = req.body;

    const updatedTestCase = await this.testCaseService.addNodeToTestCase(testCaseId, nodeId, chosenParentSequenceNumber);

    res.status(200).json({
      status: 'success',
      data: {
        testCase: updatedTestCase,
      },
    });
  }

  async getAllTestCases(req, res, next) {
    const testCases = await this.testCaseService.getAllTestCases();
    res.status(200).json({
      status: 'success',
      results: testCases.length,
      data: {
        testCases,
      },
    });
  }

  async getTestCase(req, res, next) {
    const testCase = await this.testCaseService.getTestCaseById(req.params.id);
    res.status(200).json({
      status: 'success',
      data: {
        testCase,
      },
    });
  }

  async updateTestCase(req, res, next) {
    const testCase = await this.testCaseService.updateTestCase(req.params.id, req.body);
    res.status(200).json({
      status: 'success',
      data: {
        testCase,
      },
    });
  }

  async deleteTestCase(req, res, next) {
    const result = await this.testCaseService.deleteTestCase(req.params.id);
    res.status(200).json({
      status: 'success',
      data: result,
    });
  }

  async duplicateTestCase(req, res, next) {
    const testCase = await this.testCaseService.duplicateTestCase(req.params.id);
    res.status(201).json({
      status: 'success',
      data: {
        testCase,
      },
    });
  }

  async removeElementById(req, res, next) {
    const { testCaseId, elementId } = req.params;
    const updatedTestCase = await this.testCaseService.removeElementById(testCaseId, elementId);
    res.status(200).json({
      status: 'success',
      data: {
        testCase: updatedTestCase,
      },
    });
  }

  async editElementById(req, res, next) {
    const { testCaseId, elementId } = req.params;
    const { newNumber } = req.body;
    const updatedTestCase = await this.testCaseService.editElementById(testCaseId, elementId, newNumber);
    res.status(200).json({
      status: 'success',
      data: {
        testCase: updatedTestCase,
      },
    });
  }

  async generateEdges(req, res, next) {
    const { testCaseId } = req.params;
    const { newlyCreatedSteps, deletedSteps } = await this.testCaseService.generateEdgesForTestCase(testCaseId);
    res.status(200).json({
      status: 'success',
      data: {
        newlyCreatedSteps,
        deletedSteps,
      },
    });
  }

  async getTestCaseDetails(req, res, next) {
    const details = await this.testCaseService.getTestCaseDetails(req.params.id);
    res.status(200).json({
      status: 'success',
      data: {
        details: { ...details, testCaseId: req.params.id },
      },
    });
  }

  async getTestCaseTreeForElement(req, res, next) {
    const { elementId } = req.params;
    const tree = await this.testCaseService.getTestCaseTreeForElement(elementId);
    res.status(200).json({
      status: 'success',
      data: {
        tree,
      },
    });
  }

  async getTestCaseTreeRootsForElement(req, res, next) {
    const { elementId } = req.params;
    const treeRoots = await this.testCaseService.getTestCaseTreeRootsForElement(elementId);
    res.status(200).json({
      status: 'success',
      data: {
        tree: treeRoots,
      },
    });
  }

  async getTestCaseTreeChildrenForElement(req, res, next) {
    const { elementId, parentPathHash } = req.params;
    logger.info(`[TestCaseController] parentPathHash from req.params: ${parentPathHash}`);
    const children = await this.testCaseService.getTestCaseTreeChildrenForElement(elementId, parentPathHash);
    res.status(200).json({
      status: 'success',
      data: {
        children,
      },
    });
  }

  async getTestCasesByEdgeId(req, res, next) {
    const { edgeId } = req.params;
    const testCases = await this.testCaseService.getTestCasesByEdgeId(edgeId);
    res.status(200).json({
      status: 'success',
      results: testCases.length,
      data: {
        testCases,
      },
    });
  }
}

module.exports = TestCaseController;