import { askInventoryAI } from "../services/aiService.js";

export const askAI = async (req, res) => {
    try {
        const { question } = req.body;

        if (!question) {
            return res.status(400).json({
                message: "Please provide a question"
            });
        }

        const answer = await askInventoryAI(question);

        res.status(200).json({
            message: "AI response generated successfully",
            question,
            answer
        });

    } catch (error) {
        res.status(500).json({
            message: "AI request failed",
            error: error.message
        });
    }
};