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

export const sendLowStockEmail = async (product) => {
    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: process.env.ADMIN_EMAIL,

        subject: "Low Stock Alert - Inventory Management",

        text: `
Low Stock Alert!

Product Name: ${product.name}
Product Code: ${product.productCode}
Available Quantity: ${product.quantity}

Stock Alert Limit: 10

The available stock is below 10.

Please arrange stock replenishment.
        `
    };

    await transporter.sendMail(mailOptions);
};