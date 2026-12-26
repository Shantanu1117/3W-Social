import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env, validateRequiredEnv } from './config/env.js';

const startServer = async () => {
  validateRequiredEnv();
  await connectDatabase();

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`3W Social API listening on port ${env.port}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
};

startServer().catch((error) => {
  console.error(`Failed to start server: ${error.message}`);
  process.exit(1);
});
