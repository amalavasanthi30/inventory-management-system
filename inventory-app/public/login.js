
const loginForm = document.getElementById("loginForm");
const message = document.getElementById("message");
const loginBtn = document.getElementById("loginBtn");

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    try {
        loginBtn.disabled = true;
        loginBtn.textContent = "Logging in...";
        message.textContent = "";

        // FIRST: TRY ADMIN LOGIN
        const adminResponse = await fetch("/api/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        const adminData = await adminResponse.json();

        if (adminResponse.ok && adminData.user?.role === "Admin") {

            sessionStorage.setItem("token", adminData.token);
            sessionStorage.setItem("user", JSON.stringify(adminData.user));

            localStorage.removeItem("customerToken");
            localStorage.removeItem("customer");

            window.location.href = "dashboard.html";
            return;
        }

        // TRY CUSTOMER LOGIN IF ADMIN CREDENTIALS DON'T MATCH
        if (adminResponse.status !== 401) {
            throw new Error(adminData.message || "Login failed");
        }

        const customerResponse = await fetch("/api/customers/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        const customerData = await customerResponse.json();

        if (!customerResponse.ok) {
            throw new Error(customerData.message || "Invalid email or password");
        }

        // CUSTOMER LOGIN SUCCESS
        localStorage.setItem("customerToken", customerData.token);
        localStorage.setItem("customer", JSON.stringify(customerData.customer));

        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");

        window.location.href = "customer/customer-dashboard.html";

    } catch (error) {
        message.textContent = error.message;
    } finally {
        loginBtn.disabled = false;
        loginBtn.textContent = "Login";
    }
});
