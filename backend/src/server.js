const http = require('http');
const app = require('./app');
const env = require('./config/env');
const logger = require('./utils/logger');
const prisma = require('./lib/prisma');
const { initSocket } = require('./lib/socket');

const server = http.createServer(app);
initSocket(server);

server.listen(env.port, () => {
  logger.info(`API listening on port ${env.port}`);
});

const gracefulShutdown = async (signal) => {
  logger.info(`Received ${signal}, shutting down...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
