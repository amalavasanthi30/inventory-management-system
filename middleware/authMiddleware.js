
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";

// Admin authentication
export const protect = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        console.log("ADMIN PROTECT CALLED:", req.originalUrl);


        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Not authenticated. Please log in."
            });
        }

        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (
            decoded.role !== "Admin" ||
            !decoded.userId ||
            !mongoose.isValidObjectId(decoded.userId)
        ) {
            return res.status(403).json({
                message: "Admin access only."
            });
        }

        const user = await User.findById(decoded.userId);

        if (!user || user.role !== "Admin") {
            return res.status(403).json({
                message: "Admin access only."
            });
        }

        req.user = user;
        next();

    } catch (error) {
        console.error("Authentication Error:", error.message);

        return res.status(401).json({
            message: "Invalid or expired token."
        });
    }
};

// Admin-only authorization
export const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({
                message: "Admin permission required."
            });
        }

        next();
    };
};
