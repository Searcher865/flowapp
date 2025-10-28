import { DefaultDropStrategy } from './DefaultDropStrategy';
import { RequestDropStrategy } from './RequestDropStrategy';
import { NodeType } from '../../constants';

const strategyRegistry = {
  [NodeType.REQUEST]: new RequestDropStrategy(),
  default: new DefaultDropStrategy(),
};

export class DropStrategyFactory {
  static getStrategy(nodeType) {
    return strategyRegistry[nodeType] || strategyRegistry.default;
  }
}