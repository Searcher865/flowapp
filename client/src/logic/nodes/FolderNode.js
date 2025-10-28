import { BaseNode } from './BaseNode';
import { NodeType } from '../../constants';

export class FolderNode extends BaseNode {
  constructor(data, dataStore) {
    super(data, dataStore);
    this.type = NodeType.FOLDER;
    this.isParent = true;
    this.expandParent = true;
  }
}