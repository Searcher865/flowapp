const catchAsync = require('../utils/catchAsync');
const environmentService = require('../services/environmentService');
const multer = require('multer');
const AppError = require('../utils/AppError');

// Configure multer for in-memory file storage
const upload = multer({ storage: multer.memoryStorage() });

class EnvironmentController {
  constructor() {
    this.getAllEnvironments = catchAsync(this.getAllEnvironments.bind(this));
    this.importEnvironment = catchAsync(this.importEnvironment.bind(this));
    this.exportEnvironment = catchAsync(this.exportEnvironment.bind(this));
    this.updateEnvironment = catchAsync(this.updateEnvironment.bind(this)); // Bind the new method
    this.createEnvironment = catchAsync(this.createEnvironment.bind(this));
    this.deleteEnvironment = catchAsync(this.deleteEnvironment.bind(this));
    this.uploadFile = upload.single('file'); // Middleware for file upload
  }

  async getAllEnvironments(req, res, next) {
    const { type } = req.query;
    const environments = await environmentService.getAllEnvironments(type);
    res.status(200).json({
      status: 'success',
      data: {
        environments,
      },
    });
  }

  async createEnvironment(req, res, next) {
    const { name, type } = req.body;
    if (!name || !type) {
      return next(new AppError('Please provide a name and type', 400));
    }
    const newEnvironment = await environmentService.createEnvironment(name, type);
    res.status(201).json({
      status: 'success',
      data: {
        environment: newEnvironment,
      },
    });
  }

  async deleteEnvironment(req, res, next) {
    const { id } = req.params;
    await environmentService.deleteEnvironment(id);
    res.status(204).json({
      status: 'success',
      data: null,
    });
  }

  async updateEnvironment(req, res, next) {
    const { id } = req.params;
    const { values } = req.body;

    if (!values) {
      return next(new AppError('Please provide values to update.', 400));
    }

    const updatedEnvironment = await environmentService.updateEnvironment(id, values);

    res.status(200).json({
      status: 'success',
      data: {
        environment: updatedEnvironment,
      },
    });
  }

  async importEnvironment(req, res, next) {
    if (!req.file) {
      return next(new AppError('Please upload a file!', 400));
    }

    let environmentData;
    try {
      environmentData = JSON.parse(req.file.buffer.toString());
    } catch (error) {
      return next(new AppError('Invalid JSON file.', 400));
    }

    const newEnvironment = await environmentService.importEnvironment(environmentData);

    res.status(201).json({
      status: 'success',
      data: {
        environment: newEnvironment,
      },
    });
  }

  async exportEnvironment(req, res, next) {
    const { id } = req.params;
    const environment = await environmentService.getEnvironmentById(id, true); // Decrypt values for export

    // Reconstruct the Postman format
    const postmanJson = {
      id: environment._id,
      name: environment.name,
      values: environment.values,
      _postman_variable_scope: 'environment',
    };

    res.setHeader('Content-Disposition', `attachment; filename=${environment.name}.postman_environment.json`);
    res.setHeader('Content-Type', 'application/json');
    res.status(200).json(postmanJson);
  }
}

module.exports = new EnvironmentController();
