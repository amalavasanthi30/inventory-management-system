
const API_URL = "/api/inventory";
const PRODUCT_URL = "/api/products";
const SUPPLIER_URL = "/api/suppliers";
const ORDER_URL = "/api/orders";

const token = sessionStorage.getItem("token");
const user = JSON.parse(sessionStorage.getItem("user") || "null");

let inventoryRecords = [];
let modalOpening = false;

if (!token || !user) {
    window.location.href = "login.html";
}

// ======================================
// LOGOUT
// ======================================
function logout() {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    window.location.href = "login.html";
}

// ======================================
// API REQUEST
// ======================================
async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            ...options.headers
        }
    });

    const data = await response.json();

    console.log("API URL:", url);
    console.log("API STATUS:", response.status);
    console.log("API RESPONSE:", data);

    if (!response.ok) {
        throw new Error(data.message || "Request failed");
    }

    return data;
}

// ======================================
// LOAD INVENTORY HISTORY
// ======================================
async function loadInventory() {
    const table = document.getElementById("inventoryTable");

    try {
        if (table) {
            table.innerHTML = `
                <tr>
                    <td colspan="9" style="text-align:center;">
                        Loading inventory...
                    </td>
                </tr>
            `;
        }

        const data = await apiRequest(`${API_URL}/history`);

        inventoryRecords = Array.isArray(data)
            ? data
            : data.inventory || [];

        displayInventory(inventoryRecords);

    } catch (error) {
        console.error("Inventory History Error:", error);

        if (table) {
            table.innerHTML = `
                <tr>
                    <td colspan="9" style="text-align:center;color:red;">
                        ${error.message}
                    </td>
                </tr>
            `;
        }
    }
}

// ======================================
// DISPLAY INVENTORY - SINGLE TABLE
// ======================================
function displayInventory(records) {
    const table = document.getElementById("inventoryTable");

    if (!table) {
        console.error("inventoryTable element not found");
        return;
    }

    table.innerHTML = "";

    if (!records || records.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="9" style="text-align:center;">
                    No inventory records found
                </td>
            </tr>
        `;
        return;
    }

    // Latest records first
    const sortedRecords = [...records].sort((a, b) => {
        return new Date(b.createdAt || b.date || 0) -
               new Date(a.createdAt || a.date || 0);
    });

    sortedRecords.forEach(item => {
        const row = document.createElement("tr");

        const dateValue = item.createdAt || item.date;

        const formattedDate = dateValue &&
            !isNaN(new Date(dateValue).getTime())
            ? new Date(dateValue).toLocaleDateString("en-GB")
            : "-";

        const values = [
            item.product?.name || "N/A",
            item.product?.productCode || "N/A",
            item.movementType || "-",
            item.quantity ?? "-",
            item.supplier?.supplierName || "-",
            item.customer?.customerName || item.customer?.name || "-",
            item.order?.orderNumber || "-",
            item.notes || "-",
            formattedDate
        ];

        values.forEach((value, index) => {
            const cell = document.createElement("td");

            if (index === 2) {
                const badge = document.createElement("span");

                badge.textContent = value;

                badge.style.display = "inline-block";
                badge.style.padding = "5px 12px";
                badge.style.borderRadius = "20px";
                badge.style.fontWeight = "600";
                badge.style.fontSize = "12px";

                if (value === "IN") {
                    badge.style.backgroundColor = "#dcfce7";
                    badge.style.color = "#15803d";
                } else if (value === "OUT") {
                    badge.style.backgroundColor = "#fee2e2";
                    badge.style.color = "#dc2626";
                }

                cell.appendChild(badge);
            } else {
                cell.textContent = value;
            }

            row.appendChild(cell);
        });

        table.appendChild(row);
    });
}

// ======================================
// SEARCH INVENTORY
// ======================================
const searchInput = document.getElementById("searchInventory");

if (searchInput) {
    searchInput.addEventListener("input", function () {
        const search = this.value.toLowerCase().trim();

        const filteredRecords = inventoryRecords.filter(item => {
            const searchableValues = [
                item.product?.name,
                item.product?.productCode,
                item.movementType,
                item.supplier?.supplierName,
                item.customer?.customerName,
                item.customer?.name,
                item.order?.orderNumber,
                item.notes,
                item.quantity
            ];

            return searchableValues.some(value =>
                String(value || "").toLowerCase().includes(search)
            );
        });

        displayInventory(filteredRecords);
    });
}

// ======================================
// LOAD PRODUCTS - ADMIN API
// ======================================
async function loadProducts() {
    const data = await apiRequest(
        `${PRODUCT_URL}/admin/list`
    );

    return Array.isArray(data)
        ? data
        : data.products || [];
}

// ======================================
// LOAD SUPPLIERS
// ======================================
async function loadSuppliers() {
    const data = await apiRequest(SUPPLIER_URL);

    return Array.isArray(data)
        ? data
        : data.suppliers || [];
}

// ======================================
// LOAD CONFIRMED ORDERS
// ======================================
async function loadConfirmedOrders() {
    const data = await apiRequest(
        `${ORDER_URL}/confirmed/list`
    );

    return Array.isArray(data)
        ? data
        : data.orders || [];
}

// ======================================
// CLOSE MODAL
// ======================================
function closeInventoryModal() {
    document.querySelector(".product-modal")?.remove();
    modalOpening = false;
}

// ======================================
// STOCK IN MODAL
// ======================================
async function openStockInModal() {
    if (modalOpening || document.querySelector(".product-modal")) {
        return;
    }

    modalOpening = true;

    try {
        const products = await loadProducts();
        const suppliers = await loadSuppliers();

        const modal = document.createElement("div");

        modal.className = "product-modal";

        modal.innerHTML = `
            <form id="stockInForm">

                <h2>Stock IN</h2>

                <div class="form-group">
                    <label>Product</label>

                    <select id="stockInProduct" required>
                        <option value="">Select Product</option>

                        ${products.map(p => `
                            <option value="${p._id}">
                                ${p.name} (${p.productCode})
                            </option>
                        `).join("")}

                    </select>
                </div>

                <div class="form-group">
                    <label>Supplier</label>

                    <select id="stockInSupplier" required>
                        <option value="">Select Supplier</option>

                        ${suppliers.map(s => `
                            <option value="${s._id}">
                                ${s.supplierName}
                            </option>
                        `).join("")}

                    </select>
                </div>

                <div class="form-group">
                    <label>Quantity</label>

                    <input
                        type="number"
                        id="stockInQuantity"
                        min="1"
                        step="1"
                        required
                    >
                </div>

                <div class="form-group">
                    <label>Notes</label>

                    <textarea id="stockInNotes"></textarea>
                </div>

                <button type="submit">Add Stock</button>

                <button
                    type="button"
                    onclick="closeInventoryModal()">
                    Cancel
                </button>

            </form>
        `;

        document.body.appendChild(modal);

        modalOpening = false;

        document.getElementById("stockInForm")
            .addEventListener("submit", submitStockIn);

    } catch (error) {
        modalOpening = false;

        alert("Unable to load Stock IN data: " + error.message);
    }
}

// ======================================
// SUBMIT STOCK IN
// ======================================
async function submitStockIn(event) {
    event.preventDefault();

    const form = event.target;

    const submitButton = form.querySelector(
        'button[type="submit"]'
    );

    const quantity = Number(
        document.getElementById("stockInQuantity").value
    );

    if (!Number.isInteger(quantity) || quantity < 1) {
        alert("Enter a valid whole number quantity");
        return;
    }

    const payload = {
        product: document.getElementById("stockInProduct").value,
        supplier: document.getElementById("stockInSupplier").value,
        quantity,
        notes: document.getElementById("stockInNotes").value
    };

    if (!payload.product || !payload.supplier) {
        alert("Please select Product and Supplier");
        return;
    }

    submitButton.disabled = true;

    try {
        const data = await apiRequest(
            `${API_URL}/stock-in`,
            {
                method: "POST",
                body: JSON.stringify(payload)
            }
        );

        closeInventoryModal();

        alert(
            `${data.message}\nAvailable Quantity: ${data.availableQuantity}`
        );

        await loadInventory();

    } catch (error) {
        alert(error.message);
        submitButton.disabled = false;
    }
}

// ======================================
// STOCK OUT MODAL
// ======================================
async function openStockOutModal() {
    if (modalOpening || document.querySelector(".product-modal")) {
        return;
    }

    modalOpening = true;

    try {
        const orders = await loadConfirmedOrders();

        const modal = document.createElement("div");

        modal.className = "product-modal";

        modal.innerHTML = `
            <form id="stockOutForm">

                <h2>Stock OUT</h2>

                <div class="form-group">
                    <label>Confirmed Order</label>

                    <select id="stockOutOrder" required>
                        <option value="">Select Confirmed Order</option>

                        ${orders.map(order => `
                            <option value="${order._id}">
                                ${order.orderNumber}
                            </option>
                        `).join("")}

                    </select>
                </div>

                <div id="orderDetails"></div>

                <div class="form-group">
                    <label>Product</label>

                    <select id="stockOutProduct" required disabled>
                        <option value="">Select Order First</option>
                    </select>
                </div>

                <div class="form-group">
                    <label>Quantity</label>

                    <input
                        type="number"
                        id="stockOutQuantity"
                        min="1"
                        step="1"
                        required
                    >
                </div>

                <div class="form-group">
                    <label>Notes</label>

                    <textarea id="stockOutNotes"></textarea>
                </div>

                <button type="submit">Remove Stock</button>

                <button
                    type="button"
                    onclick="closeInventoryModal()">
                    Cancel
                </button>

            </form>
        `;

        document.body.appendChild(modal);

        modalOpening = false;

        const orderSelect = document.getElementById("stockOutOrder");

        orderSelect.addEventListener("change", function () {
            const selectedOrder = orders.find(
                order => order._id === this.value
            );

            loadOrderDetails(selectedOrder);
        });

        document.getElementById("stockOutForm")
            .addEventListener("submit", submitStockOut);

    } catch (error) {
        modalOpening = false;

        alert("Unable to load confirmed orders: " + error.message);
    }
}

// ======================================
// LOAD SELECTED ORDER DETAILS
// ======================================
function loadOrderDetails(order) {
    const details = document.getElementById("orderDetails");

    const productSelect = document.getElementById("stockOutProduct");

    const quantityInput = document.getElementById("stockOutQuantity");

    details.innerHTML = "";

    productSelect.innerHTML = `
        <option value="">Select Product</option>
    `;

    productSelect.disabled = true;

    quantityInput.value = "";

    quantityInput.removeAttribute("max");

    if (!order) return;

    const customer = order.customer;

    details.innerHTML = `
        <p>
            <strong>Order ID:</strong> ${order.orderNumber}
        </p>

        <p>
            <strong>Customer:</strong>
            ${customer?.customerName || customer?.name || "N/A"}
        </p>

        <p>
            <strong>Email:</strong>
            ${customer?.email || "N/A"}
        </p>
    `;

    const products = (order.items || []).filter(i => i.remaining > 0);

    products.forEach(item => {
        const product = item.product;

        if (!product || !product._id) return;

        const option = document.createElement("option");

        option.value = product._id;

        option.textContent =
            `${item.productName || product.name} - Remaining: ${item.remaining} - Available: ${product.quantity}`;

        option.dataset.orderedQuantity = item.remaining;

        option.dataset.availableStock = product.quantity;

        productSelect.appendChild(option);
    });

    productSelect.disabled = false;

    productSelect.onchange = function () {
        const selectedOption = this.selectedOptions[0];

        quantityInput.value = "";

        quantityInput.removeAttribute("max");

        if (!selectedOption || !selectedOption.value) {
            return;
        }

        const orderedQuantity = Number(
            selectedOption.dataset.orderedQuantity
        );

        const availableStock = Number(
            selectedOption.dataset.availableStock
        );

        const maxQuantity = Math.min(
            orderedQuantity,
            availableStock
        );

        quantityInput.max = maxQuantity;

        quantityInput.value = maxQuantity;
    };
}

// ======================================
// SUBMIT STOCK OUT
// ======================================
async function submitStockOut(event) {
    event.preventDefault();

    const form = event.target;

    const submitButton = form.querySelector(
        'button[type="submit"]'
    );

    const orderId = document.getElementById("stockOutOrder").value;

    const product = document.getElementById("stockOutProduct").value;

    const quantity = Number(
        document.getElementById("stockOutQuantity").value
    );

    const selectedOption = document.getElementById("stockOutProduct")
        .selectedOptions[0];

    const orderedQuantity = Number(
        selectedOption?.dataset.orderedQuantity
    );

    const availableStock = Number(
        selectedOption?.dataset.availableStock
    );

    if (!orderId || !product) {
        alert("Please select an order and product");
        return;
    }

    if (
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > orderedQuantity ||
        quantity > availableStock
    ) {
        alert(
            "Enter a valid quantity within the ordered and available quantity"
        );
        return;
    }

    const payload = {
        product,
        order: orderId,
        quantity,
        notes: document.getElementById("stockOutNotes").value
    };

    submitButton.disabled = true;

    try {
        const data = await apiRequest(
            `${API_URL}/stock-out`,
            {
                method: "POST",
                body: JSON.stringify(payload)
            }
        );

        closeInventoryModal();

        alert(
            `${data.message}\nAvailable Quantity: ${data.availableQuantity}`
        );

        await loadInventory();

    } catch (error) {
        alert(error.message);
        submitButton.disabled = false;
    }
}

// ======================================
// INITIAL LOAD
// ======================================
document.addEventListener("DOMContentLoaded", loadInventory);
