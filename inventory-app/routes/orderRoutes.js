
import express from "express";
import mongoose from "mongoose";
import Order from "../models/Order.js";

const router = express.Router();

// CREATE ORDER - Checkout
router.post("/", async (req, res) => {
    try {
        const { customerId, products } = req.body;

        if (!customerId || !mongoose.Types.ObjectId.isValid(customerId)) {
            return res.status(400).json({
                success: false,
                message: "Valid customer ID is required"
            });
        }

        if (!Array.isArray(products) || products.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Your cart is empty"
            });
        }

        const formattedProducts = products.map(item => ({
            productId: item.id,
            productName: item.name,
            quantity: Number(item.quantity),
            price: Number(item.price)
        }));

        for (const item of formattedProducts) {
            if (
                !Number.isInteger(item.quantity) ||
                item.quantity <= 0 ||
                !Number.isFinite(item.price) ||
                item.price < 0 ||
                !item.productName
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid product details"
                });
            }
        }

        const totalAmount = formattedProducts.reduce(
            (total, item) => total + item.price * item.quantity,
            0
        );

        const order = await Order.create({
            orderId: "ORD-" + Date.now(),
            customerId,
            products: formattedProducts,
            totalAmount,
            status: "Pending"
        });

        res.status(201).json({
            success: true,
            message: "Order placed successfully!",
            order
        });

    } catch (error) {
        console.error("Create Order Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to place order",
            error: error.message
        });
    }
});

// GET CUSTOMER ORDERS
router.get("/:customerId", async (req, res) => {
    try {
        const { customerId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(customerId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid customer ID"
            });
        }

        const orders = await Order.find({ customerId })
            .sort({ orderDate: -1 });

        res.status(200).json({
            success: true,
            orders
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch orders",
            error: error.message
        });
    }
});

export default router;
