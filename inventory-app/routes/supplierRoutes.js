
import express from "express";

import {
    addSupplier,
    getSuppliers,
    getSupplierById,
    updateSupplier,
    deleteSupplier
} from "../controllers/supplierController.js";

const router = express.Router();

// Add Supplier
router.post("/", addSupplier);

// Get All Suppliers
router.get("/", getSuppliers);

// Get Supplier By ID
router.get("/:id", getSupplierById);

// Update Supplier
router.patch("/:id", updateSupplier);

// Delete Supplier
router.delete("/:id", deleteSupplier);

export default router;
