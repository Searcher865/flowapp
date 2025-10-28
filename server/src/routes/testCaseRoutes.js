const express = require('express');

module.exports = (testCaseController) => {
  const router = express.Router();

  router
    .route('/')
    .post(testCaseController.createTestCase)
    .get(testCaseController.getAllTestCases);

  router
    .route('/:id')
    .get(testCaseController.getTestCase)
    .patch(testCaseController.updateTestCase)
    .delete(testCaseController.deleteTestCase);

  router.route('/:id/details').get(testCaseController.getTestCaseDetails);

  router.route('/:id/duplicate').post(testCaseController.duplicateTestCase);

  router.route('/:testCaseId/nodes').post(testCaseController.addNodeToTestCase);

  router.route('/:testCaseId/elements/:elementId').delete(testCaseController.removeElementById);

  router.route('/:testCaseId/elements/:elementId').patch(testCaseController.editElementById);

  router.route('/:testCaseId/generate-edges').post(testCaseController.generateEdges);

  router.route('/by-element/:elementId').get(testCaseController.getTestCasesByElementId);
  router.route('/by-instance/:instanceId').get(testCaseController.getTestCasesByInstanceId);
  router.route('/by-edge/:edgeId').get(testCaseController.getTestCasesByEdgeId);

  return router;
};
