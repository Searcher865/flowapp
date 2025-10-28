const express = require('express');

module.exports = (testCaseTreeLevelController) => {
  const router = express.Router();

  // Роут для получения корневых узлов дерева тест-кейсов.
  router.route('/roots').get(testCaseTreeLevelController.getRootNodes);

  // Роут для получения дочерних элементов по хешу родительского пути.
  router.route('/by-parent-hash/:parentHash').get(testCaseTreeLevelController.getChildrenByParentHash);

  return router;
};
