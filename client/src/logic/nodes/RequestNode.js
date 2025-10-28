import { BaseNode } from './BaseNode';
import { NodeType } from '../../constants';

export class RequestNode extends BaseNode {
  constructor(data, dataStore) {
    super(data, dataStore);
    this.type = NodeType.REQUEST;
    this.isParent = true;
    this.expandParent = true;
  }
}