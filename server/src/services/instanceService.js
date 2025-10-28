const logger = require('../config/logger');

class InstanceService {
  constructor(instanceRepository, elementService) {
    this.instanceRepository = instanceRepository;
    this.elementService = elementService;
  }

  getInstances(query) {
    return this.instanceRepository.find(query);
  }

  getInstancesByIds(ids) {
    return this.instanceRepository.find({ _id: { $in: ids } });
  }

  getInstance(id) {
    return this.instanceRepository.findById(id);
  }

  async createInstance(instanceData) {
    // Find the maximum order for the given flowId and type
    const latestInstance = await this.instanceRepository.findOne(
        { flowId: instanceData.flowId, type: instanceData.type },
        {}, // No specific fields to select, we need the whole document to get the order
        { sort: { order: -1 } } // Sort by order in descending order to get the maximum
    );

    let newOrder = 0;
    if (latestInstance && typeof latestInstance.order === 'number') {
        newOrder = latestInstance.order + 1;
    }

    // Assign the calculated order to the instanceData
    instanceData.order = newOrder;

    return this.instanceRepository.create(instanceData);
  }

  updateInstance(id, updateData) {
    return this.instanceRepository.update(id, updateData);
  }

  async deleteInstance(id) {
    logger.info(`[InstanceService] Deleting instance with ID: ${id}`);

    // Note: We need to find the elements before deleting the instance.
    // We also need the flowId for the deleteElements method.
    const elements = await this.elementService.findByInstanceId(id);

    let deletedResult = { deletedIds: [] };
    if (elements.length > 0) {
      const elementIds = elements.map(el => el._id.toString());
      const flowId = elements[0].flowId; // Assume all elements have the same flowId
      logger.info(`[InstanceService] Deleting ${elementIds.length} associated elements from flow ${flowId}.`);
      deletedResult = await this.elementService.deleteElements(elementIds, flowId);
    } else {
      logger.info(`[InstanceService] No associated elements found for instance ${id}.`);
    }

    await this.instanceRepository.delete(id);
    logger.info(`[InstanceService] Successfully deleted instance with ID: ${id}`);

    return { success: true };
  }

  getAllInstances() {
    return this.instanceRepository.find({});
  }
}

module.exports = InstanceService;
