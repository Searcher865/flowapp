const logger = require('../config/logger');

class ElementController {
  constructor(elementService) {
    this.elementService = elementService;
  }

  async getElementsByFlow(req, res) {
    const { flowId } = req.params;
    const elements = await this.elementService.getElementsByFlow(flowId);
    res.json(elements);
  }

  async getElementsByViewport(req, res) {
    const { flowId, x, y, width, height, includeChildren } = req.query;
    const viewport = {
      x: parseFloat(x),
      y: parseFloat(y),
      width: parseFloat(width),
      height: parseFloat(height),
    };
    const elements = await this.elementService.getElementsByViewport(flowId, viewport, includeChildren === 'true');
    // DEBUGGING: Manually ensure instanceId is present.
    const elementsWithInstanceId = elements.map(el => {
        const plainEl = el.toObject ? el.toObject({ virtuals: true }) : el;
        return {
            ...plainEl,
            id: plainEl._id.toString(),
            instanceId: plainEl.instanceId ? plainEl.instanceId.toString() : undefined,
        };
    });
    res.json(elementsWithInstanceId);
  }

  async getElementsByType(req, res) {
    const { flowId, types } = req.query;
    const typesArray = Array.isArray(types) ? types : [types];
    const elements = await this.elementService.getElementsByType(flowId, typesArray);
    res.json(elements);
  }

  async getElementsByTypes(req, res) {
    const { flowId, types } = req.body;
    const elements = await this.elementService.getElementsByTypes(flowId, types);
    res.json(elements);
  }

  async getEdgesForNodes(req, res) {
    const { flowId, nodeIds } = req.body;
    const edges = await this.elementService.getEdgesForNodes(flowId, nodeIds);
    res.json(edges);
  }

  async getChildren(req, res) {
    const { parentId } = req.params;
    const children = await this.elementService.getChildren(parentId);
    // DEBUGGING: Manually ensure instanceId is present.
    const childrenWithInstanceId = children.map(el => {
        const plainEl = el.toObject ? el.toObject({ virtuals: true }) : el;
        return {
            ...plainEl,
            id: plainEl._id.toString(),
            instanceId: plainEl.instanceId ? plainEl.instanceId.toString() : undefined,
        };
    });
    res.json(childrenWithInstanceId);
  }

  async getElementsByInstanceId(req, res) {
    const { instanceId } = req.params;
    const elements = await this.elementService.findByInstanceId(instanceId);
    res.json(elements);
  }

  async getAncestors(req, res) {
    const { id } = req.params;
    const ancestors = await this.elementService.getAncestors(id);
    res.json(ancestors);
  }

  async getAllElements(req, res) {
    const { flowId } = req.params;
    const queryParams = req.query;
    const elements = await this.elementService.getAllElements(flowId, queryParams);
    res.json(elements);
  }

  async createElement(req, res) {
    const element = await this.elementService.createElement(req.body);
    res.status(201).json(element);
  }

  async updateElement(req, res) {
    const { id } = req.params;
    const updateData = req.body;
    logger.info(`[ElementController] Updating element with ID: ${id}`);
    logger.info(`[ElementController] Update data: ${JSON.stringify(updateData)}`);
    const element = await this.elementService.updateElement(id, updateData);
    res.json(element);
  }

  async deleteElement(req, res) {
    const { id } = req.params;
    const result = await this.elementService.deleteElement(id);
    res.status(200).json(result);
  }

  async deleteElements(req, res) {
    const { flowId, ids } = req.body;
    const result = await this.elementService.deleteElements(ids, flowId);
    res.status(200).json(result);
  }
}

module.exports = ElementController;
