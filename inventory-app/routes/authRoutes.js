
import express from "express";
import rateLimit from "express-rate-limit";

import {
    registerUser,
    loginUser,
    getMe,
    updateProfile
} from "../controllers/authController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: {
        message: "Too many attempts. Please try again later."
    }
});

// Authentication
router.post("/register", authLimiter, registerUser);
router.post("/login", authLimiter, loginUser);

// Admin profile
router.get("/me", protect, getMe);
router.put("/profile", protect, updateProfile);

export default router;
