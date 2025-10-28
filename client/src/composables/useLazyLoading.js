import { useVueFlow } from '@vue-flow/core';
import { getVisibleBounds } from '../utils';
import { useFlowOrchestratorStore } from '../stores/flowOrchestratorStore';
import { useUiStore } from '../stores/uiStore';
import { useFlowHighlighter } from './useFlowHighlighter';
import { watch } from 'vue';
import { useElementsStore } from '../stores/elementsStore';

function applyDynamicStyles(elementIds, zoom) {
  const isZoomedOut = zoom < 0.5;
  const elementsStore = useElementsStore();
  const uiStore = useUiStore();
  elementIds.forEach(id => {
    const el = elementsStore.getElementById(id);
    if (el) {
      if (el.parentNode && ['request-name', 'headers', 'body', 'pre-script', 'post-script'].includes(el.type)) {
        el.hidden = isZoomedOut;
      }
      if (el.source && el.target) { // It's an edge
        const newStyle = { ...el.style };
        if (isZoomedOut) {
          if (uiStore.highlightedEdgeIds.includes(el.id)) { // Check if the edge is highlighted
            newStyle.strokeWidth = 8; // Double the thickness for animated lines
            newStyle.zIndex = 1000;
          } else {
            newStyle.strokeWidth = 4;
          }
        } else {
          delete newStyle.strokeWidth;
        }
        el.style = newStyle;
      }
      if (el.type === 'request') {
        const newData = { ...el.data };
        if (isZoomedOut) {
          newData.fontSize = `${(0.5125 / zoom - 0.025)}rem`;
        } else {
          delete newData.fontSize;
        }
        el.data = newData;
      }
    }
  });
}

export function useLazyLoading() {
  const { viewport, dimensions, updateNodeInternals, id: flowId } = useVueFlow();
  const orchestratorStore = useFlowOrchestratorStore();
  const uiStore = useUiStore();
  const { reapplyHighlighting } = useFlowHighlighter(flowId);
  const zoomThreshold = 0.5;

  watch(() => viewport.value.zoom, (zoom) => {
    const elementsStore = useElementsStore();
    applyDynamicStyles(elementsStore.elements.map(el => el.id), zoom);
  });

  const loadVisibleElements = async () => {
    if (!dimensions.value.width || !dimensions.value.height) return;

    const visibleBounds = getVisibleBounds(viewport.value, dimensions.value);
    const isZoomedOut = viewport.value.zoom < zoomThreshold;

    const newElements = await orchestratorStore.loadElementsByViewport(visibleBounds, updateNodeInternals, isZoomedOut);

    if (newElements && newElements.length > 0) {
      const newNodeIds = newElements.map(el => el.id);
      applyDynamicStyles(newNodeIds, viewport.value.zoom);
      updateNodeInternals(newNodeIds);
      if (uiStore.selectedTestCaseId) {
        reapplyHighlighting(viewport.value.zoom);
      }
    }
  };

  const hideOutOfViewportElements = async () => {
    if (!dimensions.value.width || !dimensions.value.height) return;

    const visibleBounds = getVisibleBounds(viewport.value, dimensions.value);

    await orchestratorStore.hideOutOfViewportElements(visibleBounds);
  };

  return { loadVisibleElements, hideOutOfViewportElements };
}
