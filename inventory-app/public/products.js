
const API_URL = "/api/products";

const token = sessionStorage.getItem("token");
const user = JSON.parse(sessionStorage.getItem("user") || "null");

let products = [];
let editingProductId = null;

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
    const isFormData = options.body instanceof FormData;

    const headers = {
        Authorization: `Bearer ${token}`,
        ...options.headers
    };

    // Do not set Content-Type manually for FormData.
    if (!isFormData && options.body) {
        headers["Content-Type"] = "application/json";
    }

    const response = await fetch(url, {
        ...options,
        headers
    });

    const responseText = await response.text();

    let data;

    try {
        data = JSON.parse(responseText);
    } catch (error) {
        console.error("Invalid server response:", responseText);

        throw new Error(
            `Server returned HTML instead of JSON. Status: ${response.status}. Check the backend terminal.`
        );
    }

    if (!response.ok) {
        throw new Error(data.message || "API request failed");
    }

    return data;
}

// LOAD PRODUCTS
async function loadProducts() {
    const table = document.getElementById("productsTable");

    table.innerHTML = `
        <tr>
            <td colspan="7">Loading products...</td>
        </tr>
    `;

    try {
        const data = await apiRequest(API_URL);

        products = Array.isArray(data)
            ? data
            : data.products || [];

        displayProducts(products);

    } catch (error) {
        console.error("Load products error:", error);

        table.innerHTML = `
            <tr>
                <td colspan="7">${error.message}</td>
            </tr>
        `;
    }
}

// DISPLAY PRODUCTS
function displayProducts(productList) {
    const table = document.getElementById("productsTable");

    table.innerHTML = "";

    if (!productList.length) {
        table.innerHTML = `
            <tr>
                <td colspan="7">No products found</td>
            </tr>
        `;
        return;
    }

    productList.forEach(product => {
        const row = document.createElement("tr");

        // IMAGE
        const imageCell = document.createElement("td");

        if (product.image) {
            const image = document.createElement("img");

            image.src = product.image;
            image.alt = product.name;
            image.style.width = "55px";
            image.style.height = "55px";
            image.style.objectFit = "cover";
            image.style.borderRadius = "8px";

            image.onerror = () => {
                imageCell.textContent = "No image";
            };

            imageCell.appendChild(image);
        } else {
            imageCell.textContent = "No image";
        }

        row.appendChild(imageCell);

        // PRODUCT DETAILS
        const nameCell = document.createElement("td");
        nameCell.textContent = product.name || "";
        row.appendChild(nameCell);

        const codeCell = document.createElement("td");
        codeCell.textContent = product.productCode || "";
        row.appendChild(codeCell);

        const categoryCell = document.createElement("td");
        categoryCell.textContent = product.category || "";
        row.appendChild(categoryCell);

        const priceCell = document.createElement("td");
        priceCell.textContent = `₹${product.price}`;
        row.appendChild(priceCell);

        const quantityCell = document.createElement("td");
        quantityCell.textContent = product.quantity;
        row.appendChild(quantityCell);

        // ACTIONS
        const actionCell = document.createElement("td");

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.onclick = () => openProductForm(product);

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.onclick = () => deleteProduct(product._id);

        actionCell.appendChild(editButton);
        actionCell.appendChild(deleteButton);

        row.appendChild(actionCell);

        table.appendChild(row);
    });
}

// SEARCH PRODUCTS
document.getElementById("searchProduct").addEventListener("input", function () {
    const searchValue = this.value.toLowerCase();

    const filteredProducts = products.filter(product =>
        product.name.toLowerCase().includes(searchValue) ||
        product.productCode.toLowerCase().includes(searchValue) ||
        product.category.toLowerCase().includes(searchValue)
    );

    displayProducts(filteredProducts);
});

// OPEN PRODUCT FORM
function openProductForm(product = null) {
    editingProductId = product ? product._id : null;

    const oldForm = document.getElementById("productFormContainer");

    if (oldForm) oldForm.remove();

    const container = document.createElement("div");
    container.id = "productFormContainer";

    container.innerHTML = `
        <div class="product-modal">
            <h2>${product ? "Edit Product" : "Add Product"}</h2>

            <form id="productForm">

                <label>Product Name</label>
                <input type="text" name="name"
                    value="${product?.name || ""}" required>

                <label>Product Code</label>
                <input type="text" name="productCode"
                    value="${product?.productCode || ""}" required>

                <label>Category</label>
                <input type="text" name="category"
                    value="${product?.category || ""}" required>

                <label>Price</label>
                <input type="number" name="price"
                    value="${product?.price ?? ""}" min="0" required>

                <label>Quantity</label>
                <input type="number" name="quantity"
                    value="${product?.quantity ?? ""}" min="0" required>

                <label>Reorder Level</label>
                <input type="number" name="reorderLevel"
                    value="${product?.reorderLevel ?? 10}" min="0" required>

                <label>Description</label>
                <textarea name="description">${product?.description || ""}</textarea>

                <label>Product Image</label>
                <input
                    type="file"
                    name="image"
                    id="productImage"
                    accept="image/jpeg,image/png,image/webp"
                    ${product ? "" : "required"}
                >

                <div>
                    <img
                        id="imagePreview"
                        src="${product?.image || ""}"
                        style="
                            width:120px;
                            height:120px;
                            object-fit:cover;
                            margin-top:10px;
                            border-radius:8px;
                            ${product?.image ? "" : "display:none;"}
                        "
                        alt="Product preview"
                    >
                </div>

                <button type="submit">
                    ${product ? "Update Product" : "Save Product"}
                </button>

                <button type="button" id="cancelProduct">
                    Cancel
                </button>

            </form>
        </div>
    `;

    document.body.appendChild(container);

    const imageInput = document.getElementById("productImage");
    const preview = document.getElementById("imagePreview");

    // IMAGE PREVIEW
    imageInput.addEventListener("change", function () {
        const file = this.files[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            alert("Only JPG, PNG and WEBP images are allowed.");
            this.value = "";
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            alert("Image size must be less than 2 MB.");
            this.value = "";
            return;
        }

        preview.src = URL.createObjectURL(file);
        preview.style.display = "block";
    });

    // SAVE PRODUCT
    document.getElementById("productForm")
        .addEventListener("submit", saveProduct);

    // CANCEL
    document.getElementById("cancelProduct")
        .addEventListener("click", () => {
            container.remove();
            editingProductId = null;
        });
}

// SAVE PRODUCT
async function saveProduct(event) {
    event.preventDefault();

    const form = event.target;
    const formData = new FormData(form);

    const imageFile = formData.get("image");

    if (!editingProductId && (!imageFile || !imageFile.size)) {
        alert("Please select a product image.");
        return;
    }

    try {
        const url = editingProductId
            ? `${API_URL}/${editingProductId}`
            : API_URL;

        const method = editingProductId ? "PUT" : "POST";

        const result = await apiRequest(url, {
            method,
            body: formData
        });

        alert(result.message || "Product saved successfully!");

        document.getElementById("productFormContainer").remove();

        editingProductId = null;

        await loadProducts();

    } catch (error) {
        console.error("Save product error:", error);
        alert(error.message);
    }
}

// DELETE PRODUCT
async function deleteProduct(id) {
    if (!confirm("Are you sure you want to delete this product?")) {
        return;
    }

    try {
        const result = await apiRequest(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        alert(result.message || "Product deleted successfully!");

        await loadProducts();

    } catch (error) {
        console.error("Delete product error:", error);
        alert(error.message);
    }
}

// ADD PRODUCT BUTTON
document.getElementById("addProductBtn")
    .addEventListener("click", () => openProductForm());

// INITIAL LOAD
loadProducts();
