# Architecture and Relationships

This document describes the architecture of the client application, its main components, and their relationships.

## State Management (Pinia)

The application uses Pinia for state management. The state is divided into several stores:

-   `elementsStore`: Manages the state of the nodes and edges on the canvas.
-   `flowApiStore`: Handles all communication with the backend API.
-   `flowOrchestratorStore`: Orchestrates high-level operations, such as initializing the flow.
-   `interactionStore`: Manages user interactions with the flow, such as adding nodes, nesting, etc.

### Composables for Modularity

-   **`composables/useModalManager.js`**: This composable centralizes the state and logic for managing various modal windows (e.g., `ScriptInstanceModal`, `EditRequestNameModal`, `HeadersInstanceModal`, `BodyInstanceModal`). It encapsulates the `ref`s for modal visibility, the currently edited instance, and the handlers for saving or deleting instances, interacting directly with the `dataStore`.
-   **`composables/useFlowEvents.js`**: This composable encapsulates all Vue Flow event handling logic, including `onConnect`, `onNodeDragStop`, `onNodesChange`, `onViewportChange`, and `onMoveEnd`. It integrates `useLazyLoading` and `useFlowHandlers` to manage element loading, hiding, and interaction events, ensuring a cleaner separation of concerns in `FlowBuilder.vue`.

## UI Architecture and State

The client-side UI and state management are built around Vue 3, Pinia, and Vue Flow. Recent updates have centralized UI state and node creation logic.

### UI State (`stores/uiStore.js`)

- A simple Pinia store responsible for managing global UI state.
- Currently, it holds the `isSidebarOpen` state and a `toggleSidebar` action to control the visibility of the main sidebar.
- **New:** It now also manages the state for the 'Test Case Assembly Mode', including `isBuildingTestCase`, `currentBuildingTestCaseId`, `currentBuildingTestCaseName`, and `testCaseSequenceNumbers` (a map of nodeId to its assigned sequence number within the current test case). It provides actions like `startBuildingTestCase`, `finishBuildingTestCase`, and `addNodeToCurrentTestCase`.

### Node Palette and Configuration (`config/entities.js`)

- The list of all available node types that can be created is no longer hardcoded in components.
- It is now centralized in `src/config/entities.js`. This file exports an array of entity objects, each defining a node's `type`, `label`, and `icon`.
- Both the Drag & Drop sidebar and the (now removed) header menu use this file as a single source of truth.

### Drag & Drop Node Creation

-   **`composables/useDragAndDrop.js`**: A dedicated composable that encapsulates all client-side logic for the drag-and-drop feature.
    -   It handles `dragstart` from the sidebar and `dragover`/`drop` on the main canvas.
    -   It uses Vue Flow's `screenToFlowCoordinate` helper to translate screen coordinates to canvas coordinates.
-   **`components/layout/Sidebar.vue`**: A new component that displays the list of draggable entities from `config/entities.js`.
-   **`components/layout/TheHeader.vue`**: Contains the toggle button for the sidebar and buttons for creating new requests and folders. The previous "Entities" dropdown menu has been removed.

### Unified Node Creation Flow

The logic for creating a new node has been unified to ensure consistency whether it's added from the sidebar or any future UI element.

1.  A UI event (e.g., `onDrop` from `useDragAndDrop`) triggers the process.
2.  It calls the `addNode(type, payload)` action in `stores/interactionStore.js`. The `payload` can contain specific data, such as the `position` from a drop event.
3.  `interactionStore` calls `NodeFactory.create()` to create a preliminary node object.
4.  It then sends this object to the backend via an API call (`apiStore.createElement`) to persist it in the database.
5.  Upon a successful response from the server (which includes the database `_id`), `interactionStore` adds the final, validated node to the local `elementsStore`.
6.  Finally, it broadcasts a WebSocket message (`nodeAdded`) to inform other connected clients of the new node.

## Функциональность Тест-кейсов

Эта новая функциональность позволяет пользователям создавать и управлять тест-кейсами в приложении, а также собирать их, добавляя элементы из рабочего пространства.

### Компоненты бэкенда:

-   **`server/src/models/testCaseModel.js`**: Определяет схему Mongoose для тест-кейсов, храня такие свойства, как `name`, `description` и массив `elements`, который теперь хранит объекты с `nodeId` и `sequenceNumber`.
-   **`server/src/services/testCaseService.js`**: Содержит бизнес-логику для операций CRUD с тест-кейсами, взаимодействуя с моделью `TestCase`. Метод `addNodeToTestCase` теперь определяет следующий порядковый номер для узла, добавляет его в массив `elements` тест-кейса и возвращает этот порядковый номер.
-   **`server/src/controllers/testCaseController.js`**: Обрабатывает входящие API-запросы, связанные с тест-кейсами, делегируя их `testCaseService` и отправляя ответы. Метод `addNodeToTestCase` теперь возвращает только `sequenceNumber` после успешного добавления узла.
-   **`server/src/routes/testCaseRoutes.js`**: Определяет конечные точки API для `/api/testcases`, сопоставляя их с методами `testCaseController`. Маршрут `POST /api/testcases/:testCaseId/nodes` используется для добавления узлов в тест-кейс.

### Компоненты фронтенда:

-   **`client/src/stores/uiStore.js`**: Управляет состоянием видимости (`isTestCasesModalOpen`) для `TestCasesModal` и предоставляет функцию (`openTestCasesModal`) для его открытия. Добавлены новые состояния `isBuildingTestCase`, `currentBuildingTestCaseId`, `currentBuildingTestCaseName` и `testCaseSequenceNumbers` (карта nodeId к его порядковому номеру). Функции `startBuildingTestCase`, `finishBuildingTestCase` управляют режимом сборки, а `addNodeToCurrentTestCase` отправляет запрос на добавление узла в текущий собираемый тест-кейс и обновляет `testCaseSequenceNumbers`.
-   **`client/src/stores/dataStore.js`**: Включает `ref`ы (`testCases`) и асинхронные функции (`fetchTestCases`, `createTestCase`, `deleteTestCase`) для взаимодействия с бэкенд-API для тест-кейсов.
-   **`client/src/services/api.js`**: Расширяет `ApiService` для выполнения HTTP-запросов к конечным точкам API тест-кейсов.
-   **`client/src/components/modals/TestCasesModal.vue`**: Новый компонент Vue, который служит модальным интерфейсом для функциональности тест-кейсов. Он отображает список тест-кейсов, позволяет пользователям вводить новое имя тест-кейса. Кнопка "Создать тест кейс" теперь только создает новый тест-кейс. Для каждого тест-кейса в списке появилась кнопка "Собрать", которая при нажатии активирует режим сборки для этого тест-кейса и меняется на "Завершить". Нажатие "Завершить" деактивирует режим сборки.
-   **`client/src/components/nodes/RequestNode.vue` и `client/src/components/nodes/FolderNode.vue`**: В этих компонентах узлов теперь отображается `NodeToolbar` с кнопкой "+" в режиме сборки тест-кейса. При нажатии на эту кнопку, узел добавляется в текущий тест-кейс, и над ним появляется зеленый кружок с порядковым номером, полученным от бэкенда.
-   **`client/src/views/FlowBuilder.vue`**: В `NodeToolbar` добавлен условный рендеринг кнопки "+", которая появляется только в режиме сборки тест-кейса. При нажатии на эту кнопку, ID выбранного узла добавляется в текущий собираемый тест-кейс через `uiStore.addNodeToCurrentTestCase`.
-   **`client/src/components/layout/TheHeader.vue`**: В навигацию заголовка добавлена новая кнопка "Тест кейсы". Нажатие этой кнопки вызывает `uiStore.openTestCasesModal()` для открытия `TestCasesModal`.