import { getIntersectionArea } from '../utils/geometry.js';

function isContained(childNode, parentNode) {
  console.log('[isContained] CALLED');
  if (!childNode.dimensions || !parentNode.dimensions) {
    console.log('[isContained] Missing dimensions');
    return false;
  }

  const childPos = childNode.computedPosition || childNode.position;
  const parentPos = parentNode.computedPosition || parentNode.position;

  console.log('[isContained] Child:', JSON.parse(JSON.stringify(childPos)), JSON.parse(JSON.stringify(childNode.dimensions)));
  console.log('[isContained] Parent:', JSON.parse(JSON.stringify(parentPos)), JSON.parse(JSON.stringify(parentNode.dimensions)));

  const childRect = { x1: childPos.x, y1: childPos.y, x2: childPos.x + childNode.dimensions.width, y2: childPos.y + childNode.dimensions.height };
  const parentRect = { x1: parentPos.x, y1: parentPos.y, x2: parentPos.x + parentNode.dimensions.width, y2: parentPos.y + parentNode.dimensions.height };

  const contained = childRect.x1 >= parentRect.x1 && childRect.y1 >= parentRect.y1 && childRect.x2 <= parentRect.x2 && childRect.y2 <= parentRect.y2;
  console.log('[isContained] Result:', contained);
  return contained;
}

export default class FlowInteractionService {
  constructor(interactionStore, elements, getNodes) {
    console.log('[FlowInteractionService] CONSTRUCTOR');
    this.interactionStore = interactionStore;
    this.elements = elements;
    this.getNodes = getNodes;
    this.handleNodeDrop = this.handleNodeDrop.bind(this);
  }

  handleNodeDrop(event) {
    console.log('[handleNodeDrop] FUNCTION CALLED');
    const { node } = event;
    console.log('[handleNodeDrop] Dropped node:', JSON.parse(JSON.stringify(node)));

    const originalNode = this.elements.value.find(el => el.id === node.id);
    console.log('[handleNodeDrop] Original node from store:', JSON.parse(JSON.stringify(originalNode)));

    if (originalNode && originalNode.parentNode) {
      console.log(`[handleNodeDrop] Node has an existing parent: ${originalNode.parentNode}`);
      const parentElement = this.getNodes.value.find(n => n.id === originalNode.parentNode);
      console.log('[handleNodeDrop] Parent element from flowInstance:', JSON.parse(JSON.stringify(parentElement)));

      if (parentElement && isContained(node, parentElement)) {
        console.log('[handleNodeDrop] Node is still contained in its parent. Treating as a move.');
        
        console.log('[handleNodeDrop] Parent details:', { pos: parentElement.computedPosition, dims: parentElement.dimensions });
        console.log('[handleNodeDrop] Child details (before):', { pos: originalNode.computedPosition, dims: originalNode.dimensions });
        console.log('[handleNodeDrop] Child details (after):', { pos: node.computedPosition, dims: node.dimensions });

        const newPosition = {
          x: node.computedPosition.x - parentElement.computedPosition.x,
          y: node.computedPosition.y - parentElement.computedPosition.y,
        };

        console.log('[handleNodeDrop] Calculated new relative position:', newPosition);

        this.interactionStore.moveNode({
          id: node.id,
          position: newPosition,
          parentNode: originalNode.parentNode,
          extent: 'parent',
        });
        return;
      } else {
        console.log('[handleNodeDrop] Node is NOT contained in its parent. Aborting.');
        alert("Нельзя убрать родителя у элемента.");
        return;
      }
    }

    console.log('[handleNodeDrop] Node does not have a parent. Proceeding with new parent detection.');
    let potentialParent = null;
    let minArea = Infinity;

    for (const element of this.getNodes.value) {
      if (element.id === node.id || element.type === 'step') {
        continue;
      }

      if (isContained(node, element)) {
        let isValidParent = false;
        if (element.type === 'folder' && node.type === 'request') {
          isValidParent = true;
        }
        const allowedInRequest = ['request-name', 'headers', 'body', 'pre-script', 'post-script'];
        if (element.type === 'request' && allowedInRequest.includes(node.type)) {
          isValidParent = true;
        }

        if (isValidParent) {
          const area = element.dimensions.width * element.dimensions.height;
          if (area < minArea) {
            minArea = area;
            potentialParent = element;
          }
        }
      }
    }

    let parentNode = null;
    let extent = undefined;
    let newPosition = node.position;

    if (potentialParent) {
      parentNode = potentialParent.id;
      extent = 'parent';
      newPosition = {
        x: node.position.x - potentialParent.position.x,
        y: node.position.y - potentialParent.position.y,
      };
    }

    this.interactionStore.moveNode({
      id: node.id,
      position: newPosition,
      parentNode: parentNode,
      extent: extent,
    });
  }
}
