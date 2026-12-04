
import express from "express";

import {
    getStockReport,
    getLowStockReport,
    getInventoryMovementReport,
    getSupplierReport
} from "../controllers/reportController.js";

const router = express.Router();

router.get("/stock", getStockReport);
router.get("/low-stock", getLowStockReport);
router.get("/inventory-movements", getInventoryMovementReport);
router.get("/suppliers", getSupplierReport);

export default router;
