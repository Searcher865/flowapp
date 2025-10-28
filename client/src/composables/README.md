This directory contains Vue 3 composables (reusable stateful logic).

### `useFlowEvents.js`

This composable centralizes all Vue Flow event handling. It registers handlers for events like node dragging, connecting, and viewport changes. It initializes the `FlowInteractionService` and provides it with the necessary context, such as the `getNodes` function from `useVueFlow`, allowing the service to interact with the flow state without being a Vue component itself.

### `useFlowHandlers.js`

Handles complex interactions on the Vue Flow canvas, such as connecting nodes and handling drag-and-stop events. It uses the `FlowInteractionService` to apply the appropriate logic.

### `useLazyLoading.js`

Implements lazy loading of elements based on the visible area of the viewport to improve performance.

### `useMouse.js`

Tracks the mouse position. (Note: Review if this is still in active use).

### `useNodeDimensions.js`

A composable for tracking and managing the dimensions of a node.

### `useDragAndDrop.js`

This composable contains all the logic required for the drag-and-drop functionality. It manages the state of the dragged element and handles the `dragstart`, `dragover`, `dragleave`, and `drop` events. Upon a successful drop, it calculates the node's position on the canvas and delegates the node creation process to the `interactionStore`.

### `useTestCaseTree.js`

This composable constructs and filters the hierarchical tree structure of test cases, folders, and requests for display in the Test Cases Management modal. It now supports filtering by multiple selected types (folder names, request names, presence/content of headers, body, pre-scripts, post-scripts, and code blocks) and a search text value.