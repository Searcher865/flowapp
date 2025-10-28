const Environment = require('../models/environmentModel');
const AppError = require('../utils/AppError');
const encryptionService = require('./encryptionService'); // Import encryption service

class EnvironmentService {
  async getAllEnvironments(type = 'env') {
    return Environment.find({ type }).select('name');
  }

  async getEnvironmentById(id, decrypt = false) {
    const environment = await Environment.findById(id).lean();
    if (!environment) {
      throw new AppError('No environment found with that ID', 404);
    }

    if (decrypt) {
      environment.values = environment.values.map(v => ({
        ...v,
        value: encryptionService.decrypt(v.value),
        secret: v.secret || false, // Include the secret property
      }));
    }
    
    return environment;
  }

  async importEnvironment(environmentData) {
    const encryptedValues = environmentData.values.map(v => ({
      ...v,
      value: encryptionService.encrypt(v.value),
    }));

    const type = environmentData._postman_variable_scope === 'globals' ? 'globals' : 'env';

    const environment = await Environment.findOneAndUpdate(
      { name: environmentData.name },
      { 
        values: encryptedValues,
        type: type
      },
      { new: true, upsert: true, runValidators: true }
    );
    return environment;
  }

  async updateEnvironment(id, values) {
    const encryptedValues = values.map(v => ({
      key: v.key,
      value: encryptionService.encrypt(v.value),
      type: v.type || 'default',
      enabled: v.enabled,
      secret: v.secret || false, // Include the secret property
    }));

    console.log('Updating environment with values:', encryptedValues); // Add this line for debugging

    const environment = await Environment.findByIdAndUpdate(
      id,
      { values: encryptedValues },
      { new: true, runValidators: true }
    );

    if (!environment) {
      throw new AppError('No environment found with that ID to update', 404);
    }

    return environment;
  }

  async updateTempGlobals(globalsData) {
    const encryptedValues = globalsData.map(v => ({
      key: v.key,
      value: encryptionService.encrypt(v.value),
      type: v.type || 'default',
      enabled: v.enabled !== undefined ? v.enabled : true, // Ensure enabled is set
    }));

    const tempGlobalsEnv = await Environment.findOneAndUpdate(
      { name: 'temp', type: 'globals' },
      { values: encryptedValues },
      { new: true, upsert: true, runValidators: true }
    );
    return tempGlobalsEnv;
  }

  async createEnvironment(name, type) {
    const newEnvironment = await Environment.create({ name, type, values: [] });
    return newEnvironment;
  }

  async deleteEnvironment(id) {
    const environment = await Environment.findByIdAndDelete(id);
    if (!environment) {
      throw new AppError('No environment found with that ID to delete', 404);
    }
    return environment;
  }
}

module.exports = new EnvironmentService();
