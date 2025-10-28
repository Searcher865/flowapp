class InstanceController {
  constructor(instanceService) {
    this.instanceService = instanceService;
  }

  async getInstances(req, res) {
    const query = req.query;
    let instances;
    if (query.ids) {
      instances = await this.instanceService.getInstancesByIds(query.ids);
    } else {
      instances = await this.instanceService.getInstances(query);
    }
    res.json(instances);
  }

  async getInstancesByIds(req, res) {
    const { ids } = req.query;
    const instances = await this.instanceService.getInstancesByIds(ids);
    res.json(instances);
  }

  async getInstance(req, res) {
    const { id } = req.params;
    const instance = await this.instanceService.getInstance(id);
    if (!instance) {
      return res.status(404).json({ message: 'Instance not found' });
    }
    res.json(instance);
  }

  async getAllInstances(req, res) {
    const instances = await this.instanceService.getAllInstances();
    res.json(instances);
  }

  async createInstance(req, res) {
    const instance = await this.instanceService.createInstance(req.body);
    res.status(201).json(instance);
  }

  async updateInstance(req, res) {
    const { id } = req.params;
    const instance = await this.instanceService.updateInstance(id, req.body);
    res.json(instance);
  }

  async deleteInstance(req, res) {
    const { id } = req.params;
    const result = await this.instanceService.deleteInstance(id);
    res.status(200).json(result);
  }
}

module.exports = InstanceController;
