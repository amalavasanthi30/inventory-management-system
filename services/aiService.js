
import gemini from "../config/gemini.js";

import {
    getMCPTools,
    callMCPTool
} from "./inventoryMCPClient.js";

export const askInventoryAI = async (question) => {
    try {
        const mcpResponse = await getMCPTools();

        const functionDeclarations = mcpResponse.tools.map((tool) => ({
            name: tool.name,
            description: tool.description,
            parametersJsonSchema: tool.inputSchema
        }));

        const contents = [
            {
                role: "user",
                parts: [{ text: question }]
            }
        ];

        let response;

        for (let attempt = 0; attempt < 5; attempt++) {

            response = await gemini.models.generateContent({
                model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
                contents,
                config: {
                    systemInstruction: `
                        You are an AI Inventory Management Assistant.
                        Answer Admin questions clearly.
                        Use inventory tools for actual database information.
                        Never invent inventory data.
                        Do not modify inventory data.
                    `,
                    tools: [
                        {
                            functionDeclarations
                        }
                    ]
                }
            });

            const functionCalls = response.functionCalls || [];

            if (functionCalls.length === 0) {
                return response.text;
            }

            contents.push(response.candidates[0].content);

            const functionResponses = [];

            for (const call of functionCalls) {
                const result = await callMCPTool(
                    call.name,
                    call.args || {}
                );

                functionResponses.push({
                    functionResponse: {
                        name: call.name,
                        response: {
                            output: result
                        }
                    }
                });
            }

            contents.push({
                role: "user",
                parts: functionResponses
            });
        }

        throw new Error("Maximum AI tool calls reached");

    } catch (error) {
        console.error("Inventory AI Error:", error.message);
        throw error;
    }
};
