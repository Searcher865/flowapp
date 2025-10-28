import { MarkerType } from '@vue-flow/core';

export class Edge {
  constructor(data) {
    this.id = data._id || data.id;
    this.source = data.source;
    this.target = data.target;
    this.type = data.type || 'step';
    this.markerEnd = data.markerEnd || {
      type: MarkerType.ArrowClosed,
      color: '#ff8a80',
      width: 37.5,
      height: 37.5,
    };
    this.zIndex = 10;
    // copy any other properties
    Object.assign(this, data);
  }
}
