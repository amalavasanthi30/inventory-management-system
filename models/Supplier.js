import mongoose from "mongoose";

const supplierSchema = new mongoose.Schema({
    supplierName: {
        type: String,
        required: [true, "Supplier name is required"],
        minlength: [3, "Supplier name must contain at least 3 characters"],
        trim: true
    },

    contactPerson: {
        type: String,
        required: [true, "Contact person is required"],
        trim: true
    },

    email: {
        type: String,
        required: [true, "Email is required"],
        unique: true,
        lowercase: true,
        trim: true,
        match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter a valid email address"]
    },

    phone: {
        type: String,
        required: [true, "Phone number is required"],
        match: [/^[0-9]{10}$/, "Phone number must contain exactly 10 digits"]
    },

    address: {
        type: String,
        required: [true, "Address is required"],
        trim: true,
        minlength: [5, "Address must contain at least 5 characters"]
    }

}, {
    timestamps: true
});

const Supplier = mongoose.model("Supplier", supplierSchema);

export default Supplier;