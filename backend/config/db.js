const mongoose = require('mongoose');
const { isProduction } = require('./env');

let memoryServer = null;

/**
 * Connect to MongoDB (local or MongoDB Atlas via MONGO_URI).
 * In production, MONGO_URI is strictly required and in-memory fallback is disabled.
 * In non-production, ALLOW_IN_MEMORY_FALLBACK=true allows local evaluation without mongod.
 */
const connectDB = async () => {
  const prod = isProduction();
  const mongoUri = prod
    ? process.env.MONGO_URI
    : process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/teamup';

  if (!mongoUri) {
    throw new Error('MONGO_URI is required to connect to MongoDB.');
  }

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: prod ? 10000 : 3000,
    });
    console.log(`MongoDB Connected: ${conn.connection.host} (${conn.connection.name})`);
    return { mode: 'external', uri: mongoUri };
  } catch (err) {
    if (!prod && process.env.ALLOW_IN_MEMORY_FALLBACK === 'true') {
      console.warn(
        `Could not connect to local MongoDB (${err.message}). Starting non-production in-memory MongoDB fallback...`
      );
      const { MongoMemoryServer } = require('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      const memUri = memoryServer.getUri('teamup');
      const conn = await mongoose.connect(memUri);
      console.log(`In-Memory MongoDB Connected: ${conn.connection.host}`);
      return { mode: 'memory', uri: memUri };
    }
    console.error(`MongoDB connection failed: ${err.message}`);
    throw err;
  }
};

const disconnectDB = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
};

module.exports = { connectDB, disconnectDB };
