const express = require('express');
const router = express.Router();
const catchAsync = require('../utils/catchAsync');

module.exports = (instanceController, testCaseController) => {
  router.get('/instances/all', catchAsync(instanceController.getAllInstances.bind(instanceController)));
  router.get('/instances/:id', catchAsync(instanceController.getInstance.bind(instanceController)));
  router.get('/instances', catchAsync(instanceController.getInstances.bind(instanceController)));
  router.post('/instances', catchAsync(instanceController.createInstance.bind(instanceController)));
  router.put('/instances/:id', catchAsync(instanceController.updateInstance.bind(instanceController)));
  router.delete('/instances/:id', catchAsync(instanceController.deleteInstance.bind(instanceController)));

  router.get('/instances/:instanceId/test-case-tree', testCaseController.getTestCaseTreeByInstance);

  router.get('/instances/:instanceId/test-case-tree/roots', testCaseController.getTestCaseTreeRootsByInstance);

  router.get('/instances/:instanceId/test-case-tree/by-parent-hash/:parentPathHash/children', testCaseController.getTestCaseTreeChildrenByInstance);

  return router;
};
