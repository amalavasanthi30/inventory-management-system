
import express from "express";

import {
    stockIn,
    stockOut,
    getInventoryHistory
} from "../controllers/inventoryController.js";

const router = express.Router();

// Stock IN
router.post("/stock-in", stockIn);

// Stock OUT
router.post("/stock-out", stockOut);

// Get Inventory History
router.get("/history", getInventoryHistory);

export default router;
