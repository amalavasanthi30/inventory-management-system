
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";
import Customer from "../models/Customer.js";

export const protectProductView = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Please login first"
            });
        }

        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Check Admin
        if (decoded.userId && mongoose.isValidObjectId(decoded.userId)) {
            const user = await User.findById(decoded.userId);

            if (user && user.role === "Admin") {
                req.user = user;
                return next();
            }
        }

        // Check Customer
        if (decoded.customerId && mongoose.isValidObjectId(decoded.customerId)) {
            const customer = await Customer.findById(decoded.customerId);

            if (customer) {
                req.customer = customer;
                return next();
            }
        }

        return res.status(401).json({
            message: "User not found"
        });

    } catch (error) {
        console.error("Product Authentication:", error.message);

        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
};
