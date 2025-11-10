import mongoose from 'mongoose';
import { Logger } from '../../shared/logging/logger';

export class MongoDBConfig {
  private static instance: MongoDBConfig;
  private constructor() {}

  static getInstance(): MongoDBConfig {
    if (!MongoDBConfig.instance) {
      MongoDBConfig.instance = new MongoDBConfig();
    }
    return MongoDBConfig.instance;
  }

  async connect(): Promise<void> {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017';
    const dbName = process.env.MONGODB_DB_NAME || 'payment-service';

    try {
      const connection = await mongoose.connect(`${mongoUri}/${dbName}`, {
        serverSelectionTimeoutMS: 5000,
      });
      Logger.info('MongoDB connected', undefined, {
        host: connection.connection.host,
        db: connection.connection.name,
      });
    } catch (error) {
      Logger.error('MongoDB connection failed', undefined, { error: String(error) });
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    try {
      await mongoose.disconnect();
      Logger.info('MongoDB disconnected');
    } catch (error) {
      Logger.error('MongoDB disconnection failed', undefined, { error: String(error) });
    }
  }
}

