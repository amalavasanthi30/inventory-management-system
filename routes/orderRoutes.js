import express from "express";
import {
    createOrder,
    getCustomerOrders,
    getAllOrders,
    getConfirmedOrders,
    updateOrderStatus
} from "../controllers/orderController.js";

const router = express.Router();

router.post("/", createOrder);                         // customer places an order
router.get("/", getAllOrders);                         // admin: all orders
router.get("/confirmed/list", getConfirmedOrders);     // admin: stock OUT dropdown
router.get("/customer/:customerId", getCustomerOrders);// customer: my orders
router.patch("/:id/status", updateOrderStatus);        // admin: confirm / reject

export default router;
