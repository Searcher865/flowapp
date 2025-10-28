const winston = require('winston');
const { combine, timestamp, printf } = winston.format;
const dayjs = require('dayjs');

const logFormat = combine(
  timestamp(),
  printf(info => {
    const logObject = {
      time: dayjs(info.timestamp).format('YYYY-MM-DDTHH:mm:ss.SSSZ'),
      level: info.level.toUpperCase(),
      payload: info.message,
    };
    return JSON.stringify(logObject);
  })
);

const transports = {
  console: new winston.transports.Console({
    format: logFormat,
  }),
  file: new winston.transports.File({
    filename: 'logs/app.log',
    format: logFormat,
  }),
};

let logger;

if (process.env.NODE_ENV === 'development') {
  logger = winston.createLogger({
    level: 'info',
    transports: [
      transports.console,
      transports.file,
    ],
  });
} else { // production
  logger = winston.createLogger({
    level: 'info',
    transports: [
      transports.console,
    ],
  });
}

module.exports = logger;