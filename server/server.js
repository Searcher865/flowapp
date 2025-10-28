const express = require('express');
const http = require('http');
const cors = require('cors');
const path = require('path');
const cookieParser = require('cookie-parser');

const config = require('./src/config/config');

// App components
const connectDB = require('./src/config/database');
const createApiRoutes = require('./src/routes');
const WebSocketManager = require('./src/websockets/webSocketManager');
const errorHandler = require('./src/middlewares/errorHandler');
const logger = require('./src/config/logger');

// Models
const ElementModel = require('./src/models/elementModel');
const FlowModel = require('./src/models/flowModel');
const InstanceModel = require('./src/models/instanceModel');
const TestCaseModel = require('./src/models/testCaseModel'); // New Model Import
const EnvironmentModel = require('./src/models/environmentModel');

// Repositories
const ElementRepository = require('./src/repositories/elementRepository');
const FlowRepository = require('./src/repositories/flowRepository');
const InstanceRepository = require('./src/repositories/instanceRepository');

// Services
const ElementService = require('./src/services/elementService');
const FlowService = require('./src/services/flowService');
const InstanceService = require('./src/services/instanceService');
const TestCaseService = require('./src/services/testCaseService'); // New Service Import
const TestCaseTreeService = require('./src/services/testCaseTreeService');
const EnvironmentService = require('./src/services/environmentService');
const TestCaseTreeLevelService = require('./src/services/testCaseTreeLevelService');
const TestCaseTreeProcessorService = require('./src/services/testCaseTreeProcessorService');
const NewmanExportService = require('./src/services/newmanExportService');

// Controllers
const ElementController = require('./src/controllers/elementController');
const FlowController = require('./src/controllers/flowController');
const InstanceController = require('./src/controllers/instanceController');
const TestCaseController = require('./src/controllers/testCaseController'); // New Controller Import
const ExportController = require('./src/controllers/exportController'); // New Controller Import
const TestCaseTreeController = require('./src/controllers/testCaseTreeController');
const EnvironmentController = require('./src/controllers/environmentController');
const TestCaseTreeLevelController = require('./src/controllers/testCaseTreeLevelController');
const RunnerController = require('./src/controllers/runnerController');
const NewmanExportController = require('./src/controllers/newmanExportController');

// --- App Setup ---
const app = express();
const server = http.createServer(app);

// WebSocket Initialization
const webSocketManager = new WebSocketManager(server);

// --- Composition Root ---

// Repositories
const elementRepository = new ElementRepository(ElementModel);
const flowRepository = new FlowRepository(FlowModel);
const instanceRepository = new InstanceRepository(InstanceModel);

// Services
const elementService = new ElementService(elementRepository);
const flowService = new FlowService(flowRepository);
const instanceService = new InstanceService(instanceRepository, elementService);
const testCaseTreeProcessorService = new TestCaseTreeProcessorService(webSocketManager);
const testCaseService = new TestCaseService(testCaseTreeProcessorService);
const testCaseTreeService = new TestCaseTreeService();
const environmentService = require('./src/services/environmentService');
const runnerService = require('./src/services/runnerService');
const testCaseTreeLevelService = new TestCaseTreeLevelService();
const newmanExportService = new NewmanExportService(testCaseTreeService);

// Controllers
const elementController = new ElementController(elementService);
const flowController = new FlowController(flowService, elementService);
const instanceController = new InstanceController(instanceService);
const testCaseController = new TestCaseController(testCaseService);
const testCaseTreeController = new TestCaseTreeController(testCaseTreeService);
const exportController = require('./src/controllers/exportController');
const environmentController = require('./src/controllers/environmentController');
const runnerController = require('./src/controllers/runnerController');
const testCaseTreeLevelController = new TestCaseTreeLevelController(testCaseTreeLevelService);
const newmanExportController = new NewmanExportController(newmanExportService);

// Connect to DB
connectDB();

// Middlewares
app.use(cors({
  origin: config.corsOrigins,
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

// Serve static files for Newman reports
app.use('/runCollection', express.static(path.join(__dirname, 'src', 'runCollection')));

// API Routes
const apiRoutes = createApiRoutes(elementController, flowController, instanceController, testCaseController, exportController, environmentController, runnerController, testCaseTreeController, testCaseTreeLevelController, newmanExportController);
app.use('/api', (req, res, next) => {
  logger.info(`Received request: ${req.method} ${req.originalUrl}`);
  next();
}, apiRoutes);

app.get('/', (req, res) => {
  res.send('API is running...');
});

// Central Error Handler
app.use(errorHandler);

const PORT = config.port;

server.listen(PORT, () => logger.info(`Server started on port ${PORT}`));