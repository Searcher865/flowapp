const express = require('express');

module.exports = (testCaseTreeController) => {
  const router = express.Router();

  router.route('/').get(testCaseTreeController.getTree);

  return router;
};
