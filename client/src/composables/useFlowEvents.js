import { useVueFlow } from '@vue-flow/core';
import { useInteractionStore } from '../stores/interactionStore';
import { useElementsStore } from '../stores/elementsStore';
import { useFlowOrchestratorStore } from '../stores/flowOrchestratorStore';
import { useLazyLoading } from './useLazyLoading';
import { useVueFlowInstance } from './useVueFlowInstance';
import { useFlowHandlers } from './useFlowHandlers';
import FlowInteractionService from '../logic/FlowInteractionService';
import { debounce } from '../utils';
import { useUiStore } from '../stores/uiStore';

export function useFlowEvents(elements) {
  const { onConnect, onNodeDragStop, onNodesChange, onEdgesChange, onMoveEnd, onViewportChange, updateNodeInternals, getNodes, onEdgeClick, onNodeClick, onPaneClick } = useVueFlow();
  const interactionStore = useInteractionStore();
  const elementsStore = useElementsStore();
  const orchestratorStore = useFlowOrchestratorStore();
  const { loadVisibleElements, hideOutOfViewportElements } = useLazyLoading();
  const interactionService = new FlowInteractionService(interactionStore, elements, getNodes);
  const uiStore = useUiStore();
  const {
    onConnect: handleConnect, 
    onNodeDragStop: handleNodeDragStop, 
    onNodesChange: handleNodesChange,
    onEdgesChange: handleEdgesChange 
  } = useFlowHandlers(interactionService);

  // Debounced versions of lazy loading functions
  const debouncedLoad = debounce(() => loadVisibleElements(), 100);
  const debouncedHide = debounce(hideOutOfViewportElements, 300);

  // Register Vue Flow event handlers
  onConnect(handleConnect);
  onNodeDragStop(handleNodeDragStop);
  onNodesChange(handleNodesChange);
  onEdgesChange(handleEdgesChange);

  onEdgeClick(({ edge }) => {
    uiStore.setSelectedEdgeId(edge.id);
  });

  onNodeClick(() => {
    uiStore.clearSelectedEdgeId();
  });

  onPaneClick(() => {
    uiStore.clearSelectedEdgeId();
  });

  onViewportChange(() => {
    debouncedLoad();
  });

  onMoveEnd(() => {
    debouncedHide();
  });

  return {
    // No explicit return needed as handlers are registered directly
  };
}
