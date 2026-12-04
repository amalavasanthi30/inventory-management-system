
import Inventory from "../models/Inventory.js";
import Product from "../models/Product.js";
import Supplier from "../models/Supplier.js";

// Stock IN
// STOCK IN
export const stockIn = async (req, res) => {
    try {
        const { product, supplier, quantity, notes } = req.body;

        // Validate quantity
        const stockQuantity = Number(quantity);

        if (!Number.isInteger(stockQuantity) || stockQuantity <= 0) {
            return res.status(400).json({
                message: "Quantity must be a positive whole number"
            });
        }

        // Check product
        const existingProduct = await Product.findById(product);

        if (!existingProduct) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        // Check supplier
        const existingSupplier = await Supplier.findById(supplier);

        if (!existingSupplier) {
            return res.status(404).json({
                message: "Supplier not found"
            });
        }

        // Update product quantity
        existingProduct.quantity += stockQuantity;

        // Reset low stock alert when stock reaches 10 or above
        if (existingProduct.quantity >= 10) {
            existingProduct.lowStockAlertSent = false;
        }

        await existingProduct.save();

        // Create inventory record
        const inventory = await Inventory.create({
            product,
            supplier,
            movementType: "IN",
            quantity: stockQuantity,
            notes
        });

        return res.status(201).json({
            message: "Stock added successfully",
            inventory,
            availableQuantity: existingProduct.quantity
        });

    } catch (error) {
        console.error("Stock IN Error:", error);

        return res.status(500).json({
            message: error.message
        });
    }
};

// Stock OUT
// STOCK OUT
export const stockOut = async (req, res) => {
    try {
        const { product, quantity, notes } = req.body;

        const stockQuantity = Number(quantity);

        // Validate quantity
        if (!Number.isInteger(stockQuantity) || stockQuantity <= 0) {
            return res.status(400).json({
                message: "Quantity must be a positive whole number"
            });
        }

        // Find product
        const existingProduct = await Product.findById(product);

        if (!existingProduct) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        // Check available stock
        if (existingProduct.quantity < stockQuantity) {
            return res.status(400).json({
                message: "Insufficient stock available"
            });
        }

        // Deduct stock
        existingProduct.quantity -= stockQuantity;

        await existingProduct.save();

        // Create inventory record
        const inventory = await Inventory.create({
            product,
            movementType: "OUT",
            quantity: stockQuantity,
            notes
        });

        // Send low stock email when quantity is below 10
        if (
            existingProduct.quantity < 10 &&
            !existingProduct.lowStockAlertSent
        ) {
            await sendLowStockEmail(existingProduct);

            existingProduct.lowStockAlertSent = true;
            await existingProduct.save();
        }

        return res.status(201).json({
            message: "Stock removed successfully",
            inventory,
            availableQuantity: existingProduct.quantity
        });

    } catch (error) {
        console.error("Stock OUT Error:", error);

        return res.status(500).json({
            message: error.message
        });
    }
};

// Get Inventory History
export const getInventoryHistory = async (req, res) => {
    try {
        const inventory = await Inventory.find()
            .populate("product", "name productCode category")
            .populate("supplier", "supplierName email")
            .sort({ movementDate: -1 });

        return res.status(200).json({
            message: "Inventory history fetched successfully",
            totalRecords: inventory.length,
            inventory
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};
