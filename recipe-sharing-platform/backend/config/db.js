import mongoose from "mongoose";

const cached =
  globalThis.__mongooseCache ||
  (globalThis.__mongooseCache = { conn: null, promise: null, lastError: null, lastFailedAt: 0 });

const RETRY_COOLDOWN_MS = 60_000;

export const sanitizeMongoUri = (rawUri) => {
  if (!rawUri || typeof rawUri !== "string") return "";
  return rawUri.trim().replace(/^MONGO_URI=/i, "").trim();
};

export const isDbConnected = () => mongoose.connection.readyState === 1;

export const getLastDbError = () => cached.lastError;

const connectDB = async ({ force = false } = {}) => {
  if (isDbConnected()) {
    return mongoose.connection;
  }

  const uri = sanitizeMongoUri(process.env.MONGO_URI);
  if (!uri) {
    const err = new Error("MONGO_URI is not configured");
    cached.lastError = err.message;
    throw err;
  }

  if (!force && cached.lastFailedAt && Date.now() - cached.lastFailedAt < RETRY_COOLDOWN_MS) {
    throw new Error(cached.lastError || "MongoDB recently failed to connect");
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 2500,
      })
      .then((conn) => {
        cached.conn = conn.connection;
        cached.lastError = null;
        cached.lastFailedAt = 0;
        console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
        return conn.connection;
      })
      .catch((error) => {
        cached.promise = null;
        cached.lastError = error.message;
        cached.lastFailedAt = Date.now();
        console.error(`❌ MongoDB Connection Error: ${error.message}`);
        throw error;
      });
  }

  return cached.promise;
};

export default connectDB;
