const express = require('express');
const router = express.Router();
const catchAsync = require('../utils/catchAsync');

module.exports = (flowController) => {
  // --- Flow Routes ---
  router.post('/flows/find-or-create', catchAsync(flowController.findOrCreate.bind(flowController)));

  return router;
};