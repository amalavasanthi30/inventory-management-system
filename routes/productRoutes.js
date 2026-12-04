
import express from "express";

import {
    addProduct,
    getProducts,
    getProductById,
    updateProduct,
    deleteProduct,
    getLowStockProducts
} from "../controllers/productController.js";

import { protectProductView } from "../middleware/productAuthMiddleware.js";
import { protect } from "../middleware/authMiddleware.js";
import { protectCustomer } from "../middleware/customerAuthMiddleware.js";
import upload from "../middleware/upload.js";

const router = express.Router();

// ADMIN AND CUSTOMER: GET ALL PRODUCTS
router.get("/", protectProductView, getProducts);

// ADMIN: GET LOW STOCK PRODUCTS
router.get("/low-stock", protect, getLowStockProducts);

// ADMIN: GET PRODUCTS
router.get("/admin/list", protect, getProducts);

// CUSTOMER: GET PRODUCT BY ID
router.get("/:id", protectCustomer, getProductById);

// ADMIN: ADD PRODUCT
router.post(
    "/",
    protect,
    upload.single("image"),
    addProduct
);

// ADMIN: UPDATE PRODUCT
router.put(
    "/:id",
    protect,
    upload.single("image"),
    updateProduct
);

router.patch(
    "/:id",
    protect,
    upload.single("image"),
    updateProduct
);

// ADMIN: DELETE PRODUCT
router.delete("/:id", protect, deleteProduct);

export default router;
