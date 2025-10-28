import { useInteractionStore } from '../stores/interactionStore';
import { useElementsStore } from '../stores/elementsStore';
import { useZIndexManager } from './useZIndexManager';

export function useFlowHandlers(interactionService) {
  const interactionStore = useInteractionStore();
  const elementsStore = useElementsStore();
  const { elevateChildEdges, resetChildEdgesZIndex } = useZIndexManager();

  const onConnect = (connection) => {
    interactionStore.addEdge(connection);
  };

  const onNodeDragStop = (event) => {
    interactionService.handleNodeDrop(event);
  };

  const onNodesChange = (changes) => {
    elementsStore.applyChanges(changes, true);

    for (const change of changes) {
      if (change.type === 'select') {
        const node = elementsStore.getElementById(change.id);
        if (node && node.type === 'request') {
          if (change.selected) {
            elevateChildEdges(node);
          } else {
            resetChildEdgesZIndex(node);
          }
        }
      }
    }

    if (interactionStore.lazyLoadingCounter > 0) {
      return;
    }

    const idsToRemove = [];
    for (const change of changes) {
      if (change.type === 'position' && !change.dragging && change.position) {
        interactionStore.moveNode({ id: change.id, position: change.position });
      } else if (change.type === 'dimensions' && change.dimensions && !change.resizing) {
        const update = {
          id: change.id,
          dimensions: {
            width: change.dimensions.width,
            height: change.dimensions.height,
          },
        };
        interactionStore.updateNodeDimensions(update);
      } else if (change.type === 'remove') {
        idsToRemove.push(change.id);
      }
    }

    if (idsToRemove.length > 0) {
      interactionStore.deleteElements(idsToRemove);
    }
  };

  const onEdgesChange = (changes) => {
    elementsStore.applyChanges(changes, false);

    const idsToRemove = changes.filter(c => c.type === 'remove').map(c => c.id);

    if (idsToRemove.length > 0) {
      interactionStore.deleteElements(idsToRemove);
    }
  };

  return {
    onConnect,
    onNodeDragStop,
    onNodesChange,
    onEdgesChange,
  };
}
