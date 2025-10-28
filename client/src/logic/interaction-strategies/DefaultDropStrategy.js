import { DropStrategy } from './DropStrategy';

export class DefaultDropStrategy extends DropStrategy {
  handleDrop(context, draggedNode, potentialParent) {
    // Do nothing by default
  }
}
