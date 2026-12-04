
import Product from "../models/Product.js";
import { sendLowStockEmail } from "../services/emailService.js";

// ADD PRODUCT
export const addProduct = async (req, res) => {
    try {
        const productData = {
            ...req.body,
            image: req.file
                ? `/uploads/${req.file.filename}`
                : ""
        };

        const product = await Product.create(productData);

        res.status(201).json({
            message: "Product added successfully",
            product
        });

    } catch (error) {
        console.error("Add Product Error:", error);

        res.status(500).json({
            message: error.message
        });
    }
};

// GET ALL PRODUCTS
export const getProducts = async (req, res) => {
    try {
        const products = await Product.find();

        res.status(200).json(products);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// GET PRODUCT BY ID
export const getProductById = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.status(200).json(product);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// UPDATE PRODUCT
export const updateProduct = async (req, res) => {
    try {
        const updateData = {
            ...req.body
        };

        // Update image only when a new image is uploaded
        if (req.file) {
            updateData.image = `/uploads/${req.file.filename}`;
        }

        const product = await Product.findByIdAndUpdate(
            req.params.id,
            updateData,
            {
                new: true,
                runValidators: true
            }
        );

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.status(200).json({
            message: "Product updated successfully",
            product
        });

    } catch (error) {
        console.error("Update Product Error:", error);

        res.status(500).json({
            message: error.message
        });
    }
};

// DELETE PRODUCT
export const deleteProduct = async (req, res) => {
    try {
        const product = await Product.findByIdAndDelete(req.params.id);

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.status(200).json({
            message: "Product deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// GET LOW STOCK PRODUCTS AND SEND EMAIL ALERT

export const getLowStockProducts = async (req, res) => {
    try {
        // Get all low stock products
        const products = await Product.find({
            quantity: { $lt: 10 }
        });

        // Send email for EVERY low stock product
        for (const product of products) {
            try {
                console.log("Sending Email:", product.name);

                const info = await sendLowStockEmail(product);

                console.log("EMAIL SENT:", info.messageId);

                // Update status after successful email
                product.lowStockAlertSent = true;
                await product.save();

            } catch (emailError) {
                console.error(
                    `EMAIL FAILED for ${product.name}:`,
                    emailError.message
                );
            }
        }

        return res.status(200).json({
            message: "Low stock products fetched successfully",
            totalLowStockProducts: products.length,
            products: products.map(product => ({
                _id: product._id,
                name: product.name,
                productCode: product.productCode,
                quantity: product.quantity
            }))
        });

    } catch (error) {
        console.error("Low Stock API Error:", error);

        return res.status(500).json({
            message: "Failed to fetch low stock products",
            error: error.message
        });
    }
};


