
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

let mcpClient;

export const connectMCP = async () => {
    try {
        mcpClient = new Client({
            name: "inventory-ai-client",
            version: "1.0.0"
        });

        const transport = new StdioClientTransport({
            command: "node",
            args: ["inventoryMCPServer.js"],
              env: { ...process.env }
        });

        await mcpClient.connect(transport);

        console.log("MCP Client Connected Successfully");

    } catch (error) {
        console.error("MCP Connection Error:", error.message);
        throw error;
    }
};

export const getMCPTools = async () => {
    return await mcpClient.listTools();
};

export const callMCPTool = async (name, args = {}) => {
    return await mcpClient.callTool({
        name,
        arguments: args
    });
};

export const closeMCP = async () => {
    if (mcpClient) {
        await mcpClient.close();
        console.log("MCP Client Disconnected");
    }
};
