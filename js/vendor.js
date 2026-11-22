
document.addEventListener("DOMContentLoaded", function () {

    const DEFAULT_IMAGE =
        "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=700&q=85";

    function readArray(key) {
        try {
            const value = JSON.parse(localStorage.getItem(key));
            return Array.isArray(value) ? value : [];
        } catch {
            return [];
        }
    }

    function saveArray(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[char]));
    }

    function safeImage(url) {
        try {
            const parsed = new URL(url);
            return ["https:", "http:"].includes(parsed.protocol)
                ? escapeHTML(parsed.href)
                : DEFAULT_IMAGE;
        } catch {
            return DEFAULT_IMAGE;
        }
    }

    // The vendor name must match the name used in passenger orders.
    let registeredVendor = null;

    try {
        registeredVendor = JSON.parse(
            localStorage.getItem("wayfoodVendor") || "null"
        );
    } catch {
        registeredVendor = null;
    }

    const vendorName =
        registeredVendor?.businessName ||
        registeredVendor?.vendorName ||
        registeredVendor?.name ||
        "Railway Kitchen";

    document.getElementById("vendorName").textContent = vendorName;
    document.getElementById("welcomeVendor").textContent = vendorName;
    document.querySelector(".vendor-avatar").textContent =
        vendorName.charAt(0).toUpperCase();

    const menuKey = "railbiteMenu:" + vendorName;
    const hygieneKey = "railbiteHygiene:" + vendorName;

    let menu = readArray(menuKey);
    let hygieneChecks = readArray(hygieneKey);

    // Default demo menu for a new vendor
    if (menu.length === 0 && localStorage.getItem(menuKey) === null) {
        menu = [
            {
                id: 1,
                name: "Veg Thali",
                category: "Meals",
                price: 120,
                image: DEFAULT_IMAGE,
                available: true
            },
            {
                id: 2,
                name: "Hot Coffee",
                category: "Drinks",
                price: 60,
                image: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=700&q=85",
                available: true
            }
        ];
        saveArray(menuKey, menu);
    }

    function getVendorOrders() {
        return readArray("railbiteOrders").filter(order =>
            order.vendor === vendorName
        );
    }

    function showPage(pageId) {
        document.querySelectorAll(".vendor-page").forEach(page => {
            page.classList.toggle("active", page.id === pageId);
        });

        document.querySelectorAll(".vendor-nav-item").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.page === pageId
            );
        });

        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    document.querySelectorAll("[data-page]").forEach(button => {
        button.addEventListener("click", () => {
            showPage(button.dataset.page);
        });
    });

    document.querySelectorAll("[data-open]").forEach(button => {
        button.addEventListener("click", () => {
            showPage(button.dataset.open);
        });
    });

    function renderMenu() {
        document.getElementById("menuCount").textContent = menu.length;

        document.getElementById("vendorMenuList").innerHTML =
            menu.length
                ? menu.map(item => `
                    <article class="vendor-food-card">
                        <img src="${safeImage(item.image)}"
                            alt="${escapeHTML(item.name)}">
                        <div class="vendor-food-info">
                            <span class="vendor-eyebrow">
                                ${escapeHTML(item.category)}
                            </span>
                            <h3>${escapeHTML(item.name)}</h3>
                            <p>
                                ${item.available ? "Available" : "Unavailable"}
                            </p>
                            <div class="vendor-food-actions">
                                <strong>₹${Number(item.price) || 0}</strong>
                                <button data-toggle="${escapeHTML(item.id)}">
                                    ${item.available ? "Mark unavailable" : "Make available"}
                                </button>
                            </div>
                        </div>
                    </article>
                `).join("")
                : '<p class="vendor-empty">No menu items yet.</p>';
    }

    function renderOrders() {
        const orders = getVendorOrders();

        const pending = orders.filter(order =>
            order.status !== "Completed" &&
            order.status !== "Cancelled"
        );

        const completed = orders.filter(order =>
            order.status === "Completed"
        );

        document.getElementById("orderCount").textContent =
            pending.length;

        document.getElementById("completedCount").textContent =
            completed.length;

        const orderMarkup = orders.length
            ? [...orders].reverse().map(order => `
                <div class="vendor-record">
                    <div>
                        <strong>${escapeHTML(order.food)}</strong>
                        <small>
                            Order #${escapeHTML(order.id)} ·
                            ${escapeHTML(order.date)}
                        </small>
                        <small>₹${Number(order.price) || 0}</small>
                    </div>
                    <div class="vendor-order-actions">
                        <select data-status="${escapeHTML(order.id)}">
                            ${[
                                "Placed (demo)",
                                "Preparing",
                                "Ready",
                                "Completed",
                                "Cancelled"
                            ].map(status => `
                                <option value="${status}"
                                    ${order.status === status ? "selected" : ""}>
                                    ${status}
                                </option>
                            `).join("")}
                        </select>
                        <button data-save-status="${escapeHTML(order.id)}">
                            Update
                        </button>
                    </div>
                </div>
            `).join("")
            : '<p class="vendor-empty">No incoming orders yet.</p>';

        document.getElementById("vendorOrdersList").innerHTML =
            orderMarkup;

        document.getElementById("recentVendorOrders").innerHTML =
            orders.length
                ? [...orders].reverse().slice(0, 3).map(order => `
                    <div class="vendor-record">
                        <div>
                            <strong>${escapeHTML(order.food)}</strong>
                            <small>${escapeHTML(order.date)}</small>
                        </div>
                        <span>${escapeHTML(order.status)}</span>
                    </div>
                `).join("")
                : '<p class="vendor-empty">No recent orders yet.</p>';
    }

    function renderHygiene() {
        document.getElementById("checkCount").textContent =
            hygieneChecks.length;

        document.getElementById("hygieneHistory").innerHTML =
            hygieneChecks.length
                ? [...hygieneChecks].reverse().map(check => `
                    <div class="vendor-record">
                        <div>
                            <strong>${escapeHTML(check.date)}</strong>
                            <small>
                                ${check.completed} of 5 checks marked complete
                            </small>
                            <small>${escapeHTML(check.notes)}</small>
                        </div>
                        <span>Self-reported</span>
                    </div>
                `).join("")
                : '<p class="vendor-empty">No hygiene checks recorded yet.</p>';
    }

    function renderFeedback() {
        const reviews = readArray("railbiteReviews").filter(item =>
            item.vendor === vendorName
        );

        const complaints = readArray("railbiteComplaints").filter(item =>
            item.vendor === vendorName
        );

        document.getElementById("vendorReviews").innerHTML =
            reviews.length
                ? [...reviews].reverse().map(review => `
                    <div class="vendor-record">
                        <div>
                            <strong>${"★".repeat(
                                Math.max(1, Math.min(5, Number(review.rating) || 1))
                            )}</strong>
                            <small>${escapeHTML(review.text)}</small>
                        </div>
                    </div>
                `).join("")
                : '<p class="vendor-empty">No reviews yet.</p>';

        document.getElementById("vendorComplaints").innerHTML =
            complaints.length
                ? [...complaints].reverse().map(complaint => `
                    <div class="vendor-record">
                        <div>
                            <strong>${escapeHTML(complaint.type)}</strong>
                            <small>${escapeHTML(complaint.text)}</small>
                        </div>
                        <span>${escapeHTML(complaint.status)}</span>
                    </div>
                `).join("")
                : '<p class="vendor-empty">No complaints yet.</p>';
    }

    // Add food
    document.getElementById("addFoodForm").addEventListener(
        "submit",
        function (event) {
            event.preventDefault();

            const name = document.getElementById("foodName")
                .value.trim();

            const category = document.getElementById("foodCategory").value;
            const price = Number(
                document.getElementById("foodPrice").value
            );

            const image = document.getElementById("foodImage")
                .value.trim() || DEFAULT_IMAGE;

            if (!name || !Number.isFinite(price) ||
                price <= 0 || price > 10000) {
                alert("Enter a valid food name and price.");
                return;
            }

            menu.push({
                id: Date.now(),
                name,
                category,
                price,
                image,
                available: true
            });

            saveArray(menuKey, menu);
            renderMenu();
            this.reset();

            alert("Food item added to your demo menu!");
        }
    );

    // Toggle menu availability
    document.getElementById("vendorMenuList").addEventListener(
        "click",
        function (event) {
            const button = event.target.closest("[data-toggle]");
            if (!button) return;

            const item = menu.find(food =>
                String(food.id) === button.dataset.toggle
            );

            if (!item) return;

            item.available = !item.available;
            saveArray(menuKey, menu);
            renderMenu();
        }
    );

    // Update order status
    document.getElementById("vendorOrdersList").addEventListener(
        "click",
        function (event) {
            const button = event.target.closest("[data-save-status]");
            if (!button) return;

            const orderId = button.dataset.saveStatus;
            const selector = [...document.querySelectorAll("[data-status]")]
                .find(element => element.dataset.status === orderId);

            if (!selector) return;

            const allOrders = readArray("railbiteOrders");
            const order = allOrders.find(item =>
                String(item.id) === orderId &&
                item.vendor === vendorName
            );

            if (!order) return;

            order.status = selector.value;
            saveArray("railbiteOrders", allOrders);
            renderOrders();

            alert("Order status updated!");
        }
    );

    // Save hygiene checklist
    document.getElementById("hygieneForm").addEventListener(
        "submit",
        function (event) {
            event.preventDefault();

            const checked = [
                ...document.querySelectorAll(
                    'input[name="hygiene"]:checked'
                )
            ].map(input => input.value);

            hygieneChecks.push({
                id: Date.now(),
                date: new Date().toLocaleString("en-IN"),
                completed: checked.length,
                checks: checked,
                notes: document.getElementById("hygieneNotes")
                    .value.trim()
            });

            saveArray(hygieneKey, hygieneChecks);
            renderHygiene();
            this.reset();

            alert("Daily hygiene check saved!");
        }
    );

    document.getElementById("logoutBtn").addEventListener(
        "click",
        function () {
            // Demo navigation; not a secure authentication logout.
            window.location.href = "login.html";
        }
    );

    // Refresh data when returning to this browser tab
    window.addEventListener("focus", function () {
        renderOrders();
        renderFeedback();
    });

    renderMenu();
    renderOrders();
    renderHygiene();
    renderFeedback();
});
    