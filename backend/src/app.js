const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const env = require('./config/env');
const logger = require('./utils/logger');
const { apiLimiter } = require('./middleware/rateLimiters');
const errorHandler = require('./middleware/errorHandler');
const routes = require('./routes');

const app = express();

app.use((req, _res, next) => {
  req.requestTime = Date.now();
  next();
});

app.use(cors({ origin: env.corsOrigin.split(','), credentials: true }));
app.use(helmet());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

app.use(apiLimiter);
app.use('/api', routes);

app.use(errorHandler);

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled rejection', { reason });
});

module.exports = app;
