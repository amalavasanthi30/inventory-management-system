
// import mongoose from "mongoose";

// const connectDB = async () => {
//     try {
//         await mongoose.connect(process.env.MONGO_URI);
//         console.log("MongoDB Connected Successfully");
//     } catch (error) {
//         console.log("Database Connection Error:", error.message);
//         process.exit(1);
//     }
// };

// export default connectDB;

import mongoose from "mongoose";

const connectDB = async () => {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is missing");
        }

        await mongoose.connect(process.env.MONGO_URI);

        // Use stderr instead of stdout for MCP compatibility
        console.error("MongoDB Connected Successfully");

    } catch (error) {
        console.error("Database Connection Error:", error.message);

        throw error;
    }
};

export default connectDB;
