const express = require('express');

module.exports = (newmanExportController) => {
  const router = express.Router();

  router.route('/').post(newmanExportController.getNewmanCollection);

  return router;
};
