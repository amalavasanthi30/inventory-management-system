const ordersContainer = document.getElementById("ordersContainer");
const orderCount = document.getElementById("orderCount");

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, ch => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
}

function money(value) {
    return "₹" + (Number(value) || 0).toFixed(2);
}

function getCustomerId() {
    try {
        const customer = JSON.parse(localStorage.getItem("customer") || "{}");
        return customer.id || customer._id || null;
    } catch (error) {
        return null;
    }
}

function showMessage(icon, title, text, extraHtml = "", isError = false) {
    ordersContainer.innerHTML = `
        <div class="ord-message ${isError ? "error" : ""}">
            <span>${icon}</span>
            <h3>${escapeHtml(title)}</h3>
            <p>${escapeHtml(text)}</p>
            ${extraHtml}
        </div>
    `;
}

function renderOrders(orders) {
    orderCount.textContent = `${orders.length} ${orders.length === 1 ? "Order" : "Orders"}`;

    if (orders.length === 0) {
        showMessage(
            "🧾",
            "No Orders Yet",
            "Once you place an order it will show up here.",
            '<a href="/customer/product.html">Explore Products</a>'
        );
        return;
    }

    const rows = orders.map((order, index) => {
        const status = order.status || "Pending";
        const date = new Date(order.orderDate || order.createdAt);

        const items = (order.products || []).map(item => `
            <div class="ord-product">
                <span>${escapeHtml(item.productName)}</span>
                <small>${money(item.price)} × ${escapeHtml(item.quantity)}</small>
            </div>
        `).join("");

        return `
            <tr>
                <td>${index + 1}</td>
                <td class="ord-id">${escapeHtml(order.orderId)}</td>
                <td>${date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</td>
                <td>${items}</td>
                <td class="ord-amount">${money(order.totalAmount)}</td>
                <td><span class="ord-status ${escapeHtml(status.toLowerCase())}">${escapeHtml(status)}</span></td>
            </tr>
        `;
    }).join("");

    ordersContainer.innerHTML = `
        <div class="ord-table-wrap">
            <table class="ord-table">
                <thead>
                    <tr>
                        <th>#</th>
                        <th>Order ID</th>
                        <th>Date</th>
                        <th>Products</th>
                        <th>Total</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
    `;
}

async function loadOrders() {
    const customerId = getCustomerId();

    if (!customerId) {
        showMessage("🔒", "Please login again", "Customer details were not found.", "", true);
        return;
    }

    showMessage("⏳", "Loading orders...", "");

    try {
        const response = await fetch(`/api/orders/${customerId}`);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Failed to load orders");
        }

        renderOrders(data.orders || []);

    } catch (error) {
        console.error("Load Orders Error:", error);
        showMessage("⚠️", "Could not load orders", error.message, "", true);
    }
}

loadOrders();