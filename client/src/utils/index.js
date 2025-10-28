/**
 * Проверяет, пересекается ли один узел с другим.
 * @param {object} node1 - Первый узел
 * @param {object} node2 - Второй узел
 * @returns {boolean}
 */
export function isOverlapping(node1, node2) {
  // Убедимся, что у узлов есть размеры
  if (!node1.dimensions || !node2.dimensions || node1.dimensions.width === 0 || node2.dimensions.width === 0) {
    return false;
  }

  const node1Right = node1.position.x + node1.dimensions.width;
  const node1Bottom = node1.position.y + node1.dimensions.height;

  const node2Right = node2.position.x + node2.dimensions.width;
  const node2Bottom = node2.position.y + node2.dimensions.height;

  // Проверка на отсутствие пересечения
  if (
    node1.position.x >= node2Right ||
    node1Right <= node2.position.x ||
    node1.position.y >= node2Bottom ||
    node1Bottom <= node2.position.y
  ) {
    return false;
  }

  return true;
}

/**
 * Calculates the visible bounds of the viewport in flow coordinates.
 * @param {object} viewport - The viewport object from useVueFlow.
 * @param {object} dimensions - The dimensions object from useVueFlow.
 * @returns {object} - The visible bounds.
 */
export function getVisibleBounds(viewport, dimensions) {
  const { x, y, zoom } = viewport;
  const { width, height } = dimensions;

  const viewMin = { x: -x / zoom, y: -y / zoom };
  const viewMax = { x: (-x + width) / zoom, y: (-y + height) / zoom };

  return {
    x: viewMin.x,
    y: viewMin.y,
    width: viewMax.x - viewMin.x,
    height: viewMax.y - viewMin.y,
  };
}

/**
 * Debounce utility function.
 * @param {function} func - The function to debounce.
 * @param {number} delay - The debounce delay.
 * @returns {function} - The debounced function.
 */
export function debounce(func, delay) {
  let timeout;
  return function(...args) {
    const context = this;
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(context, args), delay);
  };
}