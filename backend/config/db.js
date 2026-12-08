const mongoose = require('mongoose');

/**
 * Connects the Express application to MongoDB Atlas using Mongoose.
 * Reads MONGODB_URI from backend/.env without ever logging credentials.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri || mongoUri.trim() === '' || mongoUri.includes('your_mongodb_atlas_connection_string')) {
    throw new Error(
      'MONGODB_URI is missing or still set to the placeholder value in backend/.env.'
    );
  }

  const conn = await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`MongoDB Atlas connected: ${conn.connection.host}`);
  return conn;
};

module.exports = connectDB;
