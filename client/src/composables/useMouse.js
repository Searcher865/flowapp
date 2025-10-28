import { ref, onMounted, onUnmounted } from 'vue';

// По соглашению, имя composable-функции должно начинаться с "use"
export function useMouse() {
  // состояние, инкапсулированное и управляемое функцией
  const x = ref(0);
  const y = ref(0);

  // composable может обновлять свое состояние с течением времени
  function update(event) {
    x.value = event.pageX;
    y.value = event.pageY;
  }

  // composable также может подключаться к жизненному циклу компонента,
  // чтобы устанавливать и убирать побочные эффекты (side effects)
  onMounted(() => window.addEventListener('mousemove', update));
  onUnmounted(() => window.removeEventListener('mousemove', update));

  // возвращаем управляемое состояние
  return { x, y };
}
