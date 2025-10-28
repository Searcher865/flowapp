import { BaseNode } from './BaseNode';

export class SimpleNode extends BaseNode {
  constructor(data, dataStore) {
    super(data, dataStore);
    this.type = data.type || 'simple';
  }
}