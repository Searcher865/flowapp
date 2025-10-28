class FlowRepository {
  constructor(flowModel) {
    this.flowModel = flowModel;
  }

  findByName(name) {
    return this.flowModel.findOne({ name });
  }

  create(flowData) {
    const flow = new this.flowModel(flowData);
    return flow.save();
  }
}

module.exports = FlowRepository;
