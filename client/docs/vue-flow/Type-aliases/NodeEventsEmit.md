@vue-flow/monorepo • Docs

Type Alias: NodeEventsEmit<CustomEvents>
NodeEventsEmit<CustomEvents>: { [key in keyof NodeEventsHandler]: EventHookTrigger<NodeEventsHandler[key] extends Function ? Event : never> } & CustomEventHandlers<CustomEvents>

Type Parameters
• CustomEvents = object

Pager
