import path from "path";
import { fileURLToPath } from "url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverPath = path.join(__dirname, "..", "inventoryMCPServer.js");

let mcpClient = null;

export const connectMCP = async () => {
    try {
        mcpClient = new Client({
            name: "inventory-mcp-client",
            version: "1.0.0",
        });

        const transport = new StdioClientTransport({
            command: process.execPath,
            args: [serverPath],
            // env: { ...process.env },
        });

        await mcpClient.connect(transport);

        console.log("MCP Client Connected Successfully");
    } catch (error) {
        console.error("MCP Connection Error:", error.message);
        mcpClient = null;
        throw error;
    }
};

export const getMCPTools = async () => {
    if (!mcpClient) throw new Error("MCP client is not connected");
    return await mcpClient.listTools();
};

export const callMCPTool = async (name, args = {}) => {
    if (!mcpClient) throw new Error("MCP client is not connected");
    return await mcpClient.callTool({
        name,
        arguments: args,
    });
};

export const closeMCP = async () => {
    if (mcpClient) {
        await mcpClient.close();
        mcpClient = null;
        console.log("MCP Client Disconnected");
    }
};