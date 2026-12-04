
import mongoose from "mongoose";

import Order from "../models/Order.js";
import OrderItem from "../models/OrderItem.js";
import Customer from "../models/Customer.js";
import Product from "../models/Product.js";

// CREATE ORDER
export const createOrder = async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const { customer, items } = req.body;

        if (!customer || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                message: "Customer and order items are required"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(customer)) {
            return res.status(400).json({
                message: "Invalid customer ID"
            });
        }

        let createdOrderId;

        await session.withTransaction(async () => {

            // CHECK CUSTOMER
            const customerExists = await Customer.findById(customer)
                .session(session);

            if (!customerExists) {
                throw new Error("Customer not found");
            }

            // VALIDATE AND COMBINE DUPLICATE PRODUCTS
            const productQuantities = new Map();

            for (const item of items) {
                const quantity = Number(item.quantity);

                if (
                    !mongoose.Types.ObjectId.isValid(item.product) ||
                    !Number.isInteger(quantity) ||
                    quantity < 1
                ) {
                    throw new Error("Invalid product ID or quantity");
                }

                const productId = item.product.toString();

                productQuantities.set(
                    productId,
                    (productQuantities.get(productId) || 0) + quantity
                );
            }

            let totalAmount = 0;
            const orderItems = [];

            // CHECK PRODUCTS AND STOCK
            for (const [productId, quantity] of productQuantities) {

                const product = await Product.findById(productId)
                    .session(session);

                if (!product) {
                    throw new Error("Product not found: " + productId);
                }

                if (product.quantity < quantity) {
                    throw new Error(
                        `Insufficient stock for ${product.name}. Available stock: ${product.quantity}`
                    );
                }

                const price = product.price;
                const subtotal = price * quantity;

                totalAmount += subtotal;

                orderItems.push({
                    product: product._id,
                    quantity,
                    price,
                    subtotal
                });
            }

            // CREATE PARENT ORDER
            const [order] = await Order.create([{
                orderNumber: `ORD-${Date.now()}`,
                customer,
                totalAmount,
                status: "Pending"
            }], { session });

            createdOrderId = order._id;

            // CREATE CHILD ORDER ITEMS
            const childItems = orderItems.map(item => ({
                ...item,
                order: order._id
            }));

            await OrderItem.insertMany(childItems, { session });

            // UPDATE STOCK
            for (const item of orderItems) {

                const result = await Product.updateOne(
                    {
                        _id: item.product,
                        quantity: { $gte: item.quantity }
                    },
                    {
                        $inc: { quantity: -item.quantity }
                    },
                    { session }
                );

                if (result.modifiedCount !== 1) {
                    throw new Error("Stock changed. Please try again.");
                }
            }
        });

        // FETCH CREATED ORDER
        const order = await Order.findById(createdOrderId)
            .populate("customer");

        const orderItems = await OrderItem.find({
            order: createdOrderId
        }).populate("product");

        return res.status(201).json({
            message: "Order placed successfully",
            order,
            orderItems
        });

    } catch (error) {

        return res.status(400).json({
            message: error.message
        });

    } finally {
        await session.endSession();
    }
};
