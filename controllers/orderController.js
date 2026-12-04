import mongoose from "mongoose";

import Order from "../models/Order.js";
import OrderItem from "../models/OrderItem.js";
import Customer from "../models/Customer.js";
import Product from "../models/Product.js";
import Inventory from "../models/Inventory.js";

const isId = value => mongoose.isValidObjectId(value);

// Next order number = last order's number + 1  ->  ORD-0001, ORD-0002 ...
// No extra collection needed. orderNumber is unique, so if two orders race for the
// same number the database rejects one and we simply try again.
async function generateOrderNumber() {
    const last = await Order.findOne({ orderNumber: /^ORD-\d+$/ })
        .sort({ createdAt: -1 })
        .select("orderNumber");

    const lastNumber = last ? parseInt(last.orderNumber.slice(4), 10) : 0;
    return `ORD-${String(lastNumber + 1).padStart(4, "0")}`;
}

async function createOrderWithNumber(data) {
    for (let attempt = 0; attempt < 5; attempt++) {
        try {
            const orderNumber = await generateOrderNumber();
            return await Order.create({ ...data, orderNumber, orderId: orderNumber });
        } catch (error) {
            const clash = error.code === 11000 && error.keyPattern?.orderNumber;
            if (!clash || attempt === 4) throw error;
        }
    }
}

// Attach the OrderItems (with product populated) to a list of orders.
// Result shape:  { ...order, items: [ { _id, product:{...}, productName, quantity, price, subtotal, dispatched, remaining } ] }
async function withItems(orders) {
    const list = orders.map(order => order.toObject());
    const ids = list.map(order => order._id);

    const [items, dispatchedRows] = await Promise.all([
        OrderItem.find({ order: { $in: ids } }).populate("product", "name productCode quantity price image"),
        Inventory.aggregate([
            { $match: { order: { $in: ids }, movementType: "OUT" } },
            { $group: { _id: { order: "$order", product: "$product" }, qty: { $sum: "$quantity" } } }
        ])
    ]);

    const dispatchedMap = new Map(
        dispatchedRows.map(row => [`${row._id.order}:${row._id.product}`, row.qty])
    );

    const byOrder = new Map();

    for (const item of items) {
        const obj = item.toObject();
        const productId = obj.product?._id || obj.product;
        const dispatched = dispatchedMap.get(`${obj.order}:${productId}`) || 0;

        obj.dispatched = dispatched;
        obj.remaining = Math.max(obj.quantity - dispatched, 0);

        const key = String(obj.order);
        if (!byOrder.has(key)) byOrder.set(key, []);
        byOrder.get(key).push(obj);
    }

    return list.map(order => ({ ...order, items: byOrder.get(String(order._id)) || [] }));
}

// ---------------------------------------------------------------
// POST /api/orders
// body: { customer: "<customerId>", items: [ { product: "<productId>", quantity: 2 }, ... ] }
// A customer can place any number of orders; each one is a new Order + its OrderItems.
// ---------------------------------------------------------------
export const createOrder = async (req, res) => {
    try {
        const { customer, items } = req.body;

        if (!isId(customer)) {
            return res.status(400).json({ message: "Valid customer ID is required" });
        }

        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ message: "Your cart is empty" });
        }

        const customerExists = await Customer.exists({ _id: customer });
        if (!customerExists) {
            return res.status(404).json({ message: "Customer not found" });
        }

        // validate + merge duplicate products
        const wanted = new Map();

        for (const item of items) {
            const quantity = Number(item.quantity);

            if (!isId(item.product) || !Number.isInteger(quantity) || quantity < 1) {
                return res.status(400).json({ message: "Invalid product or quantity" });
            }

            const key = String(item.product);
            wanted.set(key, (wanted.get(key) || 0) + quantity);
        }

        // everything is validated BEFORE anything is written
        let totalAmount = 0;
        const orderItems = [];

        for (const [productId, quantity] of wanted) {
            const product = await Product.findById(productId);

            if (!product) {
                return res.status(404).json({ message: "Product not found" });
            }

            if (product.quantity < quantity) {
                return res.status(400).json({
                    message: `Insufficient stock for ${product.name}. Available: ${product.quantity}`
                });
            }

            const subtotal = product.price * quantity;
            totalAmount += subtotal;

            orderItems.push({
                product: product._id,
                productName: product.name,
                quantity,
                price: product.price,
                subtotal
            });
        }

        const order = await createOrderWithNumber({
            customer,
            totalAmount,
            status: "Pending"
        });

        try {
            await OrderItem.insertMany(orderItems.map(item => ({ ...item, order: order._id })));
        } catch (itemError) {
            await Order.findByIdAndDelete(order._id); // don't leave an order without items
            throw itemError;
        }

        // Stock is NOT deducted here. It is deducted at Stock OUT (inventory) time.
        const [full] = await withItems([await Order.findById(order._id).populate("customer", "name email phone")]);

        return res.status(201).json({
            success: true,
            message: "Order placed successfully!",
            order: full
        });

    } catch (error) {
        console.error("Create Order Error:", error);
        return res.status(500).json({ message: "Failed to place order", error: error.message });
    }
};

// GET /api/orders/customer/:customerId   -> all orders of ONE customer
export const getCustomerOrders = async (req, res) => {
    try {
        const { customerId } = req.params;

        if (!isId(customerId)) {
            return res.status(400).json({ message: "Invalid customer ID" });
        }

        const orders = await Order.find({ customer: customerId })
            .populate("customer", "name email phone")
            .sort({ orderDate: -1 });

        return res.json({ success: true, totalOrders: orders.length, orders: await withItems(orders) });

    } catch (error) {
        console.error("Fetch Customer Orders Error:", error);
        return res.status(500).json({ message: "Failed to fetch customer orders", error: error.message });
    }
};

// GET /api/orders   (admin) -> every order of every customer
export const getAllOrders = async (req, res) => {
    try {
        const orders = await Order.find()
            .populate("customer", "name email phone")
            .sort({ orderDate: -1 });

        return res.json({ orders: await withItems(orders) });

    } catch (error) {
        console.error("Get Orders Error:", error);
        return res.status(500).json({ message: "Could not load orders" });
    }
};

// GET /api/orders/confirmed/list   (for Stock OUT)
export const getConfirmedOrders = async (req, res) => {
    try {
        const orders = await Order.find({ status: "Confirmed" })
            .populate("customer", "name email phone")
            .sort({ orderDate: -1 });

        return res.json({ success: true, totalOrders: orders.length, orders: await withItems(orders) });

    } catch (error) {
        console.error("Fetch Confirmed Orders Error:", error);
        return res.status(500).json({ message: "Failed to fetch confirmed orders", error: error.message });
    }
};

// PATCH /api/orders/:id/status   body: { status: "Confirmed" | "Rejected" }
export const updateOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!isId(id)) {
            return res.status(400).json({ message: "Invalid order ID" });
        }

        if (!["Confirmed", "Rejected"].includes(status)) {
            return res.status(400).json({ message: "Status must be Confirmed or Rejected" });
        }

        if (status === "Confirmed") {
            const items = await OrderItem.find({ order: id }).populate("product", "quantity");

            for (const item of items) {
                if (!item.product || item.product.quantity < item.quantity) {
                    return res.status(400).json({ message: `Not enough stock for ${item.productName}` });
                }
            }
        }

        const order = await Order.findOneAndUpdate(
            { _id: id, status: "Pending" },
            { $set: { status } },
            { new: true }
        );

        if (!order) {
            return res.status(404).json({ message: "Pending order not found" });
        }

        return res.json({ success: true, message: `Order ${status.toLowerCase()}`, order });

    } catch (error) {
        console.error("Update Order Status Error:", error);
        return res.status(500).json({ message: "Could not update the order" });
    }
};
