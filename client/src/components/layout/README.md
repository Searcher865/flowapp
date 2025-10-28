
This directory contains the main layout components of the application.

### `TheHeader.vue`

The main application header. It contains the application logo and a toggle button (`☰`) that controls the visibility of the `Sidebar.vue` component by interacting with the `uiStore`. The previous "Entities" dropdown menu has been removed from the header.

### `Sidebar.vue`

This component renders a vertical sidebar on the left side of the application. It displays a list of available node types (entities) that the user can drag onto the main canvas. The list is dynamically generated from the centralized `config/entities.js` file. Its visibility is controlled by the `uiStore`.
