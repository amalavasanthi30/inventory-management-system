import mongoose from "mongoose";

// Parent order. The products live in the OrderItem collection.
// One Customer -> many Orders.
const orderSchema = new mongoose.Schema({

    orderNumber: {
        type: String,
        unique: true,
        required: true
    },

    // Legacy field: an old unique index "orderId_1" may still exist in the database.
    // Filling it with the same value as orderNumber keeps that index happy (no more null clashes).
    orderId: {
        type: String
    },

    customer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Customer",
        required: true,
        index: true
    },

    totalAmount: {
        type: Number,
        required: true,
        min: 0
    },

    status: {
        type: String,
        enum: ["Pending", "Confirmed", "Rejected", "Shipped", "Delivered", "Cancelled"],
        default: "Pending"
    },

    orderDate: {
        type: Date,
        default: Date.now
    }

}, { timestamps: true });

const Order = mongoose.model("Order", orderSchema);

// one-time cleanup: drop the old unique "orderId_1" index from the previous schema
// (it blocks new orders). Safe to ignore if it is already gone.
Order.collection.dropIndex("orderId_1").catch(() => {});

export default Order;
