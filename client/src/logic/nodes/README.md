# Папка Logic/Nodes

Этот каталог содержит классы, определяющие логическую структуру и свойства различных типов узлов и ребер, используемых в приложении `vue-flow`. Эти классы служат моделями данных, отделенными от их визуального представления.

## Файлы:

- **`BaseNode.js`**: Базовый класс, от которого наследуются все узлы. Определяет общие свойства, такие как `id`, `type`, `position`, `data`, `dimensions`, `parentNode` и `extent`.
- **`Edge.js`**: Определяет структуру ребра, включая `id`, `source`, `target`, `type` (по умолчанию 'step') и `markerEnd` (использует `MarkerType.ArrowClosed` из `@vue-flow/core`).
- **`FolderNode.js`**: Расширяет `BaseNode`. Устанавливает `type` узла как `NodeType.FOLDER` и помечает его как родительский узел (`isParent: true`, `expandParent: true`).
- **`RequestNode.js`**: Расширяет `BaseNode`. Устанавливает `type` узла как `NodeType.REQUEST` и помечает его как родительский узел (`isParent: true`, `expandParent: true`).
- **`SimpleNode.js`**: Расширяет `BaseNode`. Устанавливает `type` узла как 'simple'.