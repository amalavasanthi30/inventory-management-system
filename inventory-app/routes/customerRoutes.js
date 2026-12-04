
import express from "express";

import {
    registerCustomer,
    loginCustomer,
    getCustomerProfile,
    updateCustomerProfile
} from "../controllers/customerController.js";

import { protectCustomer } from "../middleware/customerAuthMiddleware.js";

const router = express.Router();

// Customer Registration
router.post("/register", registerCustomer);

// Customer Login
router.post("/login", loginCustomer);

// Get Customer Profile
router.get("/profile", protectCustomer, getCustomerProfile);

// Update Customer Profile
router.put("/profile", protectCustomer, updateCustomerProfile);

export default router;
