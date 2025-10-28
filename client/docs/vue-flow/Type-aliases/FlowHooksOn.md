@vue-flow/monorepo • Docs

Type Alias: FlowHooksOn
FlowHooksOn: Readonly<{ [key in keyof FlowEvents as `on${Capitalize<key>}`]: EventHookOn<FlowEvents[key]> }>

Pager
