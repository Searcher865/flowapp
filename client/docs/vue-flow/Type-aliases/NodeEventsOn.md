@vue-flow/monorepo • Docs

Type Alias: NodeEventsOn<CustomEvents>
NodeEventsOn<CustomEvents>: { [key in keyof NodeEventsHandler]: EventHookOn<NodeEventsHandler[key] extends Function ? Event : never> } & CustomEventHandlers<CustomEvents>

Type Parameters
• CustomEvents = object