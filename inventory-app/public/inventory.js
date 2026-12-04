
const API_URL = "/api/inventory";
const PRODUCT_URL = "/api/products";
const SUPPLIER_URL = "/api/suppliers";

const token = sessionStorage.getItem("token");
const user = JSON.parse(sessionStorage.getItem("user") || "null");

let inventoryRecords = [];
let modalOpening = false;

if (!token || !user) {
    window.location.href = "login.html";
}

function logout() {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    window.location.href = "login.html";
}

// API REQUEST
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

    if (!response.ok) {
        throw new Error(data.message || "Request failed");
    }

    return data;
}

// LOAD INVENTORY HISTORY
async function loadInventory() {
    try {
        const data = await apiRequest(`${API_URL}/history`);
        inventoryRecords = data.inventory || [];
        displayInventory(inventoryRecords);
    } catch (error) {
        alert(error.message);
    }
}

// DISPLAY INVENTORY HISTORY
function displayInventory(records) {
    const table = document.getElementById("inventoryTable");
    table.innerHTML = "";

    if (!records.length) {
        table.innerHTML = `
            <tr>
                <td colspan="7">No inventory records found</td>
            </tr>
        `;
        return;
    }

    records.forEach(item => {
        const row = document.createElement("tr");

        const values = [
            item.product?.name || "N/A",
            item.product?.productCode || "N/A",
            item.movementType,
            item.quantity,
            item.supplier?.supplierName || "N/A",
            item.notes || "-",
            new Date(item.movementDate).toLocaleString()
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        table.appendChild(row);
    });
}

// SEARCH INVENTORY
document.getElementById("searchInventory").addEventListener("input", function () {
    const search = this.value.toLowerCase();

    const filteredRecords = inventoryRecords.filter(item =>
        item.product?.name?.toLowerCase().includes(search) ||
        item.product?.productCode?.toLowerCase().includes(search) ||
        item.movementType?.toLowerCase().includes(search) ||
        item.supplier?.supplierName?.toLowerCase().includes(search)
    );

    displayInventory(filteredRecords);
});

// LOAD PRODUCTS
async function loadProducts() {
    const data = await apiRequest(PRODUCT_URL);
    return Array.isArray(data) ? data : data.products || [];
}

// LOAD SUPPLIERS
async function loadSuppliers() {
    const data = await apiRequest(SUPPLIER_URL);
    return Array.isArray(data) ? data : data.suppliers || [];
}

// CLOSE MODAL
function closeInventoryModal() {
    document.querySelector(".product-modal")?.remove();
    modalOpening = false;
}

// STOCK IN MODAL
async function openStockInModal() {
    if (modalOpening || document.querySelector(".product-modal")) return;

    modalOpening = true;

    try {
        const [products, suppliers] = await Promise.all([
            loadProducts(),
            loadSuppliers()
        ]);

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
                    <input type="number"
                        id="stockInQuantity"
                        min="1"
                        step="1"
                        required>
                </div>

                <div class="form-group">
                    <label>Notes</label>
                    <textarea id="stockInNotes"></textarea>
                </div>

                <button type="submit">Add Stock</button>

                <button type="button" onclick="closeInventoryModal()">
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
        alert(error.message);
    }
}

// SUBMIT STOCK IN
async function submitStockIn(event) {
    event.preventDefault();

    const form = event.target;
    const submitButton = form.querySelector('button[type="submit"]');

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

    submitButton.disabled = true;

    try {
        const data = await apiRequest(`${API_URL}/stock-in`, {
            method: "POST",
            body: JSON.stringify(payload)
        });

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

// STOCK OUT MODAL
async function openStockOutModal() {
    if (modalOpening || document.querySelector(".product-modal")) return;

    modalOpening = true;

    try {
        const products = await loadProducts();

        const modal = document.createElement("div");
        modal.className = "product-modal";

        modal.innerHTML = `
            <form id="stockOutForm">
                <h2>Stock OUT</h2>

                <div class="form-group">
                    <label>Product</label>
                    <select id="stockOutProduct" required>
                        <option value="">Select Product</option>
                        ${products.map(p => `
                            <option value="${p._id}">
                                ${p.name} (${p.productCode}) - Stock: ${p.quantity}
                            </option>
                        `).join("")}
                    </select>
                </div>

                <div class="form-group">
                    <label>Quantity</label>
                    <input type="number"
                        id="stockOutQuantity"
                        min="1"
                        step="1"
                        required>
                </div>

                <div class="form-group">
                    <label>Notes</label>
                    <textarea id="stockOutNotes"></textarea>
                </div>

                <button type="submit">Remove Stock</button>

                <button type="button" onclick="closeInventoryModal()">
                    Cancel
                </button>
            </form>
        `;

        document.body.appendChild(modal);
        modalOpening = false;

        document.getElementById("stockOutForm")
            .addEventListener("submit", submitStockOut);

    } catch (error) {
        modalOpening = false;
        alert(error.message);
    }
}

// SUBMIT STOCK OUT
async function submitStockOut(event) {
    event.preventDefault();

    const form = event.target;
    const submitButton = form.querySelector('button[type="submit"]');

    const quantity = Number(
        document.getElementById("stockOutQuantity").value
    );

    if (!Number.isInteger(quantity) || quantity < 1) {
        alert("Enter a valid whole number quantity");
        return;
    }

    const payload = {
        product: document.getElementById("stockOutProduct").value,
        quantity,
        notes: document.getElementById("stockOutNotes").value
    };

    submitButton.disabled = true;

    try {
        const data = await apiRequest(`${API_URL}/stock-out`, {
            method: "POST",
            body: JSON.stringify(payload)
        });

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

// INITIAL LOAD
loadInventory();
