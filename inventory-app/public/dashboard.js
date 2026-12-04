
// LOAD ADMIN DASHBOARD

async function loadAdminDashboard() {

    const token = sessionStorage.getItem("token");

    const user = JSON.parse(
        sessionStorage.getItem("user") || "null"
    );

    // CHECK LOGIN

    if (!token || !user || user.role !== "Admin") {
        window.location.href = "login.html";
        return;
    }

    // DISPLAY USER NAME

    const welcomeMessage = document.getElementById("welcomeMessage");

    if (welcomeMessage) {
        welcomeMessage.textContent = `Welcome back, ${user.name}!`;
    }

    try {

        const response = await fetch("/api/dashboard/summary", {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Dashboard loading failed");
        }

        const dashboard = data.dashboard;

        // DISPLAY DASHBOARD STATISTICS

        document.getElementById("totalProducts").textContent =
            dashboard.totalProducts ?? 0;

        document.getElementById("totalSuppliers").textContent =
            dashboard.totalSuppliers ?? 0;

        document.getElementById("lowStock").textContent =
            dashboard.lowStockProducts ?? 0;

        document.getElementById("stockValue").textContent =
            dashboard.totalStockQuantity ?? 0;

        // DISPLAY RECENT INVENTORY MOVEMENTS

        const movementsTable = document.getElementById("recentMovements");

        movementsTable.innerHTML = "";

        const movements = dashboard.recentMovements || [];

        if (movements.length === 0) {

            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 5;
            cell.textContent = "No recent inventory movements";

            row.appendChild(cell);
            movementsTable.appendChild(row);

        } else {

            movements.forEach((movement) => {

                const row = document.createElement("tr");

                const productName =
                    movement.product?.name || "Unknown Product";

                const productCode =
                    movement.product?.productCode || "N/A";

                const movementType =
                    movement.movementType || "N/A";

                const quantity =
                    movement.quantity ?? 0;

                const date = movement.movementDate
                    ? new Date(movement.movementDate).toLocaleDateString()
                    : "N/A";

                [
                    productName,
                    productCode,
                    movementType,
                    quantity,
                    date
                ].forEach((value) => {

                    const cell = document.createElement("td");
                    cell.textContent = value;
                    row.appendChild(cell);

                });

                movementsTable.appendChild(row);

            });

        }

        console.log("Dashboard loaded successfully:", dashboard);

    } catch (error) {

        console.error("Dashboard Error:", error.message);

        document.getElementById("recentMovements").innerHTML =
            "<tr><td colspan='5'>Unable to load inventory movements</td></tr>";

    }

}


// LOGOUT FUNCTION

function logout() {

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    window.location.href = "login.html";

}


// LOAD DASHBOARD

if (window.location.pathname.endsWith("dashboard.html")) {
    loadAdminDashboard();
}
