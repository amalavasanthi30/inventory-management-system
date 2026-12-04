import express from "express";
import mongoose from "mongoose";

const router = express.Router();
const isId = v => mongoose.isValidObjectId(v);

/*
  This file does NOT define any model. It uses the "Order" and "Product" models
  you already have (registered with mongoose.model("Order", ...) and
  mongoose.model("Product", ...) in your model files).
*/
const Order = () => mongoose.model("Order");
const Product = () => mongoose.model("Product");

// stock field of your Product model (quantity / stock / qty)
function stockField() {
    const paths = Product().schema.paths;
    return ["quantity", "stock", "qty"].find(f => paths[f]) || "quantity";
}

/* GET /api/orders  ->  { orders: [...] } */
router.get("/", async (req, res) => {
    const stock = stockField();

    try {
        let orders;

        try {
            orders = await Order()
                .find()
                .sort({ _id: -1 })
                .populate({ path: "customerId", select: "name email phone" })
                .populate({ path: "products.productId", select: stock });
        } catch (populateError) {
            // if your schema uses other field names, still send the orders
            console.error("Orders populate failed, sending plain orders:", populateError.message);
            orders = await Order().find().sort({ _id: -1 });
        }

        res.json({ orders });
    } catch (error) {
        console.error("Get orders error:", error);
        res.status(500).json({ message: "Could not load orders" });
    }
});

/*
  PATCH /api/orders/:id/status   body: { status: "Confirmed" | "Rejected" }
  Confirmed -> reduces the stock of every product in the order (all-or-nothing).
  Rejected  -> only changes the status.
*/
router.patch("/:id/status", async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    if (!isId(id)) return res.status(400).json({ message: "Invalid order id" });
    if (!["Confirmed", "Rejected"].includes(status))
        return res.status(400).json({ message: "Status must be Confirmed or Rejected" });

    try {
        const order = await Order().findById(id);
        if (!order) return res.status(404).json({ message: "Order not found" });

        if (String(order.status).toLowerCase() !== "pending")
            return res.status(400).json({ message: `This order is already ${order.status}` });

        if (status === "Confirmed") {
            const stock = stockField();
            const reduced = [];

            for (const item of order.products) {
                // only reduces when enough stock is left, so stock never goes negative
                const updated = await Product().findOneAndUpdate(
                    { _id: item.productId, [stock]: { $gte: item.quantity } },
                    { $inc: { [stock]: -item.quantity } }
                );

                if (!updated) {
                    // put back what was already reduced for earlier items
                    for (const done of reduced) {
                        await Product().findByIdAndUpdate(done.productId, { $inc: { [stock]: done.quantity } });
                    }
                    return res.status(400).json({ message: `Not enough stock for ${item.productName}` });
                }
                reduced.push(item);
            }
        }

        order.status = status;
        await order.save();

        res.json({ message: `Order ${status.toLowerCase()}`, order });
    } catch (error) {
        console.error("Update order status error:", error);
        res.status(500).json({ message: "Could not update the order" });
    }
});

export default router;