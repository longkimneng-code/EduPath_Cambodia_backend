import "dotenv/config";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sequelize from "./config/database.js";
import { createApp } from "./app.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = createApp();
const PORT = process.env.PORT || 5000;

async function ensureAiServiceRunning() {
  const aiServiceUrl = (process.env.AI_SERVICE_URL || "http://127.0.0.1:5001").replace(/\/$/, "");
  try {
    const res = await fetch(`${aiServiceUrl}/health`, { signal: AbortSignal.timeout(1500) });
    if (res.ok) {
      console.log(`AI Microservice already reachable at ${aiServiceUrl}`);
      return null;
    }
  } catch {
    // Not running yet — start the local Ai_Service microservice automatically
  }

  const aiDir = path.resolve(__dirname, "../Ai_Service");
  const child = spawn(process.execPath, ["src/server.js"], {
    cwd: aiDir,
    stdio: "inherit",
    env: { ...process.env, PORT: new URL(aiServiceUrl).port || "5001" },
  });

  child.on("error", (err) => {
    console.error("Failed to start AI Microservice:", err.message);
  });

  const cleanup = () => {
    if (!child.killed) {
      child.kill();
    }
  };
  process.once("SIGINT", cleanup);
  process.once("SIGTERM", cleanup);
  process.once("exit", cleanup);

  return child;
}

async function startServer() {
  try {
    let connected = false;

    for (let i = 1; i <= 10; i++) {
      try {
        await sequelize.authenticate();
        connected = true;
        console.log("Database connected");
        break;
      } catch (error) {
        console.log(`Database connection attempt ${i}/10 failed`);

        if (i === 10) {
          throw error;
        }

        await new Promise((resolve) => setTimeout(resolve, 5000));
      }
    }

    if (!connected) {
      throw new Error("Database connection failed");
    }

    await sequelize.sync();
    console.log("Models synchronized");

    await ensureAiServiceRunning();

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}

startServer();
