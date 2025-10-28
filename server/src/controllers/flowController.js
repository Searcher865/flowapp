class FlowController {
  constructor(flowService, elementService) {
    this.flowService = flowService;
    this.elementService = elementService;
  }

  async findOrCreate(req, res) {
    const { name } = req.body;
    const { flow, isNew } = await this.flowService.findOrCreate(name || 'Default Flow');

    if (isNew) {
      await this.elementService.createDefaultElement(flow._id);
    }

    res.status(200).json(flow);
  }
}

module.exports = FlowController;