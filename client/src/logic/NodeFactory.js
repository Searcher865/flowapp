import { RequestNode } from './nodes/RequestNode';
import { FolderNode } from './nodes/FolderNode';
import { SimpleNode } from './nodes/SimpleNode';
import { Edge } from './nodes/Edge';
import { NodeType } from '../constants';
import { simpleNodeDefs } from '../config/nodeDefinitions.js';

const nodeRegistry = {
  [NodeType.REQUEST]: RequestNode,
  [NodeType.FOLDER]: FolderNode,
  [NodeType.SIMPLE]: SimpleNode,
};

class NodeFactory {
  static create(type, initialData = {}, dataStore) {
    if (initialData.source && initialData.target) {
      return new Edge(initialData);
    }

    // Set default position if not provided
    const defaultPosition = { x: Math.random() * 400, y: Math.random() * 100 };
    initialData.position = { ...defaultPosition, ...initialData.position };

    // If instanceId is nested in `data`, promote it to the top level
    if (initialData.data?.instanceId) {
      initialData.instanceId = initialData.data.instanceId;
      const { instanceId, ...restData } = initialData.data;
      initialData.data = restData;
    }

    const NodeClass = nodeRegistry[type];
    if (NodeClass) {
      // Pass initialData and dataStore to the constructor
      return new NodeClass(initialData, dataStore);
    }

    // Fallback for simple nodes not in the main registry
    if (simpleNodeDefs[type]) {
      const data = { ...initialData, type }; // Ensure type is set on the main object
      return new SimpleNode(data, dataStore);
    }

    console.error(`Unknown node type: ${type}`);
    return null;
  }
}

export default NodeFactory;