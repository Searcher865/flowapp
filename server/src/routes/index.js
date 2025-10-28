const express = require('express');
const createElementRoutes = require('./elementRoutes');
const createFlowRoutes = require('./flowRoutes');
const createInstanceRoutes = require('./instanceRoutes');
const createTestCaseRoutes = require('./testCaseRoutes'); // Import testCaseRoutes function
const exportRoutes = require('./exportRoutes');
const environmentRoutes = require('./environmentRoutes');
const runnerRoutes = require('./runnerRoutes');
const authRoutes = require('./authRoutes');
const createTestCaseTreeRoutes = require('./testCaseTreeRoutes');
const createTestCaseTreeLevelRoutes = require('./testCaseTreeLevelRoutes');
const createNewmanExportRoutes = require('./newmanExportRoutes');
const { protect } = require('../middlewares/authMiddleware');

module.exports = (elementController, flowController, instanceController, testCaseController, exportController, environmentController, runnerController, testCaseTreeController, testCaseTreeLevelController, newmanExportController) => {
  const router = express.Router();

  router.use('/auth', authRoutes);

  // All routes below this will be protected
  router.use(protect);

  const elementRoutes = createElementRoutes(elementController, testCaseController);
  const flowRoutes = createFlowRoutes(flowController);
  const instanceRoutes = createInstanceRoutes(instanceController, testCaseController);
  const testCaseRoutes = createTestCaseRoutes(testCaseController);
  const testCaseTreeRoutes = createTestCaseTreeRoutes(testCaseTreeController);
  const testCaseTreeLevelRoutes = createTestCaseTreeLevelRoutes(testCaseTreeLevelController);
  const newmanExportRoutes = createNewmanExportRoutes(newmanExportController);

  router.use(elementRoutes);
  router.use(flowRoutes);
  router.use(instanceRoutes);
  router.use('/testcases', testCaseRoutes);
  router.use('/testcase-tree', testCaseTreeRoutes);
  router.use('/test-case-tree-levels', testCaseTreeLevelRoutes);
  router.use('/export', exportRoutes);
  router.use('/environments', environmentRoutes);
  router.use('/runner', runnerRoutes);
  router.use('/newman-export', newmanExportRoutes);

  return router;
};