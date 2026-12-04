
import express from "express";
import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";

const router = express.Router();

// CREATE ORDER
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

        const wanted = new Map();

        for (const item of products) {
            const id = item.id || item.productId || item._id;
            const quantity = Number(item.quantity);

            if (
                !id ||
                !mongoose.Types.ObjectId.isValid(id) ||
                !Number.isInteger(quantity) ||
                quantity <= 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid product details"
                });
            }

            wanted.set(
                String(id),
                (wanted.get(String(id)) || 0) + quantity
            );
        }

        const formattedProducts = [];

        for (const [id, quantity] of wanted) {
            const product = await Product.findById(id);

            if (!product) {
                return res.status(404).json({
                    success: false,
                    message: "Product not found"
                });
            }

            formattedProducts.push({
                productId: product._id,
                productName: product.name,
                quantity,
                price: product.price
            });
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

        return res.status(201).json({
            success: true,
            message: "Order placed successfully!",
            order
        });

    } catch (error) {
        console.error("Create Order Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to place order",
            error: error.message
        });
    }
});


// GET CONFIRMED ORDERS FOR STOCK OUT
router.get("/confirmed/list", async (req, res) => {
    try {
        const orders = await Order.find({
            status: "Confirmed"
        })
        .populate("customerId")
        .populate("products.productId")
        .sort({ orderDate: -1 });

        console.log("Confirmed Orders Found:", orders.length);

        return res.status(200).json({
            success: true,
            totalOrders: orders.length,
            orders
        });

    } catch (error) {
        console.error("Fetch Confirmed Orders Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch confirmed orders",
            error: error.message
        });
    }
});


// UPDATE ORDER STATUS - CONFIRM / REJECT
router.patch("/:id/status", async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID"
            });
        }

        if (!["Confirmed", "Rejected"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order status"
            });
        }

        const order = await Order.findOneAndUpdate(
            {
                _id: id,
                status: "Pending"
            },
            {
                $set: { status }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Pending order not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: `Order ${status} successfully`,
            order
        });

    } catch (error) {
        console.error("Update Order Status Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update order status",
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

        const orders = await Order.find({
            customerId
        })
        .populate("customerId")
        .populate("products.productId")
        .sort({ orderDate: -1 });

        return res.status(200).json({
            success: true,
            totalOrders: orders.length,
            orders
        });

    } catch (error) {
        console.error("Fetch Customer Orders Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch customer orders",
            error: error.message
        });
    }
});

export default router;
