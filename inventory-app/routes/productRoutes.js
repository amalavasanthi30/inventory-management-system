import express from "express";

import {
    addProduct,
    getProducts,
    getProductById,
    updateProduct,
    deleteProduct,
    getLowStockProducts
} from "../controllers/productController.js";

import { protect } from "../middleware/authMiddleware.js";
import { protectCustomer } from "../middleware/customerAuthMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import upload from "../middleware/upload.js";

const router = express.Router();

// Customer: View all products
router.get("/", protectCustomer, getProducts);

// Customer: View single product
router.get("/:id", protectCustomer, getProductById);

// Admin: View low stock products
router.get("/low-stock", protect, getLowStockProducts);

// Admin: Add product
router.post(
    "/",
    protect,
    authorizeRoles("Admin"),
    upload.single("image"),
    addProduct
);

// Admin: Update product
router.put(
    "/:id",
    protect,
    authorizeRoles("Admin"),
    upload.single("image"),
    updateProduct
);

// Admin: Update product using PATCH
router.patch(
    "/:id",
    protect,
    authorizeRoles("Admin"),
    upload.single("image"),
    updateProduct
);

// Admin: Delete product
router.delete(
    "/:id",
    protect,
    authorizeRoles("Admin"),
    deleteProduct
);

export default router;