require('dotenv').config();
const { connectDB, disconnectDB } = require('./config/db');
const { seedDatabase } = require('./config/seedData');
const { isProduction } = require('./config/env');

const runSeed = async () => {
  try {
    if (isProduction() && process.env.CONFIRM_PRODUCTION_SEED !== 'true') {
      console.error(
        'Refusing to wipe and seed a production database without CONFIRM_PRODUCTION_SEED=true.'
      );
      process.exit(1);
    }
    await connectDB();
    const result = await seedDatabase({ reset: true });
    console.log(result.message);
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
};

runSeed();
