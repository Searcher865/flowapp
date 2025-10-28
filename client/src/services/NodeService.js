
import NodeFactory from '../logic/NodeFactory';
import { simpleNodeDefs } from '../config/nodeDefinitions';

class NodeService {
  constructor(dataStore, elementsStore) {
    this.dataStore = dataStore;
    this.elementsStore = elementsStore;
  }

  createNode(nodeData) {
    // The factory now accepts the dataStore and handles all enrichment.
    const node = NodeFactory.create(nodeData.type, nodeData, this.dataStore);
    return node;
  }

  addNode(nodeData) {
    if (this.elementsStore.hasNode(nodeData.id)) return;

    const node = this.createNode(nodeData);

    if (node.parentNode) {
      const parent = this.elementsStore.getElementById(node.parentNode);
      node.position = this.calculateRelativePosition(node, parent);
    }
    
    this.elementsStore.elements.push(node);
  }

  addElements(serverElements) {
    if (!serverElements || serverElements.length === 0) return [];

    const elementsToAdd = [];
    serverElements.forEach(serverEl => {
      const localEl = this.elementsStore.getElementById(serverEl.id);

      if (localEl) {
        // Logic for updating existing elements can be moved here
      } else {
        elementsToAdd.push(serverEl);
      }
    });

    if (elementsToAdd.length > 0) {
      const processedElements = elementsToAdd.map(el => this.createNode(el));
      this.elementsStore.elements.push(...processedElements);
      return processedElements;
    }

    return [];
  }

  calculateRelativePosition(childNode, parentNode) {
    if (childNode.parentNode && childNode.position && parentNode && parentNode.position) {
      return {
        x: childNode.position.x - parentNode.position.x,
        y: childNode.position.y - parentNode.position.y,
      };
    }
    return childNode.position;
  }
}

export default NodeService;
