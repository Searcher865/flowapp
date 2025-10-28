const getIntersectionArea = (rect1, rect2) => {
  const ix = Math.max(rect1.x, rect2.x);
  const iy = Math.max(rect1.y, rect2.y);
  const iw = Math.min(rect1.x + rect1.width, rect2.x + rect2.width) - ix;
  const ih = Math.min(rect1.y + rect1.height, rect2.y + rect2.height) - iy;

  if (iw <= 0 || ih <= 0) {
    return 0;
  }
  return iw * ih;
};

const isNodeVisible = (node, viewport) => {
  const { x, y, width, height } = viewport;
  if (!node.dimensions || !node.dimensions.width || !node.dimensions.height) {
    return node.position.x >= x && node.position.x <= x + width &&
           node.position.y >= y && node.position.y <= y + height;
  }

  const nodeRect = {
    x: node.position.x,
    y: node.position.y,
    width: node.dimensions.width,
    height: node.dimensions.height,
  };

  const intersectionArea = getIntersectionArea(nodeRect, viewport);
  const nodeArea = nodeRect.width * nodeRect.height;

  return nodeArea > 0 && (intersectionArea / nodeArea) >= 0.1;
};

module.exports = {
  getIntersectionArea,
  isNodeVisible,
};
