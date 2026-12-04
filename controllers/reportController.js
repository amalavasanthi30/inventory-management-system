
import Product from "../models/Product.js";
import Inventory from "../models/Inventory.js";
import Supplier from "../models/Supplier.js";

// Get Stock Report
export const getStockReport = async (req, res) => {
    try {
        const products = await Product.find()
            .select("name productCode category price quantity reorderLevel");

        const stockReport = products.map(product => ({
            productName: product.name,
            productCode: product.productCode,
            category: product.category,
            price: product.price,
            availableQuantity: product.quantity,
            reorderLevel: product.reorderLevel,
            stockStatus:
                product.quantity <= product.reorderLevel
                    ? "Low Stock"
                    : "Available"
        }));

        return res.status(200).json({
            message: "Stock report fetched successfully",
            totalProducts: stockReport.length,
            stockReport
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};


// Get Low Stock Report
export const getLowStockReport = async (req, res) => {
    try {
        const products = await Product.find({
            $expr: {
                $lte: ["$quantity", "$reorderLevel"]
            }
        }).select("name productCode category quantity reorderLevel");

        return res.status(200).json({
            message: "Low stock report fetched successfully",
            totalLowStockProducts: products.length,
            products
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};


// Get Inventory Movement Report
export const getInventoryMovementReport = async (req, res) => {
    try {
        const summary = await Inventory.aggregate([
            {
                $group: {
                    _id: "$movementType",
                    totalQuantity: { $sum: "$quantity" },
                    totalTransactions: { $sum: 1 }
                }
            }
        ]);

        const stockIn = summary.find(item => item._id === "IN");
        const stockOut = summary.find(item => item._id === "OUT");

        const movements = await Inventory.find()
            .populate("product", "name productCode")
            .populate("supplier", "supplierName")
            .sort({ movementDate: -1 });

        return res.status(200).json({
            message: "Inventory movement report fetched successfully",
            summary: {
                totalStockIn: stockIn?.totalQuantity || 0,
                totalStockOut: stockOut?.totalQuantity || 0,
                totalInTransactions: stockIn?.totalTransactions || 0,
                totalOutTransactions: stockOut?.totalTransactions || 0
            },
            totalMovements: movements.length,
            movements
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};


// Get Supplier Report
export const getSupplierReport = async (req, res) => {
    try {
        const suppliers = await Supplier.find()
            .select("supplierName contactPerson email phone");

        const supplierReport = await Promise.all(
            suppliers.map(async (supplier) => {
                const inventoryRecords = await Inventory.find({
                    supplier: supplier._id,
                    movementType: "IN"
                });

                const totalQuantitySupplied = inventoryRecords.reduce(
                    (total, record) => total + record.quantity,
                    0
                );

                return {
                    supplierName: supplier.supplierName,
                    contactPerson: supplier.contactPerson,
                    email: supplier.email,
                    phone: supplier.phone,
                    totalStockInTransactions: inventoryRecords.length,
                    totalQuantitySupplied
                };
            })
        );

        return res.status(200).json({
            message: "Supplier report fetched successfully",
            totalSuppliers: supplierReport.length,
            supplierReport
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};
