import mongoose from "mongoose";

// One row per product inside an order.
// Order (1) ----< OrderItem (many) >---- Product
const orderItemSchema = new mongoose.Schema({

    order: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Order",
        required: true,
        index: true
    },

    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true
    },

    // snapshot so the order history still reads correctly if the product is renamed/deleted
    productName: {
        type: String,
        required: true
    },

    quantity: {
        type: Number,
        required: true,
        min: 1,
        validate: { validator: Number.isInteger, message: "Quantity must be a whole number" }
    },

    // price at the time of ordering
    price: {
        type: Number,
        required: true,
        min: 0
    },

    subtotal: {
        type: Number,
        required: true,
        min: 0
    }

}, { timestamps: true });

export default mongoose.model("OrderItem", orderItemSchema);
