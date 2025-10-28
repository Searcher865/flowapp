/**
 * Этот файл описывает правила соединения между узлами.
 * Например, узел "Условие" может иметь два исходящих соединения ("Да" и "Нет"),
 * а узел "Отправка Email" - только одно входящее.
 */

export const NodeRules = {
  input: {
    maxOutConnections: 1,
    allowedIn: [], // Нельзя войти в начальный узел
  },
  default: {
    maxOutConnections: 1,
    allowedIn: ['input', 'default', 'custom'],
  },
  custom: {
    maxOutConnections: 2,
    allowedIn: ['input', 'default'],
  },
  output: {
    maxOutConnections: 0, // Нельзя выйти из конечного узла
    allowedIn: ['default', 'custom'],
  },
};

/**
 * Функция для проверки, можно ли соединить два узла
 * @param {string} sourceNodeType - Тип исходного узла
 * @param {string} targetNodeType - Тип целевого узла
 * @returns {boolean}
 */
export function canConnect(sourceNodeType, targetNodeType) {
  const sourceRule = NodeRules[sourceNodeType];
  const targetRule = NodeRules[targetNodeType];

  if (!sourceRule || !targetRule) {
    return false; // Правило не найдено
  }

  return targetRule.allowedIn.includes(sourceNodeType);
}
