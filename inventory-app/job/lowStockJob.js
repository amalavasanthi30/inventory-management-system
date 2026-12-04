
import cron from "node-cron";

const startLowStockJob = () => {

    console.log("Low Stock Cron Job Initialized");

    // Run every minute for testing
    cron.schedule("0 9 * * *", async () => {

        try {
            console.log("Calling Low Stock API...");

            const response = await fetch(
                "http://localhost:5000/api/products/low-stock"
            );

            const data = await response.json();

            console.log("Low Stock API Response:", data);

        } catch (error) {
            console.error("Low Stock Cron Job Error:", error.message);
        }

    }, {
        timezone: "Asia/Kolkata"
    });
};

export default startLowStockJob;
