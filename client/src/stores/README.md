
This directory holds the Pinia stores for state management.

-   `elementsStore`: Manages the raw state of nodes and edges for Vue Flow.
-   `flowApiStore`: Handles API calls to the backend.
-   `flowOrchestratorStore`: Orchestrates high-level application flows.
-   `interactionStore`: Manages user interactions and business logic (e.g., creating nodes, nesting).

### `uiStore.js`

This store is responsible for managing global UI state that is not directly related to the flow elements themselves. Its primary role is to control the visibility of UI components like the main sidebar.

-   **State**:
    -   `isSidebarOpen`: A boolean that determines if the sidebar is visible.
    -   `isTestCasesModalOpen`: A boolean that determines if the Test Cases Modal is visible.
    -   `isBuildingTestCase`: A boolean indicating if the test case assembly mode is active.
    -   `currentBuildingTestCaseId`: The ID of the test case currently being assembled.
    -   `currentBuildingTestCaseName`: The name of the test case currently being assembled.
    -   `testCaseSequenceNumbers`: An object mapping node IDs to their assigned sequence numbers within the current test case.
    -   `isSingleRunModalOpen`: A boolean that determines if the Single Run Modal is visible.
    -   `singleRunRequestData`: Stores the prepared request data for a single run.
    -   `singleRunTestCaseId`: Stores the test case ID associated with the single request run.
    -   `runnerLogOutput`: Stores the log output from the runner.
    -   `isRunComplete`: A boolean indicating if the single run is complete.
    -   `expandedTestCaseItems`: An array storing the IDs of test case tree items that are currently expanded, persisted in local storage.
    -   `selectedTestCasesForRun`: An array storing the IDs of test cases selected for a collection run.
    -   `testCasesForCollectionRun`: An array storing the full test case objects selected for the collection run, passed to the Run Collection Modal.
-   **Actions**:
    -   `toggleSidebar()`: Toggles the value of `isSidebarOpen`.
    -   `openTestCasesModal()`: Opens the Test Cases Modal.
    -   `startBuildingTestCase(id, name)`: Activates the test case assembly mode for a given test case.
    -   `finishBuildingTestCase()`: Deactivates the test case assembly mode.
    -   `addNodeToCurrentTestCase(nodeId)`: Adds a node to the current test case and assigns a sequence number.
    -   `openSingleRunModal()`: Opens the Single Run Modal.
    -   `closeSingleRunModal()`: Closes the Single Run Modal and resets its state.
    -   `prepareAndOpenSingleRunModal(payload)`: Prepares the request data and opens the Single Run Modal.
    -   `executeSingleRun()`: Executes the single request run.
    -   `appendRunnerLog(chunk)`: Appends a chunk of log output to `runnerLogOutput`.
    -   `clearRunnerLog()`: Clears the `runnerLogOutput`.
    -   `addExpandedItem(id)`: Adds an item's ID to the list of expanded items and persists it.
    -   `removeExpandedItem(id)`: Removes an item's ID from the list of expanded items and persists it.
    -   `clearExpandedItems()`: Clears all expanded items from the list and local storage.
    -   `addSelectedTestCaseForRun(id)`: Adds a test case ID to the list of selected test cases for run.
    -   `removeSelectedTestCaseForRun(id)`: Removes a test case ID from the list of selected test cases for run.
    -   `clearSelectedTestCasesForRun()`: Clears all selected test cases for run.
    -   `openRunnerModal(testCases)`: Opens the Run Collection Modal and passes the selected test case objects.
    -   `closeRunnerModal()`: Closes the Run Collection Modal and clears its state.
