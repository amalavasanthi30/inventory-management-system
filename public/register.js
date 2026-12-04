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

// CREATE AN ELEMENT WITH TEXT
function createElement(tag, text, className) {
    const element = document.createElement(tag);
    element.textContent = text;
    if (className) element.className = className;
    return element;
}

// STOCK REPORT - TABLE
async function loadStockReport() {
    const table = document.getElementById("stockReportTable");

    try {
        const data = await apiRequest("/stock");
        table.innerHTML = "";

        if (!data.stockReport.length) {
            table.innerHTML = `<tr><td colspan="6">No products found</td></tr>`;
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
                item.availableQuantity === 0 ? "Out of Stock" : item.stockStatus
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            const status = row.lastChild;
            const badge = createElement("span", status.textContent,
                status.textContent === "Available" ? "badge ok" : "badge bad");
            status.replaceChildren(badge);

            table.appendChild(row);
        });

    } catch (error) {
        table.innerHTML = `<tr><td colspan="6">${error.message}</td></tr>`;
    }
}

// LOW STOCK REPORT - TILES
async function loadLowStockReport() {
    const box = document.getElementById("lowStockTiles");

    try {
        const data = await apiRequest("/low-stock");
        box.replaceChildren();

        if (!data.products.length) {
            box.textContent = "No low stock products";
            return;
        }

        data.products.forEach(item => {
            const tile = createElement("div", "", "tile");
            tile.append(
                createElement("strong", item.quantity),
                createElement("span", item.name),
                createElement("small", `${item.productCode} | ${item.category}`)
            );
            box.appendChild(tile);
        });

    } catch (error) {
        box.textContent = error.message;
    }
}

// MOVEMENT CHART - IN and OUT quantity for each product
function drawMovementChart(movements) {
    const chart = document.getElementById("movementChart");
    const totals = new Map();

    movements.forEach(item => {
        const name = item.product?.name || "N/A";
        const total = totals.get(name) || { IN: 0, OUT: 0 };
        total[item.movementType] += item.quantity;
        totals.set(name, total);
    });

    chart.replaceChildren();

    if (!totals.size) {
        chart.textContent = "No movements found";
        return;
    }

        const max = Math.max(1, ...[...totals.values()].flatMap(t => [t.IN, t.OUT]));

    totals.forEach((total, name) => {
        const row = createElement("div", "", "chart-row");
        const bars = createElement("div", "", "bars");

        ["IN", "OUT"].forEach(type => {
            const line = createElement("div", "", "bar-line");
            const bar = createElement("i", "", type.toLowerCase());
            bar.style.width = `${(total[type] / max) * 85}%`;
            line.append(bar, createElement("b", total[type]));
            bars.appendChild(line);
        });

        row.append(createElement("span", name), bars);
        chart.appendChild(row);
    });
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

        drawMovementChart(data.movements);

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
        document.getElementById("movementChart").textContent = error.message;
    }
}

// SUPPLIER REPORT - WRITTEN REPORT
async function loadSupplierReport() {
    const box = document.getElementById("supplierReport");

    try {
        const data = await apiRequest("/suppliers");
        const list = data.supplierReport;
        box.replaceChildren();

        if (!list.length) {
            box.textContent = "No suppliers found";
            return;
        }

        const total = list.reduce((sum, s) => sum + s.totalQuantitySupplied, 0);

        box.appendChild(createElement("p",
            `Report date: ${new Date().toLocaleDateString("en-IN")}. ` +
            `Total suppliers: ${list.length}. Total quantity supplied: ${total}.`, "report-intro"));

        const ordered = createElement("ol", "", "supplier-list");

        [...list]
            .sort((a, b) => b.totalQuantitySupplied - a.totalQuantitySupplied)
            .forEach(s => {
                const entry = document.createElement("li");
                entry.append(
                    createElement("h4", s.supplierName),
                    createElement("p",
                        `Supplied ${s.totalQuantitySupplied} units in ${s.totalStockInTransactions} Stock IN transactions.`),
                    createElement("small", `Contact: ${s.contactPerson} | ${s.email} | ${s.phone}`)
                );
                ordered.appendChild(entry);
            });

        box.appendChild(ordered);

    } catch (error) {
        box.textContent = error.message;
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