import "dotenv/config";
import app from "./app.js";
import connectDB from "./config/db.js";
import env from "./config/environment.js";
import redis from "./config/redis.js";
import {startBackgroundJobs,stopBackgroundJobs} from "./jobs/index.js";
import "dotenv/config";
const startServer = async (): Promise<void> =>{
  try {await connectDB(); 
    const server = app.listen(env.port, () => {
      console.log(`Server running on port ${env.port}`);
      console.log("Environment configuration loaded successfully");
    });

    // Redis is only a cache and a lock for background jobs, so the API must
    // not wait for it. Jobs start once Redis is ready.
    if (redis.status === "ready") {
      startBackgroundJobs();
    } else {
      redis.once("ready", () => startBackgroundJobs());
    }

    const shutdown = (signal: string) => {
      console.log(`${signal} received. Closing server...`);

      server.close(async () => {
        await stopBackgroundJobs();
        await Promise.all([
          import("mongoose").then(({ default: mongoose }) =>
            mongoose.disconnect()
          ),
          redis.quit().catch(() => redis.disconnect())
        ]);

        console.log("Server, database and Redis connections closed");
        process.exit(0);
      });
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();