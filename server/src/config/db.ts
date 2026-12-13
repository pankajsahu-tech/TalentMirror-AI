import mongoose from 'mongoose';
import { env } from './env';

const READY_STATE_LABELS: Record<number, string> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export async function connectDatabase(): Promise<boolean> {
  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 4000,
    });
    console.log(`[DB] Connected to MongoDB (${mongoose.connection.name})`);
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown MongoDB error';
    console.warn(`[DB] MongoDB connection unavailable: ${message}`);
    console.warn('[DB] Server will continue running; start mongod and retry.');
    return false;
  }
}

export function getDatabaseStatus(): {
  state: string;
  readyState: number;
  database: string | null;
} {
  const readyState = mongoose.connection.readyState;
  return {
    state: READY_STATE_LABELS[readyState] ?? 'unknown',
    readyState,
    database: readyState === 1 ? mongoose.connection.name : null,
  };
}
