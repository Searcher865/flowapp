import { ref } from 'vue';

const vueFlowInstance = ref(null);

export function useVueFlowInstance() {
  const setInstance = (instance) => {
    vueFlowInstance.value = instance;
  };

  return {
    vueFlowInstance,
    setInstance,
  };
}
