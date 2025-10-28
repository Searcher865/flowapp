const crypto = require('crypto');
const TestCaseTreeService = require('./testCaseTreeService');
const logger = require('../config/logger');
const TestCaseTreeLevel = require('../models/testCaseTreeLevelModel');

class TestCaseTreeProcessorService {
    constructor(webSocketManager) {
        this.testCaseTreeService = new TestCaseTreeService();
        this.webSocketManager = webSocketManager;
    }

    async processAndStoreTree(options = { notify: true }) {
        // 1. Получаем полное дерево.
        const tree = await this.testCaseTreeService.getTestCaseTree();

        // 2. Очищаем коллекцию.
        await TestCaseTreeLevel.deleteMany({});

        if (!tree || tree.length === 0) {
            logger.info("Tree is empty. Nothing to process.");
            if (options.notify && this.webSocketManager) {
                this.webSocketManager.broadcastToAll({ type: 'treeProcessingComplete' });
            }
            return;
        }

        const documentsToSave = [];

        // 3. Рекурсивная функция для обхода дерева и создания документов.
        const processNode = async (node, parentPath, parentPathHash, order) => {
            const conceptualNodeId = node.testcaseID || node._id;
            if (!conceptualNodeId) {
                logger.warn("Node without a valid conceptual ID found, skipping:", node);
                return;
            }

            // Создаем текстовый путь и его хеш, который будет уникальным ID.
            const currentPath = parentPath ? `${parentPath}/${conceptualNodeId}` : conceptualNodeId.toString();
            const currentPathHash = crypto.createHash('md5').update(currentPath).digest('hex');

            const { children, ...nodeData } = node;

            // Создаем документ для текущего экземпляра узла.
            documentsToSave.push({
                _id: currentPathHash,
                nodeId: conceptualNodeId,
                nodeData: nodeData,
                parentPathHash: parentPathHash,
                fullPath: currentPath,
                order: order
            });

            // Рекурсивно обрабатываем дочерние элементы.
            if (children && children.length > 0) {
                for (let i = 0; i < children.length; i++) {
                    await processNode(children[i], currentPath, currentPathHash, i);
                }
            }
        };

        // 4. Запускаем обработку для всех узлов корневого уровня.
        for (let i = 0; i < tree.length; i++) {
            await processNode(tree[i], null, null, i);
        }

        // 5. Сохраняем все созданные документы одной операцией.
        if (documentsToSave.length > 0) {
            await TestCaseTreeLevel.insertMany(documentsToSave, { ordered: false });
        }

        logger.info(`Tree has been processed. ${documentsToSave.length} node instances stored.`);

        if (options.notify && this.webSocketManager) {
            this.webSocketManager.broadcastToAll({ type: 'treeProcessingComplete' });
        }
    }
}

module.exports = TestCaseTreeProcessorService;
