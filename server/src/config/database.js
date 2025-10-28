const mongoose = require('mongoose');
const logger = require('./logger');
const config = require('./config');

// Убирает предупреждение из консоли
mongoose.set('strictQuery', true);

const connectDB = async () => {
  try {
    // Обновленное имя базы данных
    const conn = await mongoose.connect(config.databaseUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    logger.info(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    logger.error(`MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
