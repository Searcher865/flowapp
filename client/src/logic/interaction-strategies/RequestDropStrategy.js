import { DropStrategy } from './DropStrategy';
import { getIntersectionArea } from '../../utils/geometry.js';

export class RequestDropStrategy extends DropStrategy {
  handleDrop(context, draggedNode, potentialParent) {
    const intersectionArea = getIntersectionArea(draggedNode, potentialParent);
    if (intersectionArea === 0) {
      return;
    }

    const currentElement = context.elements.value.find(el => el.id === draggedNode.id);

    // This logic is now simplified because the service layer prevents this
    // strategy from being called for nodes that already have a parent.

    // If the node already has a different parent, prevent re-parenting.
    if (currentElement && currentElement.parentNode && currentElement.parentNode !== potentialParent.id) {
      console.warn(`Node ${draggedNode.id} already has a parent. Re-parenting is not allowed.`);
      return;
    }

    // If the node has no parent, proceed with nesting.
    const relativePosition = {
      x: draggedNode.position.x - potentialParent.position.x,
      y: draggedNode.position.y - potentialParent.position.y,
    };

    context.store.nestNode({
      childId: draggedNode.id,
      parentId: potentialParent.id,
      position: relativePosition,
    });
  }
}