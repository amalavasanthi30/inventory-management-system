
// LOAD REUSABLE NAVBAR
async function loadNavbar() {
    try {
        const response = await fetch("navbar.html");

        if (!response.ok) {
            throw new Error("Unable to load navbar.html");
        }

        const navbarHTML = await response.text();

        const container = document.getElementById("navbar-container");

        if (!container) {
            throw new Error("Navbar container not found");
        }

        container.innerHTML = navbarHTML;

        // GET CURRENT PAGE
        const currentPage = window.location.pathname
            .split("/")
            .pop()
            .replace(".html", "");

        // SET ACTIVE MENU
        const links = container.querySelectorAll("nav a");

        links.forEach(link => {
            if (link.dataset.page === currentPage) {
                link.classList.add("active");
            }
        });

    } catch (error) {
        console.error("Navbar Error:", error);
    }
}

// LOAD NAVBAR
loadNavbar();

// ADMIN LOGOUT WITH CONFIRMATION
function confirmLogout() {
    if (!confirm("Are you sure you want to logout?")) return;

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    window.location.replace("/register.html");
}
