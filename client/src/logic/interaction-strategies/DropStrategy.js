export class DropStrategy {
  handleDrop(context, draggedNode, potentialParent) {
    throw new Error('handleDrop method must be implemented');
  }
}
