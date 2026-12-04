
import Customer from "../models/Customer.js";
import jwt from "jsonwebtoken";

// CUSTOMER REGISTRATION
export const registerCustomer = async (req, res) => {
    try {
        const { name, email, password, phone, address } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Name, email and password are required"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters"
            });
        }

        const existingCustomer = await Customer.findOne({
            email: email.toLowerCase().trim()
        });

        if (existingCustomer) {
            return res.status(409).json({
                message: "Customer already exists"
            });
        }

        const customer = await Customer.create({
            name,
            email,
            password,
            phone,
            address
        });

        return res.status(201).json({
            message: "Customer registered successfully",
            customer: {
                id: customer._id,
                name: customer.name,
                email: customer.email,
                phone: customer.phone,
                address: customer.address
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: "Customer registration failed",
            error: error.message
        });
    }
};


// CUSTOMER LOGIN
export const loginCustomer = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const customer = await Customer.findOne({
            email: email.toLowerCase().trim()
        }).select("+password");

        if (!customer) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const isMatch = await customer.comparePassword(password);

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            {
                customerId: customer._id,
                role: "Customer"
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        return res.status(200).json({
            message: "Customer login successful",
            token,
            customer: {
                id: customer._id,
                name: customer.name,
                email: customer.email,
                phone: customer.phone,
                address: customer.address
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: "Customer login failed",
            error: error.message
        });
    }
};


// GET CUSTOMER PROFILE
export const getCustomerProfile = async (req, res) => {
    try {
        const customer = req.customer;

        return res.status(200).json({
            message: "Customer profile fetched successfully",
            customer: {
                id: customer._id,
                name: customer.name,
                email: customer.email,
                phone: customer.phone,
                address: customer.address
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};


// UPDATE CUSTOMER PROFILE
export const updateCustomerProfile = async (req, res) => {
    try {
        const { name, phone, address } = req.body;

        const customer = await Customer.findByIdAndUpdate(
            req.customer._id,
            { name, phone, address },
            { new: true, runValidators: true }
        );

        if (!customer) {
            return res.status(404).json({
                message: "Customer not found"
            });
        }

        return res.status(200).json({
            message: "Customer profile updated successfully",
            customer: {
                id: customer._id,
                name: customer.name,
                email: customer.email,
                phone: customer.phone,
                address: customer.address
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};
// GET ALL CUSTOMERS - FOR INVENTORY STOCK OUT
export const getAllCustomers = async (req, res) => {
    try {
        const customers = await Customer.find()
            .select("name email phone");

        return res.status(200).json({
            success: true,
            customers
        });

    } catch (error) {
        console.error("Get All Customers Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch customers",
            error: error.message
        });
    }
};
