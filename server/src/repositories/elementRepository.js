class ElementRepository {
  constructor(elementModel) {
    this.elementModel = elementModel;
  }

  findById(id) {
    return this.elementModel.findById(id);
  }

  find(query) {
    return this.elementModel.find(query);
  }

  findChildren(parentId) {
    return this.find({ parentNode: parentId });
  }

  findByInstanceId(instanceId) {
    return this.find({ instanceId: instanceId });
  }

  findEdgesForNodes(flowId, nodeIds) {
    if (!nodeIds || nodeIds.length === 0) {
      return [];
    }
    return this.find({
      flowId,
      type: 'step',
      $or: [
        { source: { $in: nodeIds } },
        { target: { $in: nodeIds } },
      ],
    });
  }

  findRootNodesInViewport(flowId, viewportBox) {
    return this.find({
      flowId,
      position: { $geoWithin: { $box: viewportBox } },
      $or: [
        { type: { $in: ['request', 'folder'] } },
        { parentNode: { $exists: false } },
      ],
      type: { $ne: 'step' },
    });
  }

  findRootNodesByIds(flowId, nodeIds) {
    return this.find({
      flowId,
      _id: { $in: nodeIds },
      $or: [
        { type: { $in: ['request', 'folder'] } },
        { parentNode: { $exists: false } },
      ],
      type: { $ne: 'step' },
    });
  }

  create(elementData) {
    const element = new this.elementModel(elementData);
    return element.save();
  }

  update(id, updateData) {
    return this.elementModel.findByIdAndUpdate(id, updateData, { new: true });
  }

  async deleteMany(ids) {
    if (!ids || ids.length === 0) {
      return { deletedCount: 0 };
    }
    return this.elementModel.deleteMany({ _id: { $in: ids } });
  }

  async findAncestors(elementId) {
    const ancestors = [];
    let currentElement = await this.findById(elementId);
    while (currentElement && currentElement.parentNode) {
      currentElement = await this.findById(currentElement.parentNode);
      if (currentElement) {
        ancestors.push(currentElement);
      }
    }
    return ancestors;
  }
}

module.exports = ElementRepository;
