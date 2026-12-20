import { createApp } from './app.js';
import { env } from './config/env.js';
import { checkDbConnection, closePool } from './config/db.js';

async function main() {
  let dbInfo;
  try {
    dbInfo = await checkDbConnection();
  } catch (error) {
    console.error('Cannot connect to SQL Server. Check the DB_* values in backend/.env');
    console.error('Reason:', error.message);
    process.exit(1);
  }

  const app = createApp();
  const server = app.listen(env.port, env.host, () => {
    console.log(`Employee Attendance API is running at http://${env.host}:${env.port}`);
    console.log(`Database: ${dbInfo.databaseName} on ${env.dbServer}${env.dbPort ? `:${env.dbPort}` : ''}`);
    console.log(`Health check: http://${env.host}:${env.port}/api/health`);
  });

  const shutdown = async (signal) => {
    console.log(`\n${signal} received. Shutting down...`);
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  process.on('unhandledRejection', (reason) => {
    console.error('Unhandled rejection:', reason);
  });
  process.on('uncaughtException', (error) => {
    console.error('Uncaught exception:', error);
  });
}

main();
