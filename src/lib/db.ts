// lib/db.ts
import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI!;

if (!MONGODB_URI) {
  throw new Error('Please define MONGODB_URI in .env.local');
}

// Use global object to persist connection in hot reload / multiple imports
interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  namespace NodeJS {
    interface Global {
      mongoose?: MongooseCache;
    }
  }
}

let cached = (global as any).mongoose as MongooseCache;

if (!cached) {
  cached = (global as NodeJS.Global).mongoose = { conn: null, promise: null };
}

async function connectDB() {
  // If already connected, reuse it
  if (cached.conn) {
    console.log("🟢 [MongoDB] Using existing connection");
    return cached.conn;
  }

  // If connection promise already exists, we are still connecting → reuse that
  if (cached.promise) {
    console.log("🟡 [MongoDB] Awaiting existing connection promise");
  } else {
    console.log("🔵 [MongoDB] Creating new connection...");

    const opts = {
      bufferCommands: false,
    };

    cached.promise = mongoose
      .connect(MONGODB_URI, opts)
      .then((mongoose) => {
        console.log("🟢 [MongoDB] New connection established");
        return mongoose;
      })
      .catch((err) => {
        console.error("🔴 [MongoDB] Connection error:", err);
        throw err;
      });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    console.error("🔴 [MongoDB] Failed to resolve connection promise:", e);
    cached.promise = null; // Reset so future attempts can retry
    throw e;
  }

  return cached.conn;
}

export default connectDB;
