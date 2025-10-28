/**
 * Вычисляет площадь пересечения двух узлов.
 * @param {object} node1 - Первый узел
 * @param {object} node2 - Второй узел
 * @returns {number} - Площадь пересечения или 0, если нет пересечения.
 */
export function getIntersectionArea(node1, node2) {
  if (!node1.dimensions || !node2.dimensions || node1.dimensions.width === 0 || node2.dimensions.width === 0) {
    return 0;
  }

  const xOverlap = Math.max(0, Math.min(node1.position.x + node1.dimensions.width, node2.position.x + node2.dimensions.width) - Math.max(node1.position.x, node2.position.x));
  const yOverlap = Math.max(0, Math.min(node1.position.y + node1.dimensions.height, node2.position.y + node2.dimensions.height) - Math.max(node1.position.y, node2.position.y));

  return xOverlap * yOverlap;
}

/**
 * Finds the best parent for a dragged node from a list of potential parents based on the largest intersection area.
 * @param {object} draggedNode - The node being dragged.
 * @param {Array<object>} potentialParents - A list of nodes that could be parents.
 * @returns {object|null} - The best parent node or null if none are found.
 */
export function findBestParent(draggedNode, potentialParents) {
  if (!potentialParents || potentialParents.length === 0) {
    return null;
  }

  return potentialParents.reduce((best, current) => {
    const bestArea = getIntersectionArea(draggedNode, best);
    const currentArea = getIntersectionArea(draggedNode, current);
    return currentArea > bestArea ? current : best;
  });
}
