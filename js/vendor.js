"use strict";

document.addEventListener("DOMContentLoaded", function () {

    const API = window.RailBiteAPI;
    const $ = id => document.getElementById(id);

    const DEFAULT_IMAGE =
        "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=700&q=85";

    let orders = [];
    let complaints = [];

    // ==========================================
    // STORAGE HELPERS
    // ==========================================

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

    // ==========================================
    // VENDOR PROFILE AND SESSION
    // ==========================================

    let registeredVendor = null;

    try {
        registeredVendor = JSON.parse(
            localStorage.getItem("wayfoodVendor") || "null"
        );
    } catch {
        registeredVendor = null;
    }

    const token = sessionStorage.getItem("railbite_token");

    if (
        !registeredVendor?.email ||
        registeredVendor.role !== "vendor" ||
        !token
    ) {
        window.location.href = "/";
        return;
    }

    const vendorName = String(
        registeredVendor.businessName ||
        registeredVendor.vendorName ||
        registeredVendor.name ||
        ""
    ).trim();

    if (!vendorName) {
        alert("Vendor profile is incomplete.");
        window.location.href = "/";
        return;
    }

    $("vendorName").textContent = vendorName;
    $("welcomeVendor").textContent = vendorName;

    document.querySelector(".vendor-avatar").textContent =
        vendorName.charAt(0).toUpperCase();

    const menuKey = "railbiteMenu:" + vendorName;
    const hygieneKey = "railbiteHygiene:" + vendorName;

    let menu = readArray(menuKey);
    let hygieneChecks = readArray(hygieneKey);

    // ==========================================
    // DEFAULT MENU
    // ==========================================

    if (
        menu.length === 0 &&
        localStorage.getItem(menuKey) === null
    ) {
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

    // ==========================================
    // DASHBOARD NAVIGATION
    // ==========================================

    function showPage(pageId) {

        document.querySelectorAll(".vendor-page")
            .forEach(page => {
                page.classList.toggle(
                    "active",
                    page.id === pageId
                );
            });

        document.querySelectorAll(".vendor-nav-item")
            .forEach(button => {
                button.classList.toggle(
                    "active",
                    button.dataset.page === pageId
                );
            });

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    document.querySelectorAll("[data-page]")
        .forEach(button => {
            button.addEventListener("click", () => {
                showPage(button.dataset.page);
            });
        });

    document.querySelectorAll("[data-open]")
        .forEach(button => {
            button.addEventListener("click", () => {
                showPage(button.dataset.open);
            });
        });

    // ==========================================
    // RENDER FOOD MENU
    // ==========================================

    function renderMenu() {

        $("menuCount").textContent = menu.length;

        $("vendorMenuList").innerHTML = menu.length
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
                            ${item.available
                                ? "Available"
                                : "Unavailable"}
                        </p>

                        <div class="vendor-food-actions">

                            <strong>
                                ₹${Number(item.price) || 0}
                            </strong>

                            <button data-toggle="${escapeHTML(item.id)}">
                                ${item.available
                                    ? "Mark unavailable"
                                    : "Make available"}
                            </button>

                        </div>
                    </div>
                </article>
            `).join("")
            : '<p class="vendor-empty">No menu items yet.</p>';
    }

    // ==========================================
    // GET VENDOR ORDERS
    // ==========================================

    function getVendorOrders() {

        return orders.filter(
            order => order.vendor === vendorName
        );
    }

    // ==========================================
    // RENDER ORDERS FROM DATABASE
    // ==========================================

    function renderOrders() {

        const vendorOrders = getVendorOrders();

        const pending = vendorOrders.filter(order =>
            order.status !== "Completed" &&
            order.status !== "Cancelled"
        );

        const completed = vendorOrders.filter(order =>
            order.status === "Completed"
        );

        $("orderCount").textContent = pending.length;
        $("completedCount").textContent = completed.length;

        $("vendorOrdersList").innerHTML = vendorOrders.length
            ? [...vendorOrders].reverse().map(order => `
                <div class="vendor-record">

                    <div>
                        <strong>
                            ${escapeHTML(order.food)}
                        </strong>

                        <small>
                            Order #${escapeHTML(order.id)} ·
                            ${escapeHTML(order.date)}
                        </small>

                        <small>
                            ₹${Number(order.price) || 0}
                        </small>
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
                                    ${order.status === status
                                        ? "selected"
                                        : ""}>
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

        $("recentVendorOrders").innerHTML = vendorOrders.length
            ? [...vendorOrders].reverse().slice(0, 3)
                .map(order => `
                    <div class="vendor-record">

                        <div>
                            <strong>
                                ${escapeHTML(order.food)}
                            </strong>

                            <small>
                                ${escapeHTML(order.date)}
                            </small>
                        </div>

                        <span>
                            ${escapeHTML(order.status)}
                        </span>

                    </div>
                `).join("")
            : '<p class="vendor-empty">No recent orders yet.</p>';
    }

    // ==========================================
    // DAILY HYGIENE CHECKS
    // ==========================================

    function renderHygiene() {

        $("checkCount").textContent = hygieneChecks.length;

        $("hygieneHistory").innerHTML = hygieneChecks.length
            ? [...hygieneChecks].reverse().map(check => `
                <div class="vendor-record">

                    <div>
                        <strong>
                            ${escapeHTML(check.date)}
                        </strong>

                        <small>
                            ${Number(check.completed) || 0}
                            of 5 checks marked complete
                        </small>

                        <small>
                            ${escapeHTML(check.notes)}
                        </small>
                    </div>

                    <span>Self-reported</span>

                </div>
            `).join("")
            : '<p class="vendor-empty">No hygiene checks recorded yet.</p>';
    }

    // ==========================================
    // REVIEWS AND COMPLAINTS
    // ==========================================

    function renderFeedback() {

        const reviews = readArray("railbiteReviews")
            .filter(item => item.vendor === vendorName);

        const vendorComplaints = complaints.filter(
            item => item.vendor === vendorName
        );

        $("vendorReviews").innerHTML = reviews.length
            ? [...reviews].reverse().map(review => `
                <div class="vendor-record">

                    <div>
                        <strong>
                            ${"★".repeat(
                                Math.max(
                                    1,
                                    Math.min(
                                        5,
                                        Number(review.rating) || 1
                                    )
                                )
                            )}
                        </strong>

                        <small>
                            ${escapeHTML(review.text)}
                        </small>
                    </div>

                </div>
            `).join("")
            : '<p class="vendor-empty">No reviews yet.</p>';

        $("vendorComplaints").innerHTML =
            vendorComplaints.length
                ? [...vendorComplaints].reverse()
                    .map(complaint => `
                        <div class="vendor-record">

                            <div>
                                <strong>
                                    ${escapeHTML(complaint.type)}
                                </strong>

                                <small>
                                    ${escapeHTML(complaint.text)}
                                </small>
                            </div>

                            <span>
                                ${escapeHTML(complaint.status)}
                            </span>

                        </div>
                    `).join("")
                : '<p class="vendor-empty">No complaints yet.</p>';
    }

    // ==========================================
    // ADD FOOD ITEM
    // ==========================================

    $("addFoodForm").addEventListener(
        "submit",
        function (event) {

            event.preventDefault();

            const name = $("foodName").value.trim();
            const category = $("foodCategory").value;
            const price = Number($("foodPrice").value);

            const image =
                $("foodImage").value.trim() ||
                DEFAULT_IMAGE;

            if (
                !name ||
                !Number.isFinite(price) ||
                price <= 0 ||
                price > 10000
            ) {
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

            alert("Food item added successfully!");
        }
    );

    // ==========================================
    // TOGGLE FOOD AVAILABILITY
    // ==========================================

    $("vendorMenuList").addEventListener(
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

    // ==========================================
    // UPDATE ORDER STATUS IN SQLITE
    // ==========================================

    $("vendorOrdersList").addEventListener(
        "click",
        async function (event) {

            const button = event.target.closest(
                "[data-save-status]"
            );

            if (!button || button.disabled) return;

            const orderId = button.dataset.saveStatus;

            const selector = [
                ...document.querySelectorAll("[data-status]")
            ].find(element =>
                element.dataset.status === orderId
            );

            if (!selector) return;

            const order = orders.find(item =>
                String(item.id) === orderId &&
                item.vendor === vendorName
            );

            if (!order) return;

            const allowedStatuses = [
                "Placed (demo)",
                "Preparing",
                "Ready",
                "Completed",
                "Cancelled"
            ];

            if (!allowedStatuses.includes(selector.value)) {
                alert("Invalid order status.");
                return;
            }

            button.disabled = true;

            try {

                await API.updateOrder(
                    order.id,
                    selector.value,
                    vendorName
                );

                await refreshDatabase();

                alert("Order status updated in SQLite!");

            } catch (error) {

                alert(error.message);

            } finally {

                button.disabled = false;
            }
        }
    );

    // ==========================================
    // SAVE DAILY HYGIENE CHECKLIST
    // ==========================================

    $("hygieneForm").addEventListener(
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
                notes: $("hygieneNotes").value.trim()
            });

            saveArray(hygieneKey, hygieneChecks);
            renderHygiene();

            this.reset();

            alert("Daily hygiene check saved!");
        }
    );

    // ==========================================
    // LOAD DATABASE RECORDS
    // ==========================================

    async function refreshDatabase() {

        const results = await Promise.all([
            API.getOrders(),
            API.getComplaints()
        ]);

        if (
            !Array.isArray(results[0]) ||
            !Array.isArray(results[1])
        ) {
            throw new Error("Invalid database response.");
        }

        orders = results[0];
        complaints = results[1];

        renderOrders();
        renderFeedback();
    }

    function loadDatabase() {

        refreshDatabase().catch(error => {

            console.error(error);

            alert(
                "Unable to load vendor database records: " +
                error.message
            );
        });
    }

    // ==========================================
    // SECURE LOCAL LOGOUT
    // ==========================================

    $("logoutBtn").addEventListener(
        "click",
        function () {

            sessionStorage.removeItem("railbite_token");

            localStorage.removeItem("wayfoodVendor");
            localStorage.removeItem("wayfoodPassenger");
            localStorage.removeItem("rb_session_v2");

            window.location.replace("/");
        }
    );

    // ==========================================
    // REFRESH WHEN RETURNING TO DASHBOARD
    // ==========================================

    window.addEventListener("focus", loadDatabase);

    // ==========================================
    // INITIALIZE DASHBOARD
    // ==========================================

    renderMenu();
    renderOrders();
    renderHygiene();
    renderFeedback();

    loadDatabase();

    console.log("RailBite Vendor Dashboard initialized.");

});