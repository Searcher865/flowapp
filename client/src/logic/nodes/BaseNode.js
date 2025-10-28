import { reactive } from 'vue';
import { simpleNodeDefs } from '../../config/nodeDefinitions';

export class BaseNode {
  constructor({ _id, id, type, position, data = {}, dimensions = { width: 0, height: 0 }, parentNode, extent, instanceId }, dataStore) {
    this.id = _id || id;
    this.type = type;
    this.position = position;
    this.dimensions = dimensions;
    this.parentNode = parentNode;
    this.extent = extent;
    this.instanceId = instanceId;
    this.data = reactive(data); // Start with initial data and make it reactive

    this.enrichData(dataStore); // Enrich the data
  }

  enrichData(dataStore) {
    // 1. Promote instanceId to data if it isn't there
    if (this.instanceId && !this.data.instanceId) {
      this.data.instanceId = this.instanceId;
    }

    // 2. Find instanceName from dataStore if instanceId exists
    if (this.instanceId && dataStore) {
      let instance = null;
      // Search through all instance types in the store
      for (const type in dataStore.instances) {
        const found = dataStore.instances[type].find(inst => inst.id === this.instanceId);
        if (found) {
          instance = found;
          break;
        }
      }

      if (instance) {
        // Prepend stepType if it's a request-name and has a stepType
        if (this.type === 'request-name' && instance.data?.stepType) {
          this.data.instanceName = `[${instance.data.stepType}] ${instance.name}`;
        } else {
          this.data.instanceName = instance.name;
        }
      } else {
        if (!this.data.instanceName) {
          this.data.instanceName = `[Missing]`;
        }
      }
    }

    // 3. Set a fallback name if still no name
    if (!this.data.instanceName) {
      this.data.instanceName = this.type;
    }

    // 4. Add typeLabel and style for simple nodes
    if (simpleNodeDefs[this.type]) {
      this.data = { ...simpleNodeDefs[this.type], ...this.data };
      // Ensure typeLabel is set, even if the definition only has a label
      this.data.typeLabel = simpleNodeDefs[this.type].label;
    }
  }
}