// Импортируем необходимые модели и репозитории.
const TestCase = require('../models/testCaseModel'); // Модель для тест-кейсов.
const ElementRepository = require('../repositories/elementRepository'); // Репозиторий для работы с элементами.
const InstanceRepository = require('../repositories/instanceRepository'); // Репозиторий для работы с экземплярами.
const Element = require('../models/elementModel'); // Модель для элементов.
const Instance = require('../models/instanceModel'); // Модель для экземпляров.
const TestCaseTreeLevel = require('../models/testCaseTreeLevelModel'); // Import TestCaseTreeLevel model

// Определяем класс TestCaseTreeService, который инкапсулирует логику построения дерева тест-кейсов.
class TestCaseTreeService {
  // Конструктор класса.
  constructor() {
    // Инициализируем репозиторий для элементов, передавая ему модель Element.
    this.elementRepository = new ElementRepository(Element);
    // Инициализируем репозиторий для экземпляров, передавая ему модель Instance.
    this.instanceRepository = new InstanceRepository(Instance);
  }

  // Приватный метод для рекурсивного обогащения узлов дерева данными.
  #enrichTree(nodes, elementMap, instanceMap) {
    if (!nodes || nodes.length === 0) {
      return [];
    }
    return nodes.map(node => {
      if (node.isTestCase) {
        return {
          testcaseID: node.testCase._id,
          type: 'testcase',
          name: node.testCase.name,
          children: this.#enrichTree(node.children, elementMap, instanceMap)
        };
      }

      const element = elementMap.get(node.nodeId);
      if (!element) return null;

      const instance = element.instanceId ? instanceMap.get(element.instanceId.toString()) : null;

      const enrichedNode = {
        _id: instance ? instance._id : null,
        type: instance ? instance.type : element.type,
        name: instance ? instance.name : 'Unnamed',
        nodeID: node.nodeId,
        children: this.#enrichTree(node.children, elementMap, instanceMap),
      };
      return enrichedNode;
    }).filter(Boolean);
  }

  // Приватный метод для рекурсивного построения вложенных структур элементов.
  #buildNested(elements, childrenMap) {
      const sorted = (elements.folderElements || []).sort((a, b) => a.sequenceNumber - b.sequenceNumber);
      for (const element of sorted) {
          const nodeId = element.nodeId;
          if (!nodeId) continue;

          if (!childrenMap[nodeId]) {
              childrenMap[nodeId] = { children: {} };
          }
          if (element.elements) {
              this.#buildNested(element.elements, childrenMap[nodeId].children);
          }
      }
  }

  // Приватный метод для преобразования промежуточного дерева (объекта) в конечную структуру (массив).
  #convertTreeObjectToArray(treeNode) {
    return Object.keys(treeNode).map(nodeId => {
      const nodeData = treeNode[nodeId];
      if (nodeData.isTestCase) {
        return {
          isTestCase: true,
          testCase: nodeData.testCase,
          children: this.#convertTreeObjectToArray(nodeData.children || {})
        };
      }
      const node = {
        nodeId: nodeId,
        children: this.#convertTreeObjectToArray(nodeData.children || {})
      };
      return node;
    });
  }

  // Асинхронный публичный метод для получения полного дерева тест-кейсов.
  async getTestCaseTree() {
    const testCases = await TestCase.find().lean();
    const root = {};

    const nodeIds = new Set();
    const collectNodeIds = (elements) => {
        if (!elements || !elements.folderElements) return;
        for (const el of elements.folderElements) {
            if (el.nodeId) nodeIds.add(el.nodeId);
            if (el.elements) {
                collectNodeIds(el.elements);
            }
        }
    };

    for (const tc of testCases) {
      collectNodeIds(tc.elements);
    }

    const elements = await this.elementRepository.find({ _id: { $in: Array.from(nodeIds) } });
    const elementMap = new Map(elements.map(el => [el._id.toString(), el]));

    const instanceIds = elements.map(el => el.instanceId).filter(id => id);
    const instances = await this.instanceRepository.find({ _id: { $in: instanceIds } });
    const instanceMap = new Map(instances.map(inst => [inst._id.toString(), inst]));

    for (const tc of testCases) {
        const testCaseNodeId = `testcase_${tc._id}`;

        // Если нет элементов папки, это корневой тестовый случай.
        if (!tc.elements || !tc.elements.folderElements || tc.elements.folderElements.length === 0) {
            if (!root[testCaseNodeId]) {
                root[testCaseNodeId] = {
                    isTestCase: true,
                    testCase: tc,
                    children: {}
                };
            }
            continue; // Переходим к следующему тестовому случаю
        }

        // Если есть элементы папки, обрабатываем их как и раньше.
        let currentLevelChildrenMap = root;
        const sortedFolderElements = tc.elements.folderElements.sort((a, b) => a.sequenceNumber - b.sequenceNumber);

        // Этап 1: Построение иерархии папок для текущего тест-кейса.
        for (const element of sortedFolderElements) {
            const nodeId = element.nodeId;
            if (!nodeId) continue;
            const elementData = elementMap.get(nodeId);
            if (!elementData || elementData.type !== 'folder') continue;

            if (!currentLevelChildrenMap[nodeId]) {
                currentLevelChildrenMap[nodeId] = { children: {} };
            }
            const currentNode = currentLevelChildrenMap[nodeId];
            currentLevelChildrenMap = currentNode.children;
        }
        const lastFolderChildrenMap = currentLevelChildrenMap;

        // Этап 2: Создание синтетического узла для самого тест-кейса.
        if (!lastFolderChildrenMap[testCaseNodeId]) {
            lastFolderChildrenMap[testCaseNodeId] = {
                isTestCase: true,
                testCase: tc,
                children: {}
            };
        }
    }

    const nodeIdTree = this.#convertTreeObjectToArray(root);
    const enrichedTree = this.#enrichTree(nodeIdTree, elementMap, instanceMap);

    return enrichedTree;
  }

  async buildTreeForSingleTestCase(testCaseId) {
    const tc = await TestCase.findById(testCaseId).lean();
    if (!tc) {
      return null;
    }

    const root = {};
    const nodeIds = new Set();
    const collectNodeIds = (elements) => {
        if (!elements || !elements.folderElements) return;
        for (const el of elements.folderElements) {
            if (el.nodeId) nodeIds.add(el.nodeId);
            if (el.elements) {
                collectNodeIds(el.elements);
            }
        }
    };
    collectNodeIds(tc.elements);

    const elements = await this.elementRepository.find({ _id: { $in: Array.from(nodeIds) } });
    const elementMap = new Map(elements.map(el => [el._id.toString(), el]));

    const instanceIds = elements.map(el => el.instanceId).filter(id => id);
    const instances = await this.instanceRepository.find({ _id: { $in: instanceIds } });
    const instanceMap = new Map(instances.map(inst => [inst._id.toString(), inst]));

    const testCaseNodeId = `testcase_${tc._id}`;

    if (!tc.elements || !tc.elements.folderElements || tc.elements.folderElements.length === 0) {
        if (!root[testCaseNodeId]) {
            root[testCaseNodeId] = {
                isTestCase: true,
                testCase: tc,
                children: {}
            };
        }
    } else {
        let currentLevelChildrenMap = root;
        const sortedFolderElements = tc.elements.folderElements.sort((a, b) => a.sequenceNumber - b.sequenceNumber);

        for (const element of sortedFolderElements) {
            const nodeId = element.nodeId;
            if (!nodeId) continue;
            const elementData = elementMap.get(nodeId);
            if (!elementData || elementData.type !== 'folder') continue;

            if (!currentLevelChildrenMap[nodeId]) {
                currentLevelChildrenMap[nodeId] = { children: {} };
            }
            const currentNode = currentLevelChildrenMap[nodeId];
            currentLevelChildrenMap = currentNode.children;
        }
        const lastFolderChildrenMap = currentLevelChildrenMap;

        if (!lastFolderChildrenMap[testCaseNodeId]) {
            lastFolderChildrenMap[testCaseNodeId] = {
                isTestCase: true,
                testCase: tc,
                children: {}
            };
        }
    }

    const nodeIdTree = this.#convertTreeObjectToArray(root);
    const enrichedTree = this.#enrichTree(nodeIdTree, elementMap, instanceMap);

    // Now, enrich with fullPath from TestCaseTreeLevel
    const enrichWithFullPath = async (nodes) => {
      for (const node of nodes) {
        // For test cases, the _id is the testcaseID
        const queryId = node.testcaseID || node._id;
        if (queryId) {
          const treeLevelDoc = await TestCaseTreeLevel.findOne({ nodeId: queryId.toString() }).lean();
          if (treeLevelDoc) {
            node.fullPath = treeLevelDoc.fullPath;
            node.parentPathHash = treeLevelDoc.parentPathHash;
          }
        }
        if (node.children && node.children.length > 0) {
          await enrichWithFullPath(node.children);
        }
      }
    };

    await enrichWithFullPath(enrichedTree);

    return enrichedTree;
  }
}

module.exports = TestCaseTreeService;