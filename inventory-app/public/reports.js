
const API_URL = "/api/reports";

const token = sessionStorage.getItem("token");
const user = JSON.parse(sessionStorage.getItem("user") || "null");

if (!token || !user) {
    window.location.href = "login.html";
}

function logout() {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    window.location.href = "login.html";
}

// API REQUEST
async function apiRequest(endpoint) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to fetch report");
    }

    return data;
}

// STOCK REPORT
async function loadStockReport() {
    const table = document.getElementById("stockReportTable");

    try {
        const data = await apiRequest("/stock");
        table.innerHTML = "";

        if (!data.stockReport.length) {
            table.innerHTML = `<tr><td colspan="7">No products found</td></tr>`;
            return;
        }

        data.stockReport.forEach(item => {
            const row = document.createElement("tr");

            const values = [
                item.productName,
                item.productCode,
                item.category,
                `₹${item.price}`,
                item.availableQuantity,
                item.reorderLevel,
                item.stockStatus
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            table.appendChild(row);
        });

    } catch (error) {
        table.innerHTML = `<tr><td colspan="7">${error.message}</td></tr>`;
    }
}

// LOW STOCK REPORT
async function loadLowStockReport() {
    const table = document.getElementById("lowStockReportTable");

    try {
        const data = await apiRequest("/low-stock");
        table.innerHTML = "";

        if (!data.products.length) {
            table.innerHTML = `<tr><td colspan="5">No low stock products</td></tr>`;
            return;
        }

        data.products.forEach(item => {
            const row = document.createElement("tr");

            const values = [
                item.name,
                item.productCode,
                item.category,
                item.quantity,
                item.reorderLevel
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            table.appendChild(row);
        });

    } catch (error) {
        table.innerHTML = `<tr><td colspan="5">${error.message}</td></tr>`;
    }
}

// INVENTORY MOVEMENT REPORT
async function loadMovementReport() {
    const table = document.getElementById("movementReportTable");

    try {
        const data = await apiRequest("/inventory-movements");
        table.innerHTML = "";

        document.getElementById("totalStockIn").textContent =
            data.summary.totalStockIn;

        document.getElementById("totalStockOut").textContent =
            data.summary.totalStockOut;

        document.getElementById("totalInTransactions").textContent =
            data.summary.totalInTransactions;

        document.getElementById("totalOutTransactions").textContent =
            data.summary.totalOutTransactions;

        if (!data.movements.length) {
            table.innerHTML = `<tr><td colspan="6">No movements found</td></tr>`;
            return;
        }

        data.movements.forEach(item => {
            const row = document.createElement("tr");

            const values = [
                item.product?.name || "N/A",
                item.product?.productCode || "N/A",
                item.movementType,
                item.quantity,
                item.supplier?.supplierName || "N/A",
                new Date(item.movementDate).toLocaleString()
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            table.appendChild(row);
        });

    } catch (error) {
        table.innerHTML = `<tr><td colspan="6">${error.message}</td></tr>`;
    }
}

// SUPPLIER REPORT
async function loadSupplierReport() {
    const table = document.getElementById("supplierReportTable");

    try {
        const data = await apiRequest("/suppliers");
        table.innerHTML = "";

        if (!data.supplierReport.length) {
            table.innerHTML = `<tr><td colspan="6">No suppliers found</td></tr>`;
            return;
        }

        data.supplierReport.forEach(item => {
            const row = document.createElement("tr");

            const values = [
                item.supplierName,
                item.contactPerson,
                item.email,
                item.phone,
                item.totalStockInTransactions,
                item.totalQuantitySupplied
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            table.appendChild(row);
        });

    } catch (error) {
        table.innerHTML = `<tr><td colspan="6">${error.message}</td></tr>`;
    }
}

// LOAD ALL REPORTS
async function loadAllReports() {
    await Promise.all([
        loadStockReport(),
        loadLowStockReport(),
        loadMovementReport(),
        loadSupplierReport()
    ]);
}

loadAllReports();
