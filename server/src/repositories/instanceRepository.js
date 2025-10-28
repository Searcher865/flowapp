class InstanceRepository {
  constructor(instanceModel) {
    this.instanceModel = instanceModel;
  }

  findById(id) {
    return this.instanceModel.findById(id);
  }

  find(query) {
    return this.instanceModel.find(query);
  }

  findOne(query, projection = {}, options = {}) {
    return this.instanceModel.findOne(query, projection, options);
  }

  create(instanceData) {
    const instance = new this.instanceModel(instanceData);
    return instance.save();
  }

  update(id, updateData) {
    return this.instanceModel.findByIdAndUpdate(id, updateData, { new: true });
  }

  delete(id) {
    return this.instanceModel.findByIdAndDelete(id);
  }
}

module.exports = InstanceRepository;
