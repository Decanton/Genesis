const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.format.printf(({ level, message }) => {
        return `[${level.toUpperCase()}] ${message}`;
    }),
    new winston.transports.Console()
  ],
});

module.exports = logger;
