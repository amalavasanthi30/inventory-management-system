
function initializeCustomerNavbar() {

    const logoutButton = document.getElementById("customerLogout");

    if (!logoutButton) {
        console.error("Logout button not found!");
        return;
    }

    logoutButton.addEventListener("click", function () {

        console.log("Customer logout clicked");

        const confirmLogout = confirm("Are you sure you want to logout?");

        if (confirmLogout) {

            // Clear customer login token
            localStorage.removeItem("customerToken");
            localStorage.removeItem("customer");

            // Clear customer session if stored
            sessionStorage.removeItem("customerToken");

            // Redirect to registration page
            window.location.replace("/register.html");
        }

    });
}

// Initialize navbar
initializeCustomerNavbar();
