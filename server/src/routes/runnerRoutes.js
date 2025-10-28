const express = require('express');
const runnerController = require('../controllers/runnerController');

const router = express.Router();

router.post('/run-collection', runnerController.runCollection);
router.post('/prepare-single-request', runnerController.prepareSingleRequest);
router.post('/run-single-request', runnerController.runSingleRequest);
router.post('/stop', runnerController.stopRun);

module.exports = router;
