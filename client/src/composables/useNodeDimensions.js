import { computed } from 'vue';
import { useNode } from '@vue-flow/core';

export function useNodeDimensions(initialStyle = {}) {
  const { node } = useNode();

  const nodeStyle = computed(() => {
    const style = { ...initialStyle };
    if (node?.dimensions?.width && node?.dimensions?.height) {
      style.width = `${node.dimensions.width}px`;
      style.height = `${node.dimensions.height}px`;
    }
    return style;
  });

  return { nodeStyle };
}
