
import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Product name is required"],
        minlength: [3, "Name must contain at least 3 characters"],
        trim: true
    },

    productCode: {
        type: String,
        required: [true, "Product code is required"],
        unique: true,
        trim: true
    },

    category: {
        type: String,
        required: [true, "Category is required"],
        trim: true
    },

    price: {
        type: Number,
        required: [true, "Price is required"],
        min: [1, "Price must be greater than zero"]
    },

    quantity: {
        type: Number,
        required: true,
        default: 0,
        min: [0, "Quantity cannot be negative"],
        validate: {
            validator: Number.isInteger,
            message: "Quantity must be a whole number"
        }
    },


    lowStockAlertSent: {
        type: Boolean,
        default: false
    },

    description: {
        type: String,
        maxlength: [500, "Description cannot exceed 500 characters"],
        trim: true
    },

    // PRODUCT IMAGE
    image: {
        type: String,
        default: ""
    }

}, {
    timestamps: true
});

const Product = mongoose.model("Product", productSchema);

export default Product;
