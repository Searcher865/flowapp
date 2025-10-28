@vue-flow/monorepo • Docs

Type Alias: EdgeEventsOn<CustomEvents>
EdgeEventsOn<CustomEvents>: { [key in keyof EdgeEventsHandler]: EventHookOn<EdgeEventsHandler[key] extends Function ? Event : never> } & CustomEventHandlers<CustomEvents>

Type Parameters
• CustomEvents = object

Pager
