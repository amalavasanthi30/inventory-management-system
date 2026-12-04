
const API_URL = "/api/suppliers";

const token = sessionStorage.getItem("token");
const user = JSON.parse(sessionStorage.getItem("user") || "null");

let suppliers = [];
let editingSupplierId = null;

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

    const responseText = await response.text();

    let data;

    try {
        data = JSON.parse(responseText);
    } catch (error) {
        console.error("Invalid server response:", responseText);
        throw new Error("Invalid server response from backend");
    }

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
    }

    return data;
}


// LOAD SUPPLIERS
async function loadSuppliers() {
    const table = document.getElementById("suppliersTable");

    try {
        table.innerHTML =
            "<tr><td colspan='5'>Loading suppliers...</td></tr>";

        suppliers = await apiRequest(API_URL);

        displaySuppliers(suppliers);

    } catch (error) {
        console.error("Supplier Error:", error);

        table.innerHTML = "";

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 5;
        cell.textContent = error.message;

        row.appendChild(cell);
        table.appendChild(row);
    }
}

// DISPLAY SUPPLIERS
function displaySuppliers(supplierList) {
    const table = document.getElementById("suppliersTable");
    table.innerHTML = "";

    if (supplierList.length === 0) {
        table.innerHTML =
            "<tr><td colspan='5'>No suppliers found</td></tr>";
        return;
    }

    supplierList.forEach(supplier => {
        const row = document.createElement("tr");

        const values = [
            supplier.supplierName,
            supplier.email,
            supplier.phone,
            supplier.address
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value || "N/A";
            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");

        if (user.role === "Admin") {
            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.textContent = "Edit";

            editButton.addEventListener("click", () => {
                openSupplierForm(supplier);
            });

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.textContent = "Delete";

            deleteButton.addEventListener("click", () => {
                deleteSupplier(supplier._id);
            });

            actionCell.append(editButton, deleteButton);
        } else {
            actionCell.textContent = "View only";
        }

        row.appendChild(actionCell);
        table.appendChild(row);
    });
}

// SEARCH SUPPLIERS
document.getElementById("searchSupplier").addEventListener("input", event => {
    const searchValue = event.target.value.toLowerCase();

    const filteredSuppliers = suppliers.filter(supplier =>
        (supplier.supplierName || "").toLowerCase().includes(searchValue) ||
        (supplier.contactPerson || "").toLowerCase().includes(searchValue) ||
        (supplier.email || "").toLowerCase().includes(searchValue) ||
        (supplier.phone || "").includes(searchValue)
    );

    displaySuppliers(filteredSuppliers);
});

// OPEN ADD OR EDIT FORM
function openSupplierForm(supplier = null) {
    editingSupplierId = supplier ? supplier._id : null;

    const oldModal = document.getElementById("supplierModal");

    if (oldModal) {
        oldModal.remove();
    }

    const modal = document.createElement("div");
    modal.id = "supplierModal";
    modal.className = "product-modal";

    const form = document.createElement("form");
    form.id = "supplierForm";

    const heading = document.createElement("h2");
    heading.textContent = supplier ? "Edit Supplier" : "Add New Supplier";
    form.appendChild(heading);

    const fields = [
        ["supplierName", "Supplier Name", "text"],
        ["contactPerson", "Contact Person", "text"],
        ["email", "Email Address", "email"],
        ["phone", "Phone Number", "tel"]
    ];

    fields.forEach(([name, labelText, type]) => {
        const group = document.createElement("div");
        group.className = "form-group";

        const label = document.createElement("label");
        label.textContent = labelText;

        const input = document.createElement("input");
        input.type = type;
        input.name = name;
        input.required = true;

        if (name === "phone") {
            input.maxLength = 10;
            input.pattern = "[0-9]{10}";
            input.placeholder = "Enter 10-digit phone number";
        }

        input.value = supplier ? supplier[name] || "" : "";

        group.append(label, input);
        form.appendChild(group);
    });

    const addressGroup = document.createElement("div");
    addressGroup.className = "form-group";

    const addressLabel = document.createElement("label");
    addressLabel.textContent = "Address";

    const addressInput = document.createElement("textarea");
    addressInput.name = "address";
    addressInput.required = true;
    addressInput.minLength = 5;
    addressInput.value = supplier ? supplier.address || "" : "";

    addressGroup.append(addressLabel, addressInput);
    form.appendChild(addressGroup);

    const saveButton = document.createElement("button");
    saveButton.type = "submit";
    saveButton.textContent = supplier ? "Update Supplier" : "Save Supplier";

    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.textContent = "Cancel";

    cancelButton.addEventListener("click", () => modal.remove());

    form.append(saveButton, cancelButton);
    modal.appendChild(form);
    document.body.appendChild(modal);

    form.addEventListener("submit", saveSupplier);
}

// SAVE OR UPDATE SUPPLIER
async function saveSupplier(event) {
    event.preventDefault();

    const form = event.target;
    const formData = new FormData(form);

    const supplierData = {
        supplierName: formData.get("supplierName").trim(),
        contactPerson: formData.get("contactPerson").trim(),
        email: formData.get("email").trim().toLowerCase(),
        phone: formData.get("phone").trim(),
        address: formData.get("address").trim()
    };

    const saveButton = form.querySelector("button[type='submit']");
    saveButton.disabled = true;

    try {
        const url = editingSupplierId
            ? `${API_URL}/${editingSupplierId}`
            : API_URL;

        const method = editingSupplierId ? "PATCH" : "POST";

        const data = await apiRequest(url, {
            method,
            body: JSON.stringify(supplierData)
        });

        alert(data.message || "Supplier saved successfully!");

        document.getElementById("supplierModal").remove();

        await loadSuppliers();

    } catch (error) {
        alert(error.message);
        saveButton.disabled = false;
    }
}

// DELETE SUPPLIER
async function deleteSupplier(id) {
    const confirmed = confirm(
        "Are you sure you want to delete this supplier?"
    );

    if (!confirmed) return;

    try {
        const data = await apiRequest(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        alert(data.message || "Supplier deleted successfully!");

        await loadSuppliers();

    } catch (error) {
        alert(error.message);
    }
}

// ADD SUPPLIER BUTTON
const addSupplierBtn = document.getElementById("addSupplierBtn");

if (addSupplierBtn) {
    if (user?.role !== "Admin") {
        addSupplierBtn.style.display = "none";
    } else {
        addSupplierBtn.addEventListener("click", () => {
            openSupplierForm();
        });
    }
}

// START
if (token && user) {
    loadSuppliers();
}
