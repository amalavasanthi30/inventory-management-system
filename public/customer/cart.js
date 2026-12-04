const cartItemsContainer = document.getElementById("cartItemsContainer");
const cartItemCount = document.getElementById("cartItemCount");
const cartTotal = document.getElementById("cartTotal");
const checkoutBtn = document.getElementById("checkoutBtn");

let cart = JSON.parse(localStorage.getItem("customerCart") || "[]");

function renderCart() {
    cartItemsContainer.innerHTML = "";

    if (cart.length === 0) {
        cartItemsContainer.innerHTML = `
            <div class="empty-cart">
                <span>🛒</span>
                <h3>Your Cart is Empty</h3>
                <p>Add products from the Products page.</p>
                <a href="/customer/product.html">Explore Products</a>
            </div>
        `;

        cartItemCount.textContent = "0 Items";
        cartTotal.textContent = "₹0.00";
        checkoutBtn.disabled = true;
        return;
    }

    let total = 0;
    let count = 0;

    cart.forEach(item => {
        const price = Number(item.price) || 0;
        const quantity = Number(item.quantity) || 0;

        total += price * quantity;
        count += quantity;

        cartItemsContainer.innerHTML += `
            <div class="cart-item">
                <div class="cart-product-info">
                    <img src="${item.image || ''}"
                         class="cart-product-image"
                         alt="${item.name}">

                    <div class="cart-product-details">
                        <h3>${item.name}</h3>
                        <p>₹${price.toFixed(2)}</p>
                    </div>
                </div>

                <div class="cart-quantity">
                    <button class="quantity-btn"
                        data-action="decrease"
                        data-id="${item.id}">−</button>

                    <span>${quantity}</span>

                    <button class="quantity-btn"
                        data-action="increase"
                        data-id="${item.id}">+</button>
                </div>

                <strong class="cart-item-total">
                    ₹${(price * quantity).toFixed(2)}
                </strong>

                <button class="remove-cart-item"
                    data-action="remove"
                    data-id="${item.id}">
                    Remove
                </button>
            </div>
        `;
    });

    cartItemCount.textContent = `${count} Items`;
    cartTotal.textContent = `₹${total.toFixed(2)}`;
    checkoutBtn.disabled = false;
}

// INCREASE / DECREASE / REMOVE
cartItemsContainer.addEventListener("click", function(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    const item = cart.find(
        product => String(product.id) === String(id)
    );

    if (!item) return;

    if (action === "increase") {
        if (item.quantity < item.availableQuantity) {
            item.quantity++;
        } else {
            alert("Available stock limit reached.");
        }
    }

    if (action === "decrease") {
        item.quantity--;

        if (item.quantity <= 0) {
            cart = cart.filter(
                product => String(product.id) !== String(id)
            );
        }
    }

    if (action === "remove") {
        cart = cart.filter(
            product => String(product.id) !== String(id)
        );
    }

    localStorage.setItem("customerCart", JSON.stringify(cart));
    renderCart();
});

// Customer details are saved as JSON in the "customer" key at login
function getCustomerId() {
    try {
        const customer = JSON.parse(localStorage.getItem("customer") || "{}");
        return customer.id || customer._id || null;
    } catch (error) {
        return null;
    }
}

// PROCEED TO CHECKOUT
checkoutBtn.addEventListener("click", async function() {
    if (cart.length === 0) {
        alert("Your cart is empty");
        return;
    }

    const customerId = getCustomerId();

    if (!customerId) {
        alert("Customer ID not found. Please login again.");
        return;
    }

    try {
        checkoutBtn.disabled = true;
        checkoutBtn.textContent = "Processing...";

        const response = await fetch("/api/orders", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                customer: customerId,
                items: cart.map(item => ({
                    product: item.id,
                    quantity: item.quantity
                }))
            })
        });

        const data = await response.json();

        if (!response.ok) {
            // shows the real reason too (server sends it in data.error)
            throw new Error(data.error ? `${data.message}: ${data.error}` : (data.message || "Order failed"));
        }

        alert("Order placed successfully! Order ID: " + data.order.orderNumber);

        // Clear cart only after successful order creation.
        cart = [];
        localStorage.removeItem("customerCart");

        window.location.href = "/customer/orders.html";

    } catch (error) {
        console.error("Checkout Error:", error);
        alert(error.message);

    } finally {
        checkoutBtn.disabled = cart.length === 0;
        checkoutBtn.textContent = "Proceed to Checkout";
    }
});

renderCart();