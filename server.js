
import "dotenv/config";

import dns from "node:dns";
import startLowStockJob from "./job/lowStockJob.js";
import app from "./app.js";
import connectDB from "./config/db.js";
import { connectMCP } from "./services/inventoryMCPClient.js";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        console.error("[1] Starting application...");

        console.error("[2] Connecting MongoDB...");
        await connectDB();
        console.error("[3] MongoDB connected.");

        startLowStockJob();
        console.error("[4] Low Stock Cron initialized.");

        console.error("[5] Connecting MCP Server...");
        await connectMCP();
        console.error("[6] MCP Client connected.");

        const server = app.listen(PORT, "0.0.0.0", () => {
            console.error(`[7] Server running on port ${PORT}`);
        });

        server.on("error", (error) => {
            console.error("[SERVER ERROR]:", error);
        });

    } catch (error) {
        console.error("[STARTUP FAILED]:", error.stack || error);
        process.exit(1);
    }
};

startServer();
