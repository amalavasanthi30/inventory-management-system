
import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({

    orderId: {
        type: String,
        unique: true,
        required: true
    },

    customerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Customer",
        required: true
    },

    products: [
        {
            productId: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Product"
            },
            productName: String,
            quantity: Number,
            price: Number
        }
    ],

    totalAmount: {
        type: Number,
        required: true
    },

    status: {
        type: String,
        enum: ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"],
        default: "Pending"
    },

    orderDate: {
        type: Date,
        default: Date.now
    }

}, { timestamps: true });

const Order = mongoose.model("Order", orderSchema);

export default Order;
