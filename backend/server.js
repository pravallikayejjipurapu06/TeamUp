require('dotenv').config();
const app = require('./app');
const { validateEnv, isProduction } = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { seedDatabase } = require('./config/seedData');

const PORT = process.env.PORT || 5000;
let server = null;

const shutdown = async (signal) => {
  console.log(`\nReceived ${signal}. Closing TeamUp server gracefully...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB();
  process.exit(0);
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (err) => {
  console.error('Unhandled Promise Rejection:', err.message);
});

const startServer = async () => {
  try {
    validateEnv();
    const dbInfo = await connectDB();

    // Never auto-seed demo accounts in production
    if (!isProduction() && (dbInfo.mode === 'memory' || process.env.AUTO_SEED === 'true')) {
      const seedRes = await seedDatabase({ reset: false });
      if (seedRes.seeded) {
        console.log(`Initial sample data loaded (${dbInfo.mode} MongoDB)`);
      }
    }

    server = app.listen(PORT, () => {
      console.log(
        `TeamUp backend server running on port ${PORT} (${process.env.NODE_ENV || 'development'})`
      );
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
};

startServer();
