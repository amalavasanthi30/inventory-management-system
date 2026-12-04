
import Product from "../models/Product.js";
import Supplier from "../models/Supplier.js";
import Inventory from "../models/Inventory.js";

// Get Dashboard Summary
export const getDashboardSummary = async (req, res) => {
    try {
        const [
            totalProducts,
            totalSuppliers,
            stockSummary,
            lowStockProducts,
            inventorySummary,
            recentMovements
        ] = await Promise.all([

            Product.countDocuments(),

            Supplier.countDocuments(),

            Product.aggregate([
                {
                    $group: {
                        _id: null,
                        totalStock: { $sum: "$quantity" }
                    }
                }
            ]),

            Product.countDocuments({
                $expr: {
                    $lte: ["$quantity", "$reorderLevel"]
                }
            }),

            Inventory.aggregate([
                {
                    $group: {
                        _id: "$movementType",
                        totalQuantity: { $sum: "$quantity" }
                    }
                }
            ]),

            Inventory.find()
                .populate("product", "name productCode")
                .populate("supplier", "supplierName")
                .sort({ movementDate: -1 })
                .limit(5)
        ]);

        const totalStockIn =
            inventorySummary.find(item => item._id === "IN")?.totalQuantity || 0;

        const totalStockOut =
            inventorySummary.find(item => item._id === "OUT")?.totalQuantity || 0;

        return res.status(200).json({
            message: "Dashboard data fetched successfully",
            dashboard: {
                totalProducts,
                totalSuppliers,
                totalStockQuantity: stockSummary[0]?.totalStock || 0,
                lowStockProducts,
                totalStockIn,
                totalStockOut,
                recentMovements
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};
