const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const createApp = require('./app');

async function startServer() {
  await connectDB(env.mongoUri);
  console.log('MongoDB connected successfully.');

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`OpsReady API listening on port ${env.port} (${env.nodeEnv})`);
  });

  async function shutdown(signal) {
    console.log(`${signal} received. Closing HTTP server...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  }

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('Failed to start OpsReady API:', err.message);
  process.exit(1);
});
