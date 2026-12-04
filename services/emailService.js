
import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// Verify Gmail connection
transporter.verify((error, success) => {
    if (error) {
        console.log("Email Connection Error:", error.message);
    } else {
        console.log("Email Server Ready");
    }
});

// LOW STOCK EMAIL
export const sendLowStockEmail = async (product) => {
    try {
        const info = await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: process.env.ADMIN_EMAIL,
            subject: "Low Stock Alert - Inventory Management",
            text: `
Low Stock Alert!

Product Name: ${product.name}
Product Code: ${product.productCode}
Available Quantity: ${product.quantity}

Stock Alert Limit: 10

Please arrange stock replenishment.
            `
        });

        console.log("Low Stock Email Sent:", info.messageId);

        return info;

    } catch (error) {
        console.error("Low Stock Email Failed:", error);
        throw error;
    }
};

// TEST EMAIL
export const testEmail = async () => {
    try {
        const info = await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: process.env.ADMIN_EMAIL,
            subject: "Inventory Email Test",
            text: "Your Gmail email service is working successfully."
        });

        console.log("TEST EMAIL SENT:", info.messageId);

        return info;

    } catch (error) {
        console.error("TEST EMAIL ERROR:", error);
        throw error;
    }
};
