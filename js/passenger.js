
document.addEventListener("DOMContentLoaded", function () {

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

    function loadData(key) {
        try {
            const data = JSON.parse(localStorage.getItem(key));
            return Array.isArray(data) ? data : [];
        } catch {
            return [];
        }
    }

    function saveData(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    }

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, function (character) {
            const map = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            };
            return map[character];
        });
    }

    const passenger = JSON.parse(
        localStorage.getItem("wayfoodPassenger") || "null"
    );

    const passengerName = passenger?.name || "Traveller";

    document.getElementById("welcomeName").textContent =
        passengerName.split(" ")[0];

    document.getElementById("sidebarName").textContent = passengerName;

    document.getElementById("topAvatar").textContent =
        passengerName.charAt(0).toUpperCase();

    document.querySelector(".profile-icon").textContent =
        passengerName.charAt(0).toUpperCase();

    let orders = loadData("railbiteOrders");
    let reviews = loadData("railbiteReviews");
    let complaints = loadData("railbiteComplaints");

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
        button.addEventListener("click", function () {
            showPage(this.dataset.page);
        });
    });

    document.querySelectorAll("[data-open]").forEach(button => {
        button.addEventListener("click", function () {
            showPage(this.dataset.open);
        });
    });

    function foodCard(food) {
        return `
            <article class="food-card">
                <img src="${food.image}" alt="${escapeHTML(food.name)}">
                <div class="food-card-content">
                    <div class="food-card-top">
                        <span class="food-category">${food.category}</span>
                        <span class="hygiene-label">
                            Demo hygiene ${food.hygiene}%
                        </span>
                    </div>

                    <h3>${escapeHTML(food.name)}</h3>
                    <p>By ${escapeHTML(food.vendor)}</p>

                    <div class="food-card-bottom">
                        <strong>₹${food.price}</strong>
                        <button class="order-button" data-order="${food.id}">
                            Order now →
                        </button>
                    </div>
                </div>
            </article>
        `;
    }

    function renderFoods() {
        document.getElementById("featuredFood").innerHTML =
            foods.slice(0, 3).map(foodCard).join("");

        const search = document.getElementById("foodSearch")
            .value.toLowerCase().trim();

        const category = document.getElementById("foodCategory").value;

        const filtered = foods.filter(food => {
            const matchesSearch =
                food.name.toLowerCase().includes(search) ||
                food.vendor.toLowerCase().includes(search);

            const matchesCategory =
                category === "all" || food.category === category;

            return matchesSearch && matchesCategory;
        });

        document.getElementById("allFood").innerHTML =
            filtered.length
                ? filtered.map(foodCard).join("")
                : '<p class="empty-message">No meals found.</p>';

        document.getElementById("totalMeals").textContent = foods.length;
    }

    function renderOrders() {
        const markup = orders.length
            ? [...orders].reverse().map(order => `
                <div class="record-item">
                    <div>
                        <strong>${escapeHTML(order.food)}</strong>
                        <small>
                            ${escapeHTML(order.vendor)} ·
                            ${escapeHTML(order.date)}
                        </small>
                    </div>
                    <span>₹${order.price}<br>${escapeHTML(order.status)}</span>
                </div>
            `).join("")
            : '<p class="empty-message">You have not placed any orders yet.</p>';

        document.getElementById("ordersList").innerHTML = markup;

        document.getElementById("recentOrders").innerHTML =
            orders.length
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

        document.getElementById("totalOrders").textContent = orders.length;
    }

    function renderReviews() {
        document.getElementById("reviewsList").innerHTML =
            reviews.length
                ? [...reviews].reverse().map(review => `
                    <div class="record-item">
                        <div>
                            <strong>${escapeHTML(review.vendor)}</strong>
                            <small>${escapeHTML(review.text)}</small>
                        </div>
                        <span>${"★".repeat(review.rating)}</span>
                    </div>
                `).join("")
                : '<p class="empty-message">No reviews submitted yet.</p>';

        document.getElementById("totalReviews").textContent = reviews.length;
    }

    function renderComplaints() {
        document.getElementById("complaintsList").innerHTML =
            complaints.length
                ? [...complaints].reverse().map(complaint => `
                    <div class="record-item">
                        <div>
                            <strong>${escapeHTML(complaint.type)}</strong>
                            <small>
                                ${escapeHTML(complaint.vendor)} ·
                                ${escapeHTML(complaint.text)}
                            </small>
                        </div>
                        <span>${escapeHTML(complaint.status)}</span>
                    </div>
                `).join("")
                : '<p class="empty-message">No complaints submitted yet.</p>';

        document.getElementById("totalComplaints").textContent =
            complaints.length;
    }

    // Event delegation for food order buttons
    document.addEventListener("click", function (event) {
        const button = event.target.closest("[data-order]");

        if (!button) return;

        const food = foods.find(item =>
            item.id === Number(button.dataset.order)
        );

        if (!food) return;

        const confirmed = confirm(
            `Place demo order for ${food.name} at ₹${food.price}?`
        );

        if (!confirmed) return;

        orders.push({
            id: Date.now(),
            food: food.name,
            vendor: food.vendor,
            price: food.price,
            status: "Placed (demo)",
            date: new Date().toLocaleString("en-IN")
        });

        saveData("railbiteOrders", orders);
        renderOrders();

        alert("Your demo order has been placed!");
        showPage("orders");
    });

    // Review submission
    document.getElementById("reviewForm").addEventListener(
        "submit",
        function (event) {
            event.preventDefault();

            reviews.push({
                vendor: document.getElementById("reviewVendor").value,
                rating: Number(
                    document.getElementById("reviewRating").value
                ),
                text: document.getElementById("reviewText").value.trim(),
                date: new Date().toLocaleString("en-IN")
            });

            saveData("railbiteReviews", reviews);
            renderReviews();
            this.reset();

            alert("Review submitted successfully!");
        }
    );

    // Complaint submission
    document.getElementById("complaintForm").addEventListener(
        "submit",
        function (event) {
            event.preventDefault();

            complaints.push({
                vendor: document.getElementById("complaintVendor").value,
                type: document.getElementById("complaintType").value,
                text: document.getElementById("complaintText").value.trim(),
                status: "Submitted (demo)",
                date: new Date().toLocaleString("en-IN")
            });

            saveData("railbiteComplaints", complaints);
            renderComplaints();
            this.reset();

            alert("Complaint submitted successfully!");
        }
    );

    // Vendor dropdown options
    const vendors = [...new Set(foods.map(food => food.vendor))];

    ["reviewVendor", "complaintVendor"].forEach(id => {
        document.getElementById(id).innerHTML =
            vendors.map(vendor => `
                <option value="${escapeHTML(vendor)}">
                    ${escapeHTML(vendor)}
                </option>
            `).join("");
    });

    document.getElementById("foodSearch").addEventListener(
        "input", renderFoods
    );

    document.getElementById("foodCategory").addEventListener(
        "change", renderFoods
    );

    document.getElementById("logoutBtn").addEventListener(
        "click",
        function () {
            // Demo navigation only; real logout requires authentication.
            window.location.href = "login.html";
        }
    );

    renderFoods();
    renderOrders();
    renderReviews();
    renderComplaints();
});
