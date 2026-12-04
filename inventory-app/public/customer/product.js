
document.addEventListener("DOMContentLoaded", function () {

    // Customer authentication
    const token = localStorage.getItem("customerToken");

    if (!token) {
        window.location.href = "/login.html";
        return;
    }

    let allProducts = [];

    // Product HTML elements
    const productContainer = document.getElementById("productContainer");
    const productCount = document.getElementById("productCount");
    const searchInput = document.getElementById("productSearch");
    const categoryFilter = document.getElementById("categoryFilter");
    const searchButton = document.getElementById("searchProductBtn");

    // Load existing cart
    let cart = JSON.parse(localStorage.getItem("customerCart") || "[]");

    // Save cart
    function saveCart() {
        localStorage.setItem("customerCart", JSON.stringify(cart));
    }

    // Load products
    async function loadProducts() {

        try {

            productContainer.innerHTML = "<p>Loading products...</p>";

            const response = await fetch("/api/products", {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to load products");
            }

            allProducts = Array.isArray(data)
                ? data
                : data.products || data.data || [];

            loadCategories();
            displayProducts(allProducts);

        } catch (error) {

            console.error("Product Loading Error:", error);

            productContainer.innerHTML =
                "<p>Unable to load products. Please try again.</p>";

            productCount.textContent = "Products unavailable";
        }
    }

    // Load categories
    function loadCategories() {

        const categories = [
            ...new Set(
                allProducts.map(product => product.category).filter(Boolean)
            )
        ];

        categoryFilter.innerHTML =
            '<option value="">All Categories</option>';

        categories.forEach(category => {

            const option = document.createElement("option");
            option.value = category;
            option.textContent = category;

            categoryFilter.appendChild(option);
        });
    }

    // Get product ID
    function getProductId(product) {
        return String(product._id || product.id || product.productCode);
    }

    // Escape HTML
    function escapeHTML(value) {

        return String(value).replace(/[&<>"']/g, function (character) {

            const characters = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            };

            return characters[character];
        });
    }

    // Display products
    function displayProducts(products) {

        productContainer.innerHTML = "";

        productCount.textContent = `Showing ${products.length} products`;

        if (products.length === 0) {
            productContainer.innerHTML = "<p>No products found.</p>";
            return;
        }

        products.forEach(product => {

            const productId = getProductId(product);
            const quantity = Number(product.quantity || 0);
            const price = Number(product.price || 0);

            const imageHTML = product.image
                ? `<img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}">`
                : `<div class="product-no-image">📦</div>`;

            const card = document.createElement("div");
            card.className = "product-card";

            card.innerHTML = `
                <div class="product-image">
                    ${imageHTML}
                </div>

                <div class="product-details">

                    <h3>${escapeHTML(product.name || "Unnamed Product")}</h3>

                    <p class="product-category">
                        ${escapeHTML(product.category || "General")}
                    </p>

                    <p class="product-code">
                        Product Code: ${escapeHTML(product.productCode || "N/A")}
                    </p>

                    <h4 class="product-price">
                        ₹${price.toFixed(2)}
                    </h4>

                    <p class="product-stock">
                        ${quantity > 0
                            ? `✓ In Stock (${quantity})`
                            : "✕ Out of Stock"}
                    </p>

                    <p class="product-description">
                        ${escapeHTML(product.description || "")}
                    </p>

                    <button
                        type="button"
                        class="add-to-cart-btn"
                        data-product-id="${escapeHTML(productId)}"
                        ${quantity <= 0 ? "disabled" : ""}
                    >
                        ${quantity > 0 ? "🛒 Add to Cart" : "Out of Stock"}
                    </button>

                </div>
            `;

            productContainer.appendChild(card);
        });
    }

    // Add product to cart
    function addToCart(productId) {

        const product = allProducts.find(
            item => getProductId(item) === productId
        );

        if (!product) return;

        const availableQuantity = Number(product.quantity || 0);

        if (availableQuantity <= 0) {
            alert("This product is out of stock.");
            return;
        }

        const existingItem = cart.find(item => item.id === productId);

        if (existingItem) {

            if (existingItem.quantity >= availableQuantity) {
                alert("Available stock limit reached.");
                return;
            }

            existingItem.quantity++;

        } else {

            cart.push({
                id: productId,
                name: product.name,
                price: Number(product.price || 0),
                image: product.image || "",
                productCode: product.productCode || "",
                availableQuantity: availableQuantity,
                quantity: 1
            });
        }

        saveCart();

        alert("Product added to cart!");
    }

    // Add to Cart button event
    productContainer.addEventListener("click", function (event) {

        const button = event.target.closest(".add-to-cart-btn");

        if (!button) return;

        addToCart(button.dataset.productId);
    });

    // Search and category filter
    function searchProducts() {

        const searchText = searchInput.value.trim().toLowerCase();
        const selectedCategory = categoryFilter.value;

        const filteredProducts = allProducts.filter(product => {

            const name = (product.name || "").toLowerCase();
            const code = (product.productCode || "").toLowerCase();
            const category = product.category || "";

            const matchesSearch =
                name.includes(searchText) || code.includes(searchText);

            const matchesCategory =
                !selectedCategory || category === selectedCategory;

            return matchesSearch && matchesCategory;
        });

        displayProducts(filteredProducts);
    }

    // Search events
    searchButton.addEventListener("click", searchProducts);
    searchInput.addEventListener("input", searchProducts);
    categoryFilter.addEventListener("change", searchProducts);

    // Initial loading
    loadProducts();

});
