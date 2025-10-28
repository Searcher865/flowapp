import { DropStrategy } from './DropStrategy';

export class CanvasDropStrategy extends DropStrategy {
  handleDrop(context, draggedNode, potentialParent) {
    // potentialParent is null when dropped on the canvas
    const currentElement = context.elements.value.find(el => el.id === draggedNode.id);

    const payload = {
      id: draggedNode.id,
      position: draggedNode.position,
    };

    // If the node had a parent, it means we are un-nesting it.
    if (currentElement && currentElement.parentNode) {
      payload.parentNode = null;
    }

    context.store.moveNode(payload);
  }
}
