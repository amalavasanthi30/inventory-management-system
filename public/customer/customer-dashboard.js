
document.addEventListener("DOMContentLoaded", function () {

    // Get customer token
    const token = localStorage.getItem("customerToken");

    // Check customer login
    if (!token) {
        window.location.href = "/login.html";
        return;
    }

    // Load customer profile
    async function loadCustomerProfile() {

        try {

            const response = await fetch("/api/customers/profile", {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Profile loading failed");
            }

            const customer = data.customer || data.data || data;

            // Save MongoDB Customer ID for checkout
            if (customer._id) {
                localStorage.setItem("customerId", customer._id);
                console.log("Customer ID saved:", customer._id);
            } else {
                console.error("Customer MongoDB ID not found:", customer);
            }

            const name =
                customer.name ||
                customer.customerName ||
                [customer.firstName, customer.lastName]
                    .filter(Boolean)
                    .join(" ") ||
                customer.fullName ||
                "Customer";

            const welcomeMessage =
                document.getElementById("welcomeMessage");

            if (welcomeMessage) {
                welcomeMessage.textContent = `Welcome, ${name}!`;
            }

        } catch (error) {

            console.error("Profile Error:", error);

        }
    }

    // Load available product count
    async function loadProductCount() {

        try {

            const response = await fetch("/api/products", {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Products loading failed");
            }

            const products = Array.isArray(data)
                ? data
                : data.products || data.data || [];

            const availableProducts =
                document.getElementById("availableProducts");

            if (availableProducts) {
                availableProducts.textContent = products.length;
            }

        } catch (error) {

            console.error("Product Count Error:", error);

        }
    }

    // Initial loading
    loadCustomerProfile();
    loadProductCount();

});
