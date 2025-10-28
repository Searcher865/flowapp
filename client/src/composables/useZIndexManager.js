import { useElementsStore } from '../stores/elementsStore';

export function useZIndexManager() {
  const elementsStore = useElementsStore();

  const updateChildEdgesZIndex = (requestNode, zIndex) => {
    if (!requestNode || requestNode.type !== 'request') return;

    const children = elementsStore.elements.filter(el => el.parentNode === requestNode.id);
    const childIds = children.map(c => c.id);

    if (childIds.length === 0) return;

    const edges = elementsStore.elements.filter(el => el.source && childIds.includes(el.source) && childIds.includes(el.target));

    edges.forEach(edge => {
      edge.zIndex = zIndex;
    });
  };

  const elevateChildEdges = (requestNode) => {
    updateChildEdgesZIndex(requestNode, 2000); // High z-index to be on top of selected node
  };

  const resetChildEdgesZIndex = (requestNode) => {
    updateChildEdgesZIndex(requestNode, 10); // Default edge z-index
  };

  return {
    elevateChildEdges,
    resetChildEdgesZIndex,
  };
}
