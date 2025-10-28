const catchAsync = require('../utils/catchAsync');
const runnerService = require('../services/runnerService');
const exportService = require('../services/exportService'); // For preparation logic
const { AppError } = require('../utils/AppError');

const logger = require('../config/logger');

class RunnerController {
  constructor() {
    this.runCollection = catchAsync(this.runCollection.bind(this));
    this.prepareSingleRequest = catchAsync(this.prepareSingleRequest.bind(this));
    this.runSingleRequest = catchAsync(this.runSingleRequest.bind(this));
    this.stopRun = catchAsync(this.stopRun.bind(this));
  }

  async prepareSingleRequest(req, res, next) {
    const { testCaseId, testCaseElementId } = req.body;
    if (!testCaseId || !testCaseElementId) {
      return next(new AppError('Please provide testCaseId and testCaseElementId', 400));
    }
    const requestData = await exportService.prepareSingleRequest(testCaseId, testCaseElementId);
    res.status(200).json({
      status: 'success',
      data: requestData,
    });
  }

  async runSingleRequest(req, res, next) {
    const { environmentId, globalsEnvironmentId, socketId, testCaseId, testCaseElementId } = req.body;
    if (!environmentId || !socketId || !testCaseId || !testCaseElementId) {
      return next(new AppError('Missing required parameters for single request run', 400));
    }
    const userEmail = req.user.email;


    res.status(202).json({ status: 'success', message: 'Single request run initiated.' });

    runnerService.runSingleRequest({ environmentId, globalsEnvironmentId, socketId, testCaseId, testCaseElementId, userEmail }).catch(err => {
      logger.error(`[RunnerController] Background single run failed: ${err.message}`);
    });
  }

  async runCollection(req, res, next) {
    const { environmentId, globalsEnvironmentId, socketId, testCaseIds } = req.body;
    if (!environmentId || !socketId) {
      return next(new AppError('Please provide both an environmentId and a socketId', 400));
    }
    const userEmail = req.user.email;

    // Respond immediately to the HTTP request
    res.status(202).json({
      status: 'success',
      message: 'Newman run initiated. Logs will be streamed via WebSocket.',
    });

    // Run the collection in the background. Do not await it.
    runnerService.runCollection(environmentId, globalsEnvironmentId, socketId, testCaseIds, userEmail).catch(err => {
      // Even though we don't await, we should still catch errors
      // and log them on the server to avoid unhandled promise rejections.
      // and log them on the server to avoid unhandled promise rejections.
      logger.error(`[RunnerController] Background Newman run failed: ${err.message}`);
    });
  }

  async stopRun(req, res, next) {
    const { socketId } = req.body;
    if (!socketId) {
      return next(new AppError('Please provide a socketId', 400));
    }
    runnerService.stopRun(socketId);
    res.status(200).json({ status: 'success', message: 'Newman run stopped.' });
  }
}

module.exports = new RunnerController();
