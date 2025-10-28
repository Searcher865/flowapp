const TestCaseTreeLevel = require('../models/testCaseTreeLevelModel');
const TestCase = require('../models/testCaseModel');
const Element = require('../models/elementModel');
const Instance = require('../models/instanceModel');
const crypto = require('crypto');

class TestCaseTreeLevelService {
  /**
   * Хелпер для генерации хеша пути.
   * @param {string} path - Полный путь.
   * @returns {string}
   */
  #generatePathHash(path) {
    return crypto.createHash('md5').update(path).digest('hex');
  }

  /**
   * Находит все узлы верхнего уровня (у которых нет родительского хеша пути).
   * @returns {Promise<Array>}
   */
  async getRootNodes() {
    const rootNodes = await TestCaseTreeLevel.find({ parentPathHash: null }).sort({ order: 'asc' }).lean();
    return rootNodes;
  }

  /**
   * Приватный метод для получения запросов, связанных с узлом тест-кейса.
   * @param {string} testcaseId - ID тест-кейса.
   * @param {string} parentPath - Полный путь родительского узла (тест-кейса).
   * @param {string} parentPathHash - Хеш пути родительского узла (тест-кейса).
   * @returns {Promise<Array>}
   */
  async #getRequestsForTestCaseNode(testcaseId, parentPath, parentPathHash) {
    const testCaseDoc = await TestCase.findById(testcaseId).lean();
    if (!testCaseDoc || !testCaseDoc.elements || !testCaseDoc.elements.testcaseElements) {
      return [];
    }

    const requestElements = testCaseDoc.elements.testcaseElements;
    if (requestElements.length === 0) {
      return [];
    }

    // Собираем все nodeId из testcaseElements
    const nodeIds = requestElements.map(el => el.nodeId);

    // Получаем все соответствующие документы Element
    const elementsDocs = await Element.find({ _id: { $in: nodeIds } }).lean();
    const elementMap = new Map(elementsDocs.map(el => [el._id.toString(), el]));

    // Собираем все instanceId из elementsDocs
    const instanceIds = elementsDocs.map(el => el.instanceId).filter(Boolean);

    // Получаем все соответствующие документы Instance
    const instanceDocs = await Instance.find({ _id: { $in: instanceIds } }).lean();
    const instanceMap = new Map(instanceDocs.map(inst => [inst._id.toString(), inst]));

    // Формируем дочерние узлы для возврата
    const children = requestElements.map((reqEl, index) => {
      const elementDoc = elementMap.get(reqEl.nodeId.toString());
      if (!elementDoc) return null;

      const instanceDoc = instanceMap.get(elementDoc.instanceId.toString());
      if (!instanceDoc) return null;

      // Создаем уникальный pathId для этого запроса
      const currentPath = `${parentPath}/${elementDoc._id.toString()}`;
      const currentPathHash = this.#generatePathHash(currentPath);

      return {
        _id: currentPathHash, // Хеш пути этого запроса
        nodeId: elementDoc._id.toString(), // ID концептуального узла (Element._id)
        nodeData: {
          name: instanceDoc.name, // Имя из Instance
          type: instanceDoc.type, // Тип из Instance
          // Дополнительные данные, если нужны
        },
        parentPathHash: parentPathHash, // Хеш пути родительского тест-кейса
        fullPath: currentPath, // Полный путь для отладки
        order: index, // Порядок в массиве testcaseElements
      };
    }).filter(Boolean);

    return children;
  }

  /**
   * Находит все дочерние узлы для заданного хеша родительского пути.
   * @param {string} parentPathHash - Хеш родительского пути.
   * @returns {Promise<Array>}
   */
  async getChildrenByParentHash(parentPathHash) {
    // Сначала получаем сам родительский узел.
    const parentNode = await TestCaseTreeLevel.findOne({ _id: parentPathHash }).lean();

    if (!parentNode) {
      return []; // Родительский узел не найден.
    }

    // Если родительский узел имеет тип 'testcase', используем специальную логику.
    if (parentNode.nodeData.type === 'testcase') {
      const testcaseId = parentNode.nodeData.testcaseID; // Получаем ID тест-кейса из nodeData
      const parentPath = parentNode.fullPath; // Получаем полный путь родителя
      return this.#getRequestsForTestCaseNode(testcaseId, parentPath, parentPathHash);
    }

    // Иначе (если это 'folder'), ищем дочерние узлы в коллекции TestCaseTreeLevel.
    const children = await TestCaseTreeLevel.find({ parentPathHash: parentPathHash }).sort({ order: 'asc' }).lean();
    return children;
  }
}

module.exports = TestCaseTreeLevelService;
