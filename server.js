
console.error("DEBUG 1: Server file started");
await import("dotenv/config");
console.error("DEBUG 2: Environment loaded");

const dns = await import("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);
console.error("DEBUG 3: DNS loaded");

// import dns from "node:dns";
const { default: startLowStockJob } = await import("./job/lowStockJob.js");
console.error("DEBUG 4: Cron imported");

const { default: app } = await import("./app.js");
console.error("DEBUG 5: App imported");

const { default: connectDB } = await import("./config/db.js");
console.error("DEBUG 6: Database imported");

import { connectMCP } from "./services/inventoryMCPClient.js";
console.error("DEBUG 7: MCP imported");

// dns.setServers(["8.8.8.8", "8.8.4.4"]);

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
