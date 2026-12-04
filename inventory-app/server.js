
import dns from "node:dns";
import dotenv from "dotenv";
import startLowStockJob from "./job/lowStockJob.js";
import app from "./app.js";
import connectDB from "./config/db.js";

import { connectMCP } from "./services/inventoryMCPClient.js";

dotenv.config();

dns.setServers(["8.8.8.8", "8.8.4.4"]);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
          
        await connectDB();
startLowStockJob();  
        await connectMCP();

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Server Startup Error:", error.message);
        process.exit(1);
    }
};

startServer();
