import express from "express";

import {
    registerCustomer,
    loginCustomer,
    getCustomerProfile,
    updateCustomerProfile,
    getAllCustomers
} from "../controllers/customerController.js";

import { protectCustomer } from "../middleware/customerAuthMiddleware.js";

const router = express.Router();

// Customer Registration
router.post("/register", registerCustomer);

// Customer Login
router.post("/login", loginCustomer);

// Customer Profile
router.get("/profile", protectCustomer, getCustomerProfile);
router.put("/profile", protectCustomer, updateCustomerProfile);

// Get All Customers
router.get("/", getAllCustomers);

export default router;