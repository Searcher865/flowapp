import { useVueFlow } from '@vue-flow/core';
import { ref, watch } from 'vue';
import { useInteractionStore } from '../stores/interactionStore';
import { useUiStore } from '../stores/uiStore';
import { getIntersectionArea } from '../utils/geometry.js';

// Global state for DnD
const draggedType = ref(null);
const draggedElementId = ref(null);
const draggedData = ref(null);
const isDragOver = ref(false);
const isDragging = ref(false);

export default function useDragAndDrop() {
  const { screenToFlowCoordinate, getNodes } = useVueFlow();
  const interactionStore = useInteractionStore();
  const uiStore = useUiStore();

  watch(isDragging, (dragging) => {
    document.body.style.userSelect = dragging ? 'none' : '';
  });

  function onDragStart(event, type, elementId, data) {
    if (event.dataTransfer) {
      event.dataTransfer.setData('application/vueflow', type);
      event.dataTransfer.effectAllowed = 'move';
    }
    draggedType.value = type;
    draggedElementId.value = elementId;
    draggedData.value = data;
    isDragging.value = true;
    
    const onDragEnd = () => {
      isDragging.value = false;
      isDragOver.value = false;
      draggedType.value = null;
      draggedElementId.value = null;
      draggedData.value = null;
      document.removeEventListener('drop', onDragEnd);
      document.removeEventListener('dragend', onDragEnd);
    };

    document.addEventListener('drop', onDragEnd);
    document.addEventListener('dragend', onDragEnd);
  }

  function onDragOver(event) {
    event.preventDefault();
    if (draggedType.value) {
      isDragOver.value = true;
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'move';
      }
    }
  }

  function onDragLeave() {
    isDragOver.value = false;
  }

  function onDrop(event) {
    if (!draggedType.value) return;

    const position = screenToFlowCoordinate({
      x: event.clientX,
      y: event.clientY,
    });

    const tempNode = { position, dimensions: { width: 1, height: 1 } };
    const allNodes = getNodes.value;

    const targetNode = allNodes.find((n) => {
      // Prevent nesting a request inside another request
      if (n.type === 'request' && draggedType.value === 'request') {
        return false;
      }

      if (getIntersectionArea(n, tempNode) <= 0) {
        return false;
      }

      if (n.type === 'folder') {
        return true;
      }

      const allowedInRequest = ['request-name', 'headers', 'body', 'pre-script', 'post-script'];
      if (n.type === 'request' && allowedInRequest.includes(draggedType.value)) {
        return true;
      }

      return false;
    });

    if (targetNode) {
      const nestedPosition = {
        x: position.x - targetNode.position.x,
        y: position.y - targetNode.position.y,
      };
      interactionStore.addNestedNode({
        type: draggedType.value,
        parentId: targetNode.id,
        position: nestedPosition,
        data: draggedData.value,
      });
    } else {
      interactionStore.addNode(draggedType.value, { position, data: draggedData.value });
    }

    if (draggedElementId.value) {
      uiStore.removeElementFromSidebar(draggedElementId.value);
    }
  }

  return {
    isDragOver,
    onDragStart,
    onDragLeave,
    onDragOver,
    onDrop,
  };
}