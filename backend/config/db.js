const mongoose = require('mongoose');

/**
 * Connects to MongoDB Atlas (or local MongoDB) using MONGO_URI from .env.
 * Returns true if connected, or false if the URI is missing/placeholder or connection fails.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri || mongoUri.includes('<username>') || mongoUri.includes('<cluster-url>')) {
    console.warn(
      'MongoDB Warning: MONGO_URI is not configured with real credentials yet. Update backend/.env to connect to MongoDB Atlas.'
    );
    return false;
  }

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`MongoDB Connected: ${conn.connection.host} (DB: ${conn.connection.name})`);
    return true;
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    // In development we log clearly instead of crashing so health checks can report DB status.
    if (process.env.NODE_ENV === 'production') {
      process.exit(1);
    }
    return false;
  }
};

module.exports = connectDB;
