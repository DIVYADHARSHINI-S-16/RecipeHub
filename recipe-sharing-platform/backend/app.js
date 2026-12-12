import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import mongoose from "mongoose";
import connectDB, { isDbConnected, getLastDbError } from "./config/db.js";
import authRoutes from "./routes/auth.routes.js";
import recipeRoutes from "./routes/recipe.routes.js";
import userRoutes from "./routes/user.routes.js";
import uploadRoutes from "./routes/upload.routes.js";
import reviewRoutes from "./routes/review.routes.js";
import { demoFallbackMiddleware } from "./middleware/demoFallback.middleware.js";
import { notFound, errorHandler } from "./middleware/error.middleware.js";

dotenv.config();

const app = express();

const allowedOrigins = (process.env.CLIENT_ORIGIN || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      if (origin.endsWith(".vercel.app") || origin.startsWith("http://localhost:")) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: false,
  })
);

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

// Ensure DB connection attempt on serverless/cold invocations without crashing the app
app.use(async (req, res, next) => {
  if (!isDbConnected() && process.env.MONGO_URI) {
    try {
      await connectDB();
    } catch {
      // Handled gracefully by /api/health and demoFallbackMiddleware
    }
  }
  next();
});

const getHealthPayload = () => {
  const connected = isDbConnected();
  const demoFallbackEnabled = process.env.ALLOW_DEMO_FALLBACK !== "false";
  return {
    status: "ok",
    service: "recipe-sharing-platform-api",
    database: connected ? "connected" : demoFallbackEnabled ? "demo-fallback" : "disconnected",
    ...(connected ? {} : { dbError: getLastDbError() || "Not connected" }),
    timestamp: new Date().toISOString(),
  };
};

app.get("/", (req, res) => {
  res.status(200).json(getHealthPayload());
});

app.get("/api/health", async (req, res) => {
  let dbPing = null;
  if (req.query.pingDb === "true" && isDbConnected()) {
    try {
      await mongoose.connection.db.admin().ping();
      dbPing = "ok";
    } catch (err) {
      dbPing = `error: ${err.message}`;
    }
  }

  const payload = {
    ...getHealthPayload(),
    ...(dbPing ? { dbPing } : {}),
  };
  const statusCode = payload.database === "disconnected" ? 503 : 200;
  res.status(statusCode).json(payload);
});

// Fallback store when MongoDB is unreachable (if enabled)
app.use("/api", demoFallbackMiddleware);

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/recipes", recipeRoutes);
app.use("/api/users", userRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/reviews", reviewRoutes);

// Error handling (must be last)
app.use(notFound);
app.use(errorHandler);

export default app;
