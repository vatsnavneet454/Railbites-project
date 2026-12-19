
document.addEventListener("DOMContentLoaded", async function () {

    const API = window.RailBiteAPI;
    const $ = id => document.getElementById(id);

    const foods = [
        {
            id: 1,
            name: "Veg Thali",
            category: "Meals",
            price: 120,
            vendor: "Railway Kitchen",
            hygiene: 92,
            image: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=700&q=85"
        },
        {
            id: 2,
            name: "Fresh Food Bowl",
            category: "Meals",
            price: 150,
            vendor: "Fresh Track Foods",
            hygiene: 88,
            image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=700&q=85"
        },
        {
            id: 3,
            name: "Crispy Samosa",
            category: "Snacks",
            price: 40,
            vendor: "Station Snacks",
            hygiene: 85,
            image: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=700&q=85"
        },
        {
            id: 4,
            name: "Hot Coffee",
            category: "Drinks",
            price: 60,
            vendor: "Railway Kitchen",
            hygiene: 92,
            image: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=700&q=85"
        }
    ];

    function readStorage(key, fallback) {
        try {
            return JSON.parse(localStorage.getItem(key)) ?? fallback;
        } catch {
            return fallback;
        }
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(
            /[&<>"']/g,
            char => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            })[char]
        );
    }

    const passenger = readStorage("wayfoodPassenger", null);

    if (!passenger || !passenger.email) {
        window.location.href = "login.html";
        return;
    }

    const passengerName = passenger.name || "Traveller";
    const passengerEmail = passenger.email;

    $("welcomeName").textContent = passengerName.split(" ")[0];
    $("sidebarName").textContent = passengerName;
    $("topAvatar").textContent = passengerName.charAt(0).toUpperCase();

    document.querySelector(".profile-icon").textContent =
        passengerName.charAt(0).toUpperCase();

    let orders = [];
    let complaints = [];

    const reviewKey = "railbiteReviews";
    let reviews = readStorage(reviewKey, []);

    if (!Array.isArray(reviews)) reviews = [];

    function showPage(pageId) {
        document.querySelectorAll(".dashboard-page").forEach(page => {
            page.classList.toggle("active", page.id === pageId);
        });

        document.querySelectorAll(".nav-item").forEach(button => {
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

    function foodCard(food) {
        return `
            <article class="food-card">
                <img src="${food.image}" alt="${escapeHTML(food.name)}">

                <div class="food-card-content">
                    <div class="food-card-top">
                        <span class="food-category">
                            ${escapeHTML(food.category)}
                        </span>

                        <span class="hygiene-label">
                            ${food.inspected ? "Inspection" : "Demo hygiene"}
                            ${food.hygiene}%
                        </span>
                    </div>

                    <h3>${escapeHTML(food.name)}</h3>
                    <p>By ${escapeHTML(food.vendor)}</p>

                    <div class="food-card-bottom">
                        <strong>₹${food.price}</strong>

                        <button class="order-button"
                            data-order="${food.id}">
                            Order now →
                        </button>
                    </div>
                </div>
            </article>
        `;
    }

    function renderFoods() {
        $("featuredFood").innerHTML =
            foods.slice(0, 3).map(foodCard).join("");

        const search = $("foodSearch").value.toLowerCase().trim();
        const category = $("foodCategory").value;

        const filtered = foods.filter(food => {
            return (
                food.name.toLowerCase().includes(search) ||
                food.vendor.toLowerCase().includes(search)
            ) && (
                category === "all" ||
                food.category === category
            );
        });

        $("allFood").innerHTML = filtered.length
            ? filtered.map(foodCard).join("")
            : '<p class="empty-message">No meals found.</p>';

        $("totalMeals").textContent = foods.length;
    }

    function renderOrders() {
        $("ordersList").innerHTML = orders.length
            ? [...orders].reverse().map(order => `
                <div class="record-item">
                    <div>
                        <strong>${escapeHTML(order.food)}</strong>

                        <small>
                            ${escapeHTML(order.vendor)} ·
                            ${escapeHTML(order.date)}
                        </small>
                    </div>

                    <span>
                        ₹${Number(order.price) || 0}
                        <br>
                        ${escapeHTML(order.status)}
                    </span>
                </div>
            `).join("")
            : '<p class="empty-message">No orders yet.</p>';

        $("recentOrders").innerHTML = orders.length
            ? [...orders].reverse().slice(0, 3).map(order => `
                <div class="record-item">
                    <div>
                        <strong>${escapeHTML(order.food)}</strong>
                        <small>${escapeHTML(order.date)}</small>
                    </div>

                    <span>${escapeHTML(order.status)}</span>
                </div>
            `).join("")
            : '<p class="empty-message">No recent orders yet.</p>';

        $("totalOrders").textContent = orders.length;
    }

    function renderReviews() {
        const myReviews = reviews.filter(
            review => review.passenger === passengerEmail
        );

        $("reviewsList").innerHTML = myReviews.length
            ? [...myReviews].reverse().map(review => `
                <div class="record-item">
                    <div>
                        <strong>${escapeHTML(review.vendor)}</strong>
                        <small>${escapeHTML(review.text)}</small>
                    </div>

                    <span>
                        ${"★".repeat(
                            Math.max(1, Math.min(5, Number(review.rating) || 1))
                        )}
                    </span>
                </div>
            `).join("")
            : '<p class="empty-message">No reviews submitted yet.</p>';

        $("totalReviews").textContent = myReviews.length;
    }

    function renderComplaints() {
        $("complaintsList").innerHTML = complaints.length
            ? [...complaints].reverse().map(item => `
                <div class="record-item">
                    <div>
                        <strong>${escapeHTML(item.type)}</strong>

                        <small>
                            ${escapeHTML(item.vendor)} ·
                            ${escapeHTML(item.text)}
                        </small>
                    </div>

                    <span>${escapeHTML(item.status)}</span>
                </div>
            `).join("")
            : '<p class="empty-message">No complaints submitted yet.</p>';

        $("totalComplaints").textContent = complaints.length;
    }

    // LOAD DATABASE RECORDS

    async function refreshOrders() {
        const data = await API.getOrders();

        orders = data.filter(
            order => order.passenger === passengerEmail
        );

        renderOrders();
    }

    async function refreshComplaints() {
        const data = await API.getComplaints();

        complaints = data.filter(
            item => item.passenger === passengerEmail
        );

        renderComplaints();
    }

    async function refreshRatings() {
        const ratings = await API.getRatings();

        foods.forEach(food => {
            const rating = ratings.find(
                item => item.vendor === food.vendor
            );

            if (rating) {
                food.hygiene = Number(rating.score);
                food.inspected = true;
            }
        });

        renderFoods();
    }

    // PLACE FOOD ORDER

    document.addEventListener("click", async function (event) {
        const button = event.target.closest("[data-order]");

        if (!button || button.disabled) return;

        const food = foods.find(
            item => item.id === Number(button.dataset.order)
        );

        if (!food) return;

        if (!confirm(
            `Place demo order for ${food.name} at ₹${food.price}?`
        )) return;

        button.disabled = true;

        try {
            await API.placeOrder({
                passenger: passengerEmail,
                vendor: food.vendor,
                food: food.name,
                price: food.price
            });

            alert("Order saved successfully in SQLite!");

            showPage("orders");

            await refreshOrders();

        } catch (error) {
            alert(error.message);
        } finally {
            button.disabled = false;
        }
    });

    // SUBMIT REVIEW

    $("reviewForm").addEventListener("submit", function (event) {
        event.preventDefault();

        const text = $("reviewText").value.trim();
        const rating = Number($("reviewRating").value);

        if (!text || rating < 1 || rating > 5) {
            alert("Enter a valid review.");
            return;
        }

        reviews.push({
            passenger: passengerEmail,
            vendor: $("reviewVendor").value,
            rating,
            text,
            date: new Date().toLocaleString("en-IN")
        });

        localStorage.setItem(
            reviewKey,
            JSON.stringify(reviews)
        );

        renderReviews();
        this.reset();

        alert("Review submitted successfully!");
    });

    // SUBMIT COMPLAINT TO DATABASE

    $("complaintForm").addEventListener(
        "submit",
        async function (event) {
            event.preventDefault();

            const text = $("complaintText").value.trim();

            if (!text) {
                alert("Enter your complaint.");
                return;
            }

            const button = this.querySelector('[type="submit"]');

            if (button) button.disabled = true;

            try {
                await API.submitComplaint({
                    passenger: passengerEmail,
                    vendor: $("complaintVendor").value,
                    type: $("complaintType").value,
                    text
                });

                this.reset();

                alert("Complaint saved in SQLite!");

                await refreshComplaints();

            } catch (error) {
                alert(error.message);
            } finally {
                if (button) button.disabled = false;
            }
        }
    );

    // VENDOR OPTIONS

    async function loadVendors() {
        const names = new Set(
            foods.map(food => food.vendor)
        );

        try {
            const registeredVendors = await API.getVendors();

            registeredVendors.forEach(vendor => {
                names.add(vendor.businessName || vendor.name);
            });

        } catch (error) {
            console.error(error);
        }

        ["reviewVendor", "complaintVendor"].forEach(id => {
            $(id).innerHTML = [...names].map(vendor => `
                <option value="${escapeHTML(vendor)}">
                    ${escapeHTML(vendor)}
                </option>
            `).join("");
        });
    }

    $("foodSearch").addEventListener("input", renderFoods);

    $("foodCategory").addEventListener("change", renderFoods);

    // LOGOUT

    $("logoutBtn").addEventListener("click", function () {
        localStorage.removeItem("wayfoodPassenger");
        localStorage.removeItem("wayfoodVendor");
        localStorage.removeItem("rb_session_v2");

        window.location.href = "login.html";
    });

    // REFRESH DATABASE DATA

    async function refreshAll() {
        const results = await Promise.allSettled([
            refreshOrders(),
            refreshComplaints(),
            refreshRatings()
        ]);

        results.forEach(result => {
            if (result.status === "rejected") {
                console.error(result.reason);
            }
        });

        if (results.some(result => result.status === "rejected")) {
            alert("Unable to load some database records. Check the backend server.");
        }
    }

    window.addEventListener("focus", refreshAll);

    // INITIALIZE

    renderFoods();
    renderOrders();
    renderReviews();
    renderComplaints();

    await loadVendors();
    await refreshAll();
});
