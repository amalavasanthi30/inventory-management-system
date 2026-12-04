
import dns from "node:dns";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

import "dotenv/config";

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import {
    ListToolsRequestSchema,
    CallToolRequestSchema
} from "@modelcontextprotocol/sdk/types.js";

import connectDB from "./config/db.js";
import Product from "./models/Product.js";

const server = new Server(
    {
        name: "inventory-mcp-server",
        version: "1.0.0"
    },
    {
        capabilities: {
            tools: {}
        }
    }
);

// Register inventory tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: "get_products",
                description: "Get all products from the inventory database",
                inputSchema: {
                    type: "object",
                    properties: {},
                    required: []
                }
            },
            {
                name: "get_low_stock_products",
                description: "Get products whose quantity is less than or equal to reorder level",
                inputSchema: {
                    type: "object",
                    properties: {},
                    required: []
                }
            }
        ]
    };
});

// Handle tool execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    try {
        switch (request.params.name) {

            case "get_products": {
                const products = await Product.find()
                    .select("name productCode category price quantity reorderLevel")
                    .lean();

                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(products, null, 2)
                        }
                    ]
                };
            }

            case "get_low_stock_products": {
                const products = await Product.find({
                    $expr: {
                        $lte: ["$quantity", "$reorderLevel"]
                    }
                })
                    .select("name productCode category quantity reorderLevel")
                    .lean();

                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(products, null, 2)
                        }
                    ]
                };
            }

            default:
                throw new Error("Unknown MCP tool");
        }

    } catch (error) {
        return {
            content: [
                {
                    type: "text",
                    text: error.message
                }
            ],
            isError: true
        };
    }
});

// Start MCP Server
const startMCPServer = async () => {
    try {
        await connectDB();

        const transport = new StdioServerTransport();

        await server.connect(transport);

        console.error("Inventory MCP Server is running");

    } catch (error) {
        console.error("MCP Server Error:", error.message);
        process.exit(1);
    }
};

startMCPServer();
