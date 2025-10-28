import { useVueFlow } from '@vue-flow/core';
import { useElementsStore } from '../stores/elementsStore';
import { useUiStore } from '../stores/uiStore';
import apiService from '../services/api';

export function useFlowHighlighter(flowId) {
  const { viewport } = useVueFlow();
  const elementsStore = useElementsStore();
  const uiStore = useUiStore();

  const unhighlightEdges = () => {
    const edgeIds = uiStore.highlightedEdgeIds;
    if (edgeIds.length === 0) return;

    const storeElements = elementsStore.elements;
    storeElements.forEach(el => {
      if (edgeIds.includes(el.id)) {
        delete el.animated;
        delete el.style;
      }
    });
    elementsStore.elements = [...storeElements];
    uiStore.clearHighlightedEdgeIds();
  };

  const reapplyHighlighting = (zoom) => {
    const edgeIds = uiStore.highlightedEdgeIds;
    if (edgeIds.length === 0) return;

    const isZoomedOut = zoom < 0.5;
    const strokeWidth = isZoomedOut ? 8 : 4;

    const storeElements = elementsStore.elements;
    storeElements.forEach(el => {
      if (edgeIds.includes(el.id)) {
        el.animated = true;
        el.style = { stroke: 'hotpink', strokeDasharray: '5, 5', zIndex: 1000, 'stroke-width': strokeWidth };
      }
    });
    elementsStore.elements = [...storeElements];
  }

  const highlightTestCaseEdges = async (testCaseId) => {
    unhighlightEdges();
    if (!testCaseId) return;

    try {
      const edgesToHighlight = await apiService.getAllElements(flowId.value, { testCases: [testCaseId], type: 'step' });
      if (!edgesToHighlight || edgesToHighlight.length === 0) return;

      // Add edges to the store if they don't exist
      elementsStore.addElements(edgesToHighlight.filter(edge => !elementsStore.getElementById(edge.id)));

      const edgeIds = edgesToHighlight.map(e => e.id);
      uiStore.setHighlightedEdgeIds(edgeIds);

      reapplyHighlighting(viewport.value.zoom);

    } catch (error) {
      console.error(`Failed to highlight edges for test case ${testCaseId}:`, error);
    }
  };

  return {
    highlightTestCaseEdges,
    unhighlightEdges,
    reapplyHighlighting,
  };
}
