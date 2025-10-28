const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { v4: uuidv4 } = require('uuid');
const rimraf = require('rimraf');
const { AppError } = require('../utils/AppError');
const exportService = require('./exportService');
const environmentService = require('./environmentService');
const newmanExportService = require('./newmanExportService');
const testCaseTreeService = require('./testCaseTreeService');
const logger = require('../config/logger');
const WebSocketManager = require('../websockets/webSocketManager');

const RUN_COLLECTION_BASE_DIR = path.join(__dirname, '../runCollection');

class RunnerService {
  constructor(newmanExportService) {
    this.runningProcesses = new Map();
    this.newmanExportService = newmanExportService;
    if (!fs.existsSync(RUN_COLLECTION_BASE_DIR)) {
      fs.mkdirSync(RUN_COLLECTION_BASE_DIR, { recursive: true });
    }
  }

  _createOrCleanupUserRunDirectory(userEmail) {
    const sanitizedEmail = userEmail.replace(/[@.]/g, '_');
    const userRunDir = path.join(RUN_COLLECTION_BASE_DIR, sanitizedEmail);

    if (fs.existsSync(userRunDir)) {
      // rimraf.sync(userRunDir);
    }

    fs.mkdirSync(userRunDir, { recursive: true });
    //console.log(`Created new run directory: ${userRunDir}`);
    return userRunDir;
  }

  async _waitForFile(filePath, maxWait = 5000, interval = 500) {
    const start = Date.now();
    while (Date.now() - start < maxWait) {
      if (fs.existsSync(filePath)) {
        return true;
      }
      await new Promise(resolve => setTimeout(resolve, interval));
    }
    return false;
  }

  _executeNewman(newmanArgs, currentRunDir, socketId, globalsEnvironmentId) {
    return new Promise((resolve, reject) => {
      const webSocketManager = WebSocketManager.getInstance();

      const newmanProcess = spawn(
        'npx',
        ['--yes', 'newman', ...newmanArgs],
        { cwd: currentRunDir, shell: true }
      );

      this.runningProcesses.set(socketId, newmanProcess);

      newmanProcess.stdout.on('data', (data) => {
        webSocketManager.sendMessageToClient(socketId, 'newman-log', data.toString());
      });

      newmanProcess.stderr.on('data', (data) => {
        webSocketManager.sendMessageToClient(socketId, 'newman-log', data.toString());
      });

      newmanProcess.on('close', async (code) => {
        this.runningProcesses.delete(socketId);
        const completionMessage = `
--- Newman run finished with code ${code} ---
`;
        webSocketManager.sendMessageToClient(socketId, 'newman-log', completionMessage);

        const relativePath = path.relative(RUN_COLLECTION_BASE_DIR, currentRunDir);
        const reportUrl = `${relativePath}/report.html`;
        webSocketManager.sendMessageToClient(socketId, 'newman-run-complete', { code, reportUrl });

        if (code === 0) {
          const REPORT_FILE = path.join(currentRunDir, 'report.html');
          //console.log(`Newman run completed successfully. Report at ${REPORT_FILE}`);

          if (globalsEnvironmentId && globalsEnvironmentId !== 'none') {
            const GLOBALS_AFTER_FILE = path.join(currentRunDir, 'globals_after.json');

            if (await this._waitForFile(GLOBALS_AFTER_FILE, 5000, 500)) {
              try {
                const globalsAfterData = JSON.parse(fs.readFileSync(GLOBALS_AFTER_FILE, 'utf8'));
                await environmentService.updateTempGlobals(globalsAfterData.values);
                //console.log('globals_after.json processed and temp globals updated.');
              } catch (parseErr) {
                logger.error('Error processing globals_after.json:', parseErr);
              }
            } else {
              logger.warn('globals_after.json not found after waiting 5s.');
            }
          }

          resolve({ message: 'Run completed', reportPath: REPORT_FILE });
        } else {
          logger.error(`Newman run failed with code ${code}. Check newman.log for details.`, { currentRunDir });
          reject(new AppError(`Newman run failed with code ${code}. Check logs in ${currentRunDir} for details.`, 500));
        }
      });

      newmanProcess.on('error', (err) => {
        this.runningProcesses.delete(socketId);
        webSocketManager.sendMessageToClient(socketId, 'newman-log', `
--- Failed to start Newman process: ${err.message} ---
`);
        webSocketManager.sendMessageToClient(socketId, 'newman-run-complete', { error: err.message });
        logger.error('Failed to start Newman process:', err);
        reject(new AppError('Failed to start Newman process.', 500));
      });
    });
  }

  stopRun(socketId) {
    const process = this.runningProcesses.get(socketId);
    if (process) {
      process.kill();
      this.runningProcesses.delete(socketId);
    }
  }

  async runCollection(environmentId, globalsEnvironmentId, socketId, testCaseIds, userEmail) {
    let currentRunDir;
    try {
      currentRunDir = this._createOrCleanupUserRunDirectory(userEmail);

      const COLLECTION_FILE = path.join(currentRunDir, 'collection.json');
      const ENVIRONMENT_FILE = path.join(currentRunDir, 'environment.json');
      const REPORT_FILE = path.join(currentRunDir, 'report.html');
      const GLOBALS_FILE = path.join(currentRunDir, 'globals.json');
      const GLOBALS_AFTER_FILE = path.join(currentRunDir, 'globals_after.json');

      logger.info(`[RunnerService] Running collection for user: ${userEmail}, globalsEnvironmentId: ${globalsEnvironmentId}`);

      const environment = await environmentService.getEnvironmentById(environmentId, true);
      if (!environment) {
        throw new AppError(`Environment ${environmentId} not found`, 404);
      }
      const postmanEnvironment = {
        id: environment._id,
        name: environment.name,
        values: environment.values,
        _postman_variable_scope: 'environment',
      };
      fs.writeFileSync(ENVIRONMENT_FILE, JSON.stringify(postmanEnvironment, null, 2));

      const newmanArgs = [
        'run', 'collection.json',
        '--environment', 'environment.json',
        '-r', 'cli,htmlextra',
        '--reporter-htmlextra-export', 'report.html',
        '--delay-request', '500'
      ];

      if (globalsEnvironmentId && globalsEnvironmentId !== 'none') {
        const globalsEnvironment = await environmentService.getEnvironmentById(globalsEnvironmentId, true);
        if (!globalsEnvironment) {
          throw new AppError(`Globals environment ${globalsEnvironmentId} not found`, 404);
        }
        const postmanGlobals = {
          id: globalsEnvironment._id,
          name: globalsEnvironment.name,
          values: globalsEnvironment.values,
          _postman_variable_scope: 'globals',
        };
        fs.writeFileSync(GLOBALS_FILE, JSON.stringify(postmanGlobals, null, 2));
        newmanArgs.push('--globals', 'globals.json');
        newmanArgs.push('--export-globals', 'globals_after.json');
      }

      logger.info(`[RunnerService] Newman arguments: ${newmanArgs.join(' ')}`);

      return await this._executeNewman(newmanArgs, currentRunDir, socketId, globalsEnvironmentId);
    } catch (err) {
      logger.error('Error in runCollection:', err);
      if (err instanceof AppError) throw err;
      throw new AppError(err.message || 'Failed to run collection', 500);
    }
  }

  async runSingleRequest({ testCaseId, testCaseElementId, environmentId, globalsEnvironmentId, socketId, userEmail }) {
    let currentRunDir;
    try {
      currentRunDir = this._createOrCleanupUserRunDirectory(userEmail);

      const COLLECTION_FILE = path.join(currentRunDir, 'collection.json');
      const ENVIRONMENT_FILE = path.join(currentRunDir, 'environment.json');
      const REPORT_FILE = path.join(currentRunDir, 'report.html');
      const GLOBALS_FILE = path.join(currentRunDir, 'globals.json');
      const GLOBALS_AFTER_FILE = path.join(currentRunDir, 'globals_after.json');

      const requestItem = await exportService.prepareSingleRequest(testCaseId, testCaseElementId);
      if (!requestItem) {
        throw new AppError('Request item could not be prepared', 400);
      }

      const collection = {
        info: {
          _postman_id: uuidv4(),
          name: `Single Run - ${requestItem.name}`,
          schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
        },
        item: [requestItem],
      };

      fs.writeFileSync(COLLECTION_FILE, JSON.stringify(collection, null, 2));

      const environment = await environmentService.getEnvironmentById(environmentId, true);
      if (!environment) {
        throw new AppError(`Environment ${environmentId} not found`, 404);
      }
      const postmanEnvironment = {
        id: environment._id,
        name: environment.name,
        values: environment.values,
        _postman_variable_scope: 'environment',
      };
      fs.writeFileSync(ENVIRONMENT_FILE, JSON.stringify(postmanEnvironment, null, 2));

      const newmanArgs = [
        'run', 'collection.json',
        '--environment', 'environment.json',
        '-r', 'cli,htmlextra',
        '--reporter-htmlextra-export', 'report.html',
        '--delay-request', '500'
      ];

      if (globalsEnvironmentId && globalsEnvironmentId !== 'none') {
        const globalsEnvironment = await environmentService.getEnvironmentById(globalsEnvironmentId, true);
        if (!globalsEnvironment) {
          throw new AppError(`Globals environment ${globalsEnvironmentId} not found`, 404);
        }
        const postmanGlobals = {
          id: globalsEnvironment._id,
          name: globalsEnvironment.name,
          values: globalsEnvironment.values,
          _postman_variable_scope: 'globals',
        };
        fs.writeFileSync(GLOBALS_FILE, JSON.stringify(postmanGlobals, null, 2));
        newmanArgs.push('--globals', 'globals.json');
        newmanArgs.push('--export-globals', 'globals_after.json');
      }

      return await this._executeNewman(newmanArgs, currentRunDir, socketId, globalsEnvironmentId);
    } catch (err) {
      logger.error('Error in runSingleRequest:', err);
      if (err instanceof AppError) throw err;
      throw new AppError(err.message || 'Failed to run single request', 500);
    }
  }
}

const testCaseTreeServiceInstance = new testCaseTreeService();
const newmanExportServiceInstance = new newmanExportService(testCaseTreeServiceInstance);

module.exports = new RunnerService(newmanExportServiceInstance);