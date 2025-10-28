@vue-flow/monorepo • Docs

Type Alias: ToGraphEdge<T>
ToGraphEdge<T>: GraphEdge<T extends Edge<infer Data> ? Data : never, T extends Edge<never, infer CustomEvents> ? CustomEvents : never, T extends Edge<never, never, infer Type> ? Type : never>

Type Parameters
• T extends Edge

Pager
