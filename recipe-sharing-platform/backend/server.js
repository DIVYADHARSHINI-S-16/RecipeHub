import dotenv from "dotenv";
import app from "./app.js";
import connectDB from "./config/db.js";

dotenv.config();

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB({ force: true });
  } catch (error) {
    if (process.env.ALLOW_DEMO_FALLBACK === "false") {
      console.error("🚫 Exiting because MongoDB is unavailable and ALLOW_DEMO_FALLBACK=false.");
      process.exit(1);
    }
    console.warn("⚠️ Starting server in demo-fallback mode because MongoDB is unreachable.");
  }

  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
};

startServer();
