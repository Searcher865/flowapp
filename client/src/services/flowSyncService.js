import { useElementsStore } from '../stores/elementsStore';
import { useDataStore } from '../stores/dataStore';
import socketService from './socketService';

class FlowSyncService {
  constructor() {
    this.isInitialized = false;
  }

  initialize(flowId) {
    if (this.isInitialized) {
      console.warn('FlowSyncService is already initialized.');
      return;
    }

    const elementsStore = useElementsStore();
    const dataStore = useDataStore();

    socketService.on(message => {
      const { type, payload } = message;
      switch (type) {
        case 'nodeAdded':
          elementsStore.addNode(payload);
          break;
        case 'elementsDeleted':
          elementsStore.removeElementsById(payload.ids);
          break;
        case 'nodeMoved':
          elementsStore.elementUpdated(payload);
          break;
        case 'nodeNested':
          elementsStore.elementUpdated(payload);
          break;
        case 'nodeDimensionsUpdated':
          elementsStore.updateNodeDimensions(payload);
          break;
        case 'nodeDataUpdated':
          elementsStore.updateNodeData(payload);
          break;
        case 'elementUpdated':
          elementsStore.elementUpdated(payload);
          break;
        case 'instanceUpdated':
          dataStore.updateLocalInstance(payload);
          break;
      }
    });

    socketService.connect('ws://localhost:3002', flowId);
    this.isInitialized = true;
  }
}

// Export a singleton instance of the service
const flowSyncService = new FlowSyncService();
export default flowSyncService;
