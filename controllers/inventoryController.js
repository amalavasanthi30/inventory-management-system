
import Inventory from "../models/Inventory.js";
import Product from "../models/Product.js";
import Supplier from "../models/Supplier.js";
import Order from "../models/Order.js";
import OrderItem from "../models/OrderItem.js";
import { sendLowStockEmail } from "../services/emailService.js";

// STOCK IN

export const stockIn = async (req, res) => {
    try {
        const { product, supplier, quantity, notes } = req.body;

        const stockQuantity = Number(quantity);

        if (!product || !supplier) {
            return res.status(400).json({
                success: false,
                message: "Product and Supplier are required"
            });
        }

        if (!Number.isInteger(stockQuantity) || stockQuantity <= 0) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be a positive whole number"
            });
        }

        // Find Product
        const existingProduct = await Product.findById(product);

        if (!existingProduct) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        // Find Supplier
        const existingSupplier = await Supplier.findById(supplier);

        if (!existingSupplier) {
            return res.status(404).json({
                success: false,
                message: "Supplier not found"
            });
        }

        // Increase Product Stock
        existingProduct.quantity += stockQuantity;

        if (existingProduct.quantity >= 10) {
            existingProduct.lowStockAlertSent = false;
        }

        await existingProduct.save();

        // Create STOCK IN record
        const inventory = await Inventory.create({
            product: existingProduct._id,
            supplier: existingSupplier._id,
            movementType: "IN",
            quantity: stockQuantity,
            notes: notes || ""
        });

        return res.status(201).json({
            success: true,
            message: "Stock added successfully",
            inventory,
            availableQuantity: existingProduct.quantity
        });

    } catch (error) {
        console.error("Stock IN Error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

//stock out

export const stockOut = async (req, res) => {
    try {
        const { product, order, quantity, notes } = req.body;

        const stockQuantity = Number(quantity);

        if (!product || !order || !Number.isInteger(stockQuantity) || stockQuantity <= 0) {
            return res.status(400).json({
                success: false,
                message: "Valid product, order and quantity are required"
            });
        }

        // Find order
        const existingOrder = await Order.findById(order);

        if (!existingOrder) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        if (existingOrder.status !== "Confirmed") {
            return res.status(400).json({
                success: false,
                message: "Only confirmed orders can be dispatched"
            });
        }

        // Check product in order
        const orderItem = await OrderItem.findOne({
            order: existingOrder._id,
            product
        });

        if (!orderItem) {
            return res.status(400).json({
                success: false,
                message: "Product not found in this order"
            });
        }

        // Find product
        const existingProduct = await Product.findById(product);

        if (!existingProduct) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        // Check stock
        if (existingProduct.quantity < stockQuantity) {
            return res.status(400).json({
                success: false,
                message: "Insufficient stock"
            });
        }

        // Check ordered quantity
        const previousRecords = await Inventory.find({
            order: existingOrder._id,
            product: existingProduct._id,
            movementType: "OUT"
        });

        const alreadyDispatched = previousRecords.reduce(
            (total, item) => total + item.quantity,
            0
        );

        const remainingQuantity = orderItem.quantity - alreadyDispatched;

        if (stockQuantity > remainingQuantity) {
            return res.status(400).json({
                success: false,
                message: `Only ${remainingQuantity} quantity can be dispatched`
            });
        }

        // Reduce stock
        existingProduct.quantity -= stockQuantity;
        await existingProduct.save();

        // Create inventory record
        const inventory = await Inventory.create({
            product: existingProduct._id,
            customer: existingOrder.customer,
            order: existingOrder._id,
            movementType: "OUT",
            quantity: stockQuantity,
            notes
        });

        // Order becomes Delivered only when EVERY item is fully dispatched
        const allItems = await OrderItem.find({ order: existingOrder._id });
        const outRows = await Inventory.find({ order: existingOrder._id, movementType: "OUT" });

        const allDone = allItems.every(item => {
            const sent = outRows
                .filter(row => String(row.product) === String(item.product))
                .reduce((sum, row) => sum + row.quantity, 0);
            return sent >= item.quantity;
        });

        if (allDone) {
            existingOrder.status = "Delivered";
            await existingOrder.save();
        }

        // Low stock email
        if (
            existingProduct.quantity < 10 &&
            !existingProduct.lowStockAlertSent
        ) {
            try {
                await sendLowStockEmail(existingProduct);
                existingProduct.lowStockAlertSent = true;
                await existingProduct.save();
            } catch (emailError) {
                console.error("Email Error:", emailError);
            }
        }

        return res.status(200).json({
            success: true,
            message: allDone ? "Stock OUT completed. Order Delivered!" : "Stock OUT completed. Other items of this order are still pending.",
            availableQuantity: existingProduct.quantity,
            orderStatus: existingOrder.status,
            inventory
        });

    } catch (error) {
        console.error("Stock OUT Error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

// GET INVENTORY HISTORY
export const getInventoryHistory = async (req, res) => {
    try {
        const inventory = await Inventory.find()
            .populate("product", "name productCode category")
            .populate("supplier", "supplierName email")
            .populate("customer", "customerName name")
            .populate("order", "orderNumber")
            .sort({ movementDate: -1 });

        return res.status(200).json({
            message: "Inventory history fetched successfully",
            totalRecords: inventory.length,
            inventory
        });

    } catch (error) {
        console.error("Inventory History Error:", error);

        return res.status(500).json({
            message: error.message
        });
    }
};
