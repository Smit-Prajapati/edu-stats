import http from 'node:http';
import { createApp } from './app';
import { env } from './config/env';
import { connectDatabase, disconnectDatabase } from './database/connect';
import { initSockets } from './sockets';

async function main() {
  await connectDatabase();
  const server = http.createServer(createApp());
  initSockets(server);
  server.listen(env.PORT, () => console.log(`API listening on port ${env.PORT} (${env.NODE_ENV})`));

  const shutdown = () => {
    server.close(() => void disconnectDatabase().finally(() => process.exit(0)));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
