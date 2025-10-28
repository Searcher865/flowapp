@vue-flow/monorepo • Docs

Type Alias: EdgeEventsEmit<CustomEvents>
EdgeEventsEmit<CustomEvents>: { [key in keyof EdgeEventsHandler]: EventHookTrigger<EdgeEventsHandler[key] extends Function ? Event : never> } & CustomEventHandlers<CustomEvents>

Type Parameters
• CustomEvents = object

Pager
