// Функция-обертка для отлова ошибок в асинхронных middleware
const catchAsync = (fn) => {
  return (req, res, next) => {
    fn(req, res, next).catch(next); // Передаем ошибку в центральный обработчик
  };
};

module.exports = catchAsync;
