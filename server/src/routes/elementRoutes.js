const express = require('express');
const router = express.Router();
const catchAsync = require('../utils/catchAsync');

module.exports = (elementController, testCaseController) => {
  // --- Element Routes ---

  // Lazy loading routes
  router.get('/elements/viewport', catchAsync(elementController.getElementsByViewport.bind(elementController)));
  router.get('/elements/by-type', catchAsync(elementController.getElementsByType.bind(elementController)));
  router.post('/elements/edges-for-nodes', catchAsync(elementController.getEdgesForNodes.bind(elementController)));

  router.post('/elements/by-types', catchAsync(elementController.getElementsByTypes.bind(elementController)));

  router.get('/elements/children/:parentId', catchAsync(elementController.getChildren.bind(elementController)));
  router.get('/elements/by-instance/:instanceId', catchAsync(elementController.getElementsByInstanceId.bind(elementController)));
  router.get('/elements/:id/ancestors', catchAsync(elementController.getAncestors.bind(elementController)));
  router.get('/elements/all/:flowId', catchAsync(elementController.getAllElements.bind(elementController)));
  router.get('/flows/:flowId/elements', catchAsync(elementController.getElementsByFlow.bind(elementController)));

  // CRUD operations for single elements
  router.post('/elements', catchAsync(elementController.createElement.bind(elementController)));
  router.put('/elements/:id', catchAsync(elementController.updateElement.bind(elementController)));
  router.delete('/elements/:id', catchAsync(elementController.deleteElement.bind(elementController)));

  // Bulk delete
  router.delete('/elements', catchAsync(elementController.deleteElements.bind(elementController)));

  router.route('/elements/:elementId/test-case-tree').get(testCaseController.getTestCaseTreeForElement);
  router.route('/elements/:elementId/test-case-tree/roots').get(testCaseController.getTestCaseTreeRootsForElement);
  router.route('/elements/:elementId/test-case-tree/by-parent-hash/:parentPathHash/children').get(testCaseController.getTestCaseTreeChildrenForElement);



  return router;
};