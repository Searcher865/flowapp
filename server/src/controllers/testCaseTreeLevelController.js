const catchAsync = require('../utils/catchAsync');

class TestCaseTreeLevelController {
  constructor(testCaseTreeLevelService) {
    this.testCaseTreeLevelService = testCaseTreeLevelService;
    this.getRootNodes = catchAsync(this.getRootNodes.bind(this));
    this.getChildrenByParentHash = catchAsync(this.getChildrenByParentHash.bind(this));
  }

  async getRootNodes(req, res, next) {
    const elements = await this.testCaseTreeLevelService.getRootNodes();
    res.status(200).json({
      status: 'success',
      data: {
        elements: elements,
      },
    });
  }

  async getChildrenByParentHash(req, res, next) {
    const elements = await this.testCaseTreeLevelService.getChildrenByParentHash(req.params.parentHash);
    res.status(200).json({
      status: 'success',
      data: {
        elements: elements,
      },
    });
  }
}

module.exports = TestCaseTreeLevelController;
