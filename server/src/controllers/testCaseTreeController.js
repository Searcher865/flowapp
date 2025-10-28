const catchAsync = require('../utils/catchAsync');

class TestCaseTreeController {
  constructor(testCaseTreeService) {
    this.testCaseTreeService = testCaseTreeService;
    this.getTree = catchAsync(this.getTree.bind(this));
  }

  async getTree(req, res, next) {
    const treeData = await this.testCaseTreeService.getTestCaseTree();
    res.status(200).json({
      status: 'success',
      data: {
        tree: treeData,
      },
    });
  }
}

module.exports = TestCaseTreeController;
