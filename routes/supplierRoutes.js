
import express from "express";

import {
    addSupplier,
    getSuppliers,
    getSupplierById,
    updateSupplier,
    deleteSupplier
} from "../controllers/supplierController.js";

import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// ======================================
// ADMIN: ADD SUPPLIER
// ======================================
router.post(
    "/",
    protect,
    authorizeRoles("Admin"),
    addSupplier
);

// ======================================
// ADMIN: GET ALL SUPPLIERS
// ======================================
router.get(
    "/",
    protect,
    authorizeRoles("Admin"),
    getSuppliers
);

// ======================================
// ADMIN: GET SUPPLIER BY ID
// ======================================
router.get(
    "/:id",
    protect,
    authorizeRoles("Admin"),
    getSupplierById
);

// ======================================
// ADMIN: UPDATE SUPPLIER
// ======================================
router.patch(
    "/:id",
    protect,
    authorizeRoles("Admin"),
    updateSupplier
);

// ======================================
// ADMIN: DELETE SUPPLIER
// ======================================
router.delete(
    "/:id",
    protect,
    authorizeRoles("Admin"),
    deleteSupplier
);

export default router;
