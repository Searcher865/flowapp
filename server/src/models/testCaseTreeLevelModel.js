const mongoose = require('mongoose');

// Схема для хранения каждого экземпляра узла в дереве с использованием хеширования путей.
const TestCaseTreeLevelSchema = new mongoose.Schema({
  // Уникальный ID - MD5-хеш от полного пути к узлу.
  _id: {
    type: String,
    required: true,
  },
  // ID "концептуального" узла (папки или тест-кейса).
  nodeId: {
    type: mongoose.Schema.Types.Mixed,
    required: true,
  },
  // Содержит все обогащенные данные узла (имя, тип и т.д.).
  nodeData: {
    type: Object,
    required: true
  },
  // Хеш пути родительского узла. null для корневых узлов.
  parentPathHash: {
    type: String,
    default: null
  },
  // Полный путь к узлу для отладки и удобочитаемости.
  fullPath: {
    type: String,
    required: true,
  },
  // Порядковый номер элемента среди его "братьев".
  order: {
    type: Number,
    required: true
  }
}, {
  _id: false, // Отключаем стандартный _id.
  collection: 'testcasetreelevels'
});

// Индекс для быстрого поиска дочерних элементов по хешу родительского пути.
TestCaseTreeLevelSchema.index({ parentPathHash: 1 });

module.exports = mongoose.model('TestCaseTreeLevel', TestCaseTreeLevelSchema);