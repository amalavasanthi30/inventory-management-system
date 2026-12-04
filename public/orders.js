const API_URL = "/api/orders";

const token = sessionStorage.getItem("token");
const user = JSON.parse(sessionStorage.getItem("user") || "null");

// CHECK LOGIN
if (!token || !user) {
    window.location.href = "login.html";
}

// LOGOUT
function logout() {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    window.location.href = "login.html";
}

const ordersContainer = document.getElementById("ordersContainer");
const orderCount = document.getElementById("orderCount");
const toast = document.getElementById("toast");

let allOrders = [];
let toastTimer = null;

// API REQUEST
async function apiRequest(url, options = {}) {
    const headers = {
        Authorization: `Bearer ${token}`,
        ...options.headers
    };

    if (options.body) {
        headers["Content-Type"] = "application/json";
    }

    const response = await fetch(url, { ...options, headers });
    const data = await response.json().catch(() => ({}));

    if (response.status === 401) {
        logout();
        throw new Error("Session expired. Please login again.");
    }

    if (!response.ok) {
        throw new Error(data.message || `Request failed (${response.status})`);
    }

    return data;
}

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, ch => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[ch]));
}

function money(value) {
    return "₹" + (Number(value) || 0).toFixed(2);
}

function formatDate(order) {
    return new Date(order.orderDate || order.createdAt)
        .toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short"
        });
}

function showToast(text, isError = false) {
    if (!toast) return;

    toast.textContent = text;
    toast.className = "oc-toast" + (isError ? " error" : "");
    toast.hidden = false;

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.hidden = true;
    }, 3500);
}

function showMessage(text, isError = false) {
    ordersContainer.innerHTML = `
        <p class="oc-message ${isError ? "error" : ""}">
            ${escapeHtml(text)}
        </p>
    `;
}

// GET PRODUCT STOCK
function stockOf(item) {
    return item.product && typeof item.product === "object"
        ? Number(item.product.quantity)
        : null;
}

// GET STATUS CLASS
function getStatusClass(status) {
    switch (status) {
        case "Delivered":
            return "delivered";

        case "Confirmed":
            return "confirmed";

        case "Pending":
            return "pending";

        case "Cancelled":
        case "Rejected":
            return "cancelled";

        case "Shipped":
            return "shipped";

        default:
            return "";
    }
}

// RENDER ALL ORDERS
function renderOrders() {

    const orders = allOrders;

    const pendingCount = orders.filter(
        order => order.status === "Pending"
    ).length;

    orderCount.textContent = `${pendingCount} Pending`;

    if (orders.length === 0) {
        showMessage("No orders found.");
        return;
    }

    // one table row per ORDER ITEM; the same order ID repeats on every row
    let serial = 0;

    const rows = orders.map(order => {

        const customer = order.customer || {};
        const items = order.items || [];
        const isPending = order.status === "Pending";
        const statusClass = getStatusClass(order.status);

        // Confirm is disabled if ANY item of the order lacks stock
        const notEnough = items.some(item => {
            const stock = stockOf(item);
            return stock === null || stock < item.quantity;
        });

        return items.map((item, i) => {

            serial++;

            const stock = stockOf(item);
            const short = stock === null || stock < item.quantity;
            const first = i === 0;

            return `
                <tr data-id="${escapeHtml(order._id)}">

                    <td>${serial}</td>

                    <td class="oc-order-id">
                        ${escapeHtml(order.orderNumber)}
                    </td>

                    <td>
                        ${escapeHtml(customer.name || "Deleted customer")}
                        <span class="oc-sub">
                            ${escapeHtml(customer.phone || customer.email || "")}
                        </span>
                    </td>

                    <td>${formatDate(order)}</td>

                    <td>
                        <div class="oc-prod">
                            <strong>${escapeHtml(item.productName)}</strong>
                            <small>
                                ${money(item.price)} ×
                                <b>${escapeHtml(item.quantity)}</b>
                            </small>
                            ${short && isPending ? `
                                <span class="oc-low">
                                    ${stock === null
                                        ? "Product deleted"
                                        : `Only ${stock} in stock`}
                                </span>
                            ` : ""}
                        </div>
                    </td>

                    <td class="oc-total">
                        ${money(item.subtotal)}
                        ${first ? `<span class="oc-sub">Order total: ${money(order.totalAmount)}</span>` : ""}
                    </td>

                    <td>
                        <span class="oc-badge ${statusClass}">
                            ${escapeHtml(order.status || "Pending")}
                        </span>
                    </td>

                    ${first ? `<td rowspan="${items.length}" style="vertical-align: middle;">
                        ${isPending ? `
                            <div class="oc-actions">
                                <button type="button" class="oc-btn confirm"
                                    data-action="Confirmed"
                                    ${notEnough ? 'disabled title="Not enough stock"' : ""}>
                                    Confirm
                                </button>
                                <button type="button" class="oc-btn reject"
                                    data-action="Rejected">
                                    Reject
                                </button>
                            </div>
                        ` : ""}
                    </td>` : ""}

                </tr>
            `;
        }).join("");
    }).join("");

    ordersContainer.innerHTML = `
        <table class="oc-table">

            <thead>
                <tr>
                    <th>#</th>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Date</th>
                    <th>Products</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Action</th>
                </tr>
            </thead>

            <tbody>
                ${rows}
            </tbody>

        </table>
    `;
}

// LOAD ORDERS
async function loadOrders(showLoader = true) {

    if (showLoader) {
        showMessage("Loading orders...");
    }

    try {

        const data = await apiRequest(API_URL);

        allOrders = data.orders || [];

        renderOrders();

    } catch (error) {

        console.error("Load Orders Error:", error);
        showMessage(error.message, true);
    }
}

// CONFIRM / REJECT
ordersContainer.addEventListener("click", async function (event) {

    const button = event.target.closest(".oc-btn");

    if (!button) return;

    const row = button.closest("tr[data-id]");

    if (!row) return;

    const id = row.dataset.id;
    const status = button.dataset.action;

    if (status === "Rejected" &&
        !confirm("Reject this order?")) {
        return;
    }

    row.querySelectorAll(".oc-btn").forEach(b => {
        b.disabled = true;
    });

    try {

        const data = await apiRequest(`${API_URL}/${id}/status`, {
            method: "PATCH",
            body: JSON.stringify({ status })
        });

        showToast(data.message || "Order updated successfully");

    } catch (error) {

        console.error("Update Status Error:", error);
        showToast(error.message, true);
    }

    await loadOrders(false);
});

// INITIAL LOAD
loadOrders();