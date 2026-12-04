import mongoose from "mongoose";

const inventorySchema = new mongoose.Schema({
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: [true, "Product ID is required"]
    },

   supplier: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Supplier"
},

customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Customer"
},

order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Order"
},

    movementType: {
        type: String,
        enum: {
            values: ["IN", "OUT"],
            message: "Movement type must be either IN or OUT"
        },
        required: [true, "Movement type is required"]
    },

    quantity: {
        type: Number,
        required: [true, "Quantity is required"],
        min: [1, "Quantity must be at least 1"],
        validate: {
            validator: Number.isInteger,
            message: "Quantity must be a whole number"
        }
    },

    notes: {
        type: String,
        trim: true,
        maxlength: [500, "Notes cannot exceed 500 characters"]
    },

    movementDate: {
        type: Date,
        default: Date.now
    }

}, {
    timestamps: true
});

const Inventory = mongoose.model("Inventory", inventorySchema);

export default Inventory;