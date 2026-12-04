import "dotenv/config";
import dns from "node:dns";

import app from "./app.js";
import connectDB from "./config/db.js";
import startLowStockJob from "./job/lowStockJob.js";
import { connectMCP } from "./services/inventoryMCPClient.js";

// Only needed if your Atlas SRV lookup fails (querySrv ECONNREFUSED).
// Remove these two lines if the deploy works without them.
dns.setServers(["8.8.8.8", "8.8.4.4"]);

process.on("uncaughtException", (err) => {
  console.error("[UNCAUGHT EXCEPTION]:", err);
  process.exit(1);
});
process.on("unhandledRejection", (err) => {
  console.error("[UNHANDLED REJECTION]:", err);
  process.exit(1);
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    console.log("[1] Starting application...");
    console.log("[env] MONGO_URI set:", !!process.env.MONGO_URI);

    // 1. Bind the port first so Render sees the service as live
    const server = app.listen(PORT, "0.0.0.0", () => {
      console.log(`[2] Server running on port ${PORT}`);
    });
    server.on("error", (err) => {
      console.error("[SERVER ERROR]:", err);
      process.exit(1);
    });

    // 2. Database is required: fail loudly if it can't connect
    await connectDB();
    console.log("[3] MongoDB connected.");

    // 3. Cron job
    startLowStockJob();
    console.log("[4] Low stock cron initialized.");

    // 4. MCP is optional: don't let it kill the server
    try {
      await connectMCP();
      console.log("[5] MCP client connected.");
    } catch (err) {
      console.error("[MCP FAILED, continuing without it]:", err.message);
    }
  } catch (err) {
    console.error("[STARTUP FAILED]:", err.stack || err);
    process.exit(1);
  }
};

startServer();