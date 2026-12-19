
"use strict";

document.addEventListener("DOMContentLoaded", function () {

    const API = window.RailBiteAPI;
    const $ = id => document.getElementById(id);

    const DEMO_VENDORS = [
        "Railway Kitchen",
        "Fresh Track Foods",
        "Station Snacks"
    ];

    let inspections = [];
    let complaints = [];
    let registeredVendors = [];

    // =====================================
    // HELPER FUNCTIONS
    // =====================================

    function escapeHTML(value) {
        return String(value ?? "").replace(
            /[&<>"']/g,
            char => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            }[char])
        );
    }

    function setText(id, value) {
        const element = $(id);

        if (element) {
            element.textContent = value;
        }
    }

    // =====================================
    // EXPERT PROFILE
    // =====================================

    function loadExpertProfile() {
        let session = null;

        try {
            session = JSON.parse(
                localStorage.getItem("rb_session_v2") ||
                "null"
            );
        } catch (error) {
            console.error(error);
        }

        if (!session || session.role !== "expert") {
            window.location.href = "login.html";
            return false;
        }

        const name = session.name || "Quality Expert";

        setText("expertName", name);

        setText(
            "expertAvatar",
            name.charAt(0).toUpperCase()
        );

        return true;
    }

    if (!loadExpertProfile()) return;

    // =====================================
    // VENDOR LIST FROM DATABASE
    // =====================================

    function getVendorNames() {
        const names = new Set(DEMO_VENDORS);

        registeredVendors.forEach(vendor => {
            const name =
                vendor.businessName ||
                vendor.name;

            if (name) {
                names.add(name);
            }
        });

        inspections.forEach(item => {
            if (item.vendor) {
                names.add(item.vendor);
            }
        });

        return [...names];
    }

    function renderVendorOptions() {
        const select = $("inspectionVendor");

        if (!select) return;

        const previousValue = select.value;
        const names = getVendorNames();

        select.innerHTML = names.map(name => `
            <option value="${escapeHTML(name)}">
                ${escapeHTML(name)}
            </option>
        `).join("");

        if (names.includes(previousValue)) {
            select.value = previousValue;
        }
    }

    // =====================================
    // DASHBOARD NAVIGATION
    // =====================================

    function showPage(pageId) {
        const target = $(pageId);

        if (
            !target ||
            !target.classList.contains("expert-page")
        ) {
            return;
        }

        document.querySelectorAll(".expert-page")
            .forEach(page => {
                page.classList.toggle(
                    "active",
                    page.id === pageId
                );
            });

        document.querySelectorAll(".expert-nav-item")
            .forEach(button => {
                button.classList.toggle(
                    "active",
                    button.dataset.page === pageId
                );
            });

        if (pageId === "inspections") {
            renderVendorOptions();
        }

        if (pageId === "complaints") {
            renderComplaints();
        }

        if (pageId === "vendors") {
            renderVendorRatings();
        }

        if (pageId === "reports") {
            renderReports();
        }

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

    // =====================================
    // LIVE HYGIENE SCORE
    // =====================================

    const checklist = document.querySelectorAll(
        'input[name="inspectionCheck"]'
    );

    function calculateScore() {
        const checked = [...checklist].filter(
            input => input.checked
        );

        const score = checked.length * 20;

        setText("scorePreview", score + "%");

        return {
            score,
            checks: checked.map(input => input.value)
        };
    }

    checklist.forEach(input => {
        input.addEventListener(
            "change",
            calculateScore
        );
    });

    // =====================================
    // LATEST VENDOR INSPECTIONS
    // =====================================

    function latestInspectionsByVendor() {
        const latest = new Map();

        inspections.forEach(item => {
            const previous = latest.get(item.vendor);

            if (
                !previous ||
                Number(item.id) > Number(previous.id)
            ) {
                latest.set(item.vendor, item);
            }
        });

        return [...latest.values()];
    }

    // =====================================
    // INSPECTION RECORD HTML
    // =====================================

    function inspectionRecord(item) {
        return `
            <div class="expert-record">

                <div>
                    <strong>
                        ${escapeHTML(item.vendor)}
                    </strong>

                    <small>
                        ${escapeHTML(item.station)} ·
                        ${escapeHTML(item.date)}
                    </small>

                    <small>
                        ${escapeHTML(item.notes)}
                    </small>
                </div>

                <span>
                    ${Number(item.score) || 0}%
                </span>

            </div>
        `;
    }

    // =====================================
    // OVERVIEW STATISTICS
    // =====================================

    function renderOverview() {
        const latest = latestInspectionsByVendor();

        setText(
            "inspectionCount",
            inspections.length
        );

        setText(
            "vendorCount",
            latest.length
        );

        setText(
            "complaintCount",
            complaints.length
        );

        let average = "—";

        if (latest.length) {
            const total = latest.reduce(
                (sum, item) =>
                    sum + (Number(item.score) || 0),
                0
            );

            average = Math.round(
                total / latest.length
            ) + "%";
        }

        setText("averageScore", average);

        const container = $("recentInspections");

        if (!container) return;

        container.innerHTML = inspections.length
            ? [...inspections]
                .reverse()
                .slice(0, 4)
                .map(inspectionRecord)
                .join("")
            : '<p class="expert-empty">No inspections recorded yet.</p>';
    }

    // =====================================
    // VENDOR HYGIENE RATINGS
    // =====================================

    function renderVendorRatings() {
        const container = $("vendorRatings");

        if (!container) return;

        const latest = latestInspectionsByVendor();

        container.innerHTML = latest.length
            ? latest.map(item => `
                <article class="expert-vendor-card">

                    <span class="expert-eyebrow">
                        LATEST DEMO INSPECTION
                    </span>

                    <h3>
                        ${escapeHTML(item.vendor)}
                    </h3>

                    <p>
                        ${escapeHTML(item.station)}
                    </p>

                    <strong>
                        ${Number(item.score) || 0}%
                    </strong>

                    <small>
                        ${escapeHTML(item.date)}
                    </small>

                </article>
            `).join("")
            : '<p class="expert-empty">No vendor ratings available yet. Complete an inspection first.</p>';
    }

    // =====================================
    // PASSENGER COMPLAINTS FROM SQLITE
    // =====================================

    function renderComplaints() {
        const container = $("expertComplaints");

        if (!container) return;

        container.innerHTML = complaints.length
            ? [...complaints].reverse().map(item => `
                <div class="expert-record">

                    <div>
                        <strong>
                            ${escapeHTML(
                                item.type || "Food complaint"
                            )}
                        </strong>

                        <small>
                            Vendor:
                            ${escapeHTML(
                                item.vendor || "Not specified"
                            )}
                        </small>

                        <small>
                            ${escapeHTML(
                                item.text ||
                                item.message ||
                                item.description ||
                                ""
                            )}
                        </small>
                    </div>

                    <span>
                        ${escapeHTML(
                            item.status || "Pending"
                        )}
                    </span>

                </div>
            `).join("")
            : '<p class="expert-empty">No complaints received yet.</p>';
    }

    // =====================================
    // INSPECTION REPORTS
    // =====================================

    function renderReports() {
        const container = $("inspectionReports");

        if (!container) return;

        container.innerHTML = inspections.length
            ? [...inspections]
                .reverse()
                .map(inspectionRecord)
                .join("")
            : '<p class="expert-empty">No inspection reports yet.</p>';
    }

    function renderAll() {
        renderOverview();
        renderVendorRatings();
        renderComplaints();
        renderReports();
    }

    // =====================================
    // SAVE INSPECTION TO SQLITE
    // =====================================

    const inspectionForm = $("inspectionForm");

    if (inspectionForm) {
        inspectionForm.addEventListener(
            "submit",
            async function (event) {
                event.preventDefault();

                const vendor =
                    $("inspectionVendor").value;

                const station =
                    $("inspectionStation").value.trim();

                const notes =
                    $("inspectionNotes").value.trim();

                if (!vendor || !station || !notes) {
                    alert(
                        "Please complete all inspection details."
                    );
                    return;
                }

                const result = calculateScore();

                const newInspection = {
                    vendor,
                    station,
                    score: result.score,
                    checks: result.checks,
                    notes
                };

                const button = inspectionForm.querySelector(
                    '[type="submit"]'
                );

                if (button) {
                    button.disabled = true;
                }

                try {
                    await API.saveInspection(newInspection);

                    inspectionForm.reset();

                    calculateScore();

                    await refreshDatabase();

                    alert(
                        "Inspection saved successfully in SQLite!"
                    );

                    showPage("reports");

                } catch (error) {
                    console.error(error);

                    alert(
                        "Unable to save inspection: " +
                        error.message
                    );

                } finally {
                    if (button) {
                        button.disabled = false;
                    }
                }
            }
        );
    }

    // =====================================
    // CSV EXPORT
    // =====================================

    function csvCell(value) {
        let text = String(value ?? "");

        if (/^\s*[=+\-@]/.test(text)) {
            text = "'" + text;
        }

        return '"' + text.replace(/"/g, '""') + '"';
    }

    const exportButton = $("exportBtn");

    if (exportButton) {
        exportButton.addEventListener(
            "click",
            async function () {
                try {
                    inspections = await API.getInspections();

                    if (!inspections.length) {
                        alert(
                            "No inspection records to export."
                        );
                        return;
                    }

                    const rows = [
                        [
                            "Vendor",
                            "Station",
                            "Score",
                            "Completed Checks",
                            "Observations",
                            "Date"
                        ],

                        ...inspections.map(item => [
                            item.vendor,
                            item.station,
                            item.score,

                            Array.isArray(item.checks)
                                ? item.checks.join("; ")
                                : "",

                            item.notes,
                            item.date
                        ])
                    ];

                    const csv = rows.map(
                        row => row.map(csvCell).join(",")
                    ).join("\r\n");

                    const blob = new Blob(
                        ["\uFEFF" + csv],
                        {
                            type: "text/csv;charset=utf-8;"
                        }
                    );

                    const url = URL.createObjectURL(blob);

                    const link = document.createElement("a");

                    link.href = url;

                    link.download =
                        "railbite-inspection-report.csv";

                    document.body.appendChild(link);

                    link.click();
                    link.remove();

                    setTimeout(() => {
                        URL.revokeObjectURL(url);
                    }, 1000);

                } catch (error) {
                    alert(
                        "Unable to export report: " +
                        error.message
                    );
                }
            }
        );
    }

    // =====================================
    // LOAD RECORDS FROM BACKEND
    // =====================================

    async function refreshDatabase() {
        const results = await Promise.all([
            API.getInspections(),
            API.getComplaints(),
            API.getVendors()
        ]);

        inspections = results[0];
        complaints = results[1];
        registeredVendors = results[2];

        renderAll();
        renderVendorOptions();
    }

    function loadDatabase() {
        refreshDatabase().catch(error => {
            console.error(error);

            alert(
                "Unable to load database records: " +
                error.message
            );
        });
    }

    // =====================================
    // LOGOUT
    // =====================================

    const logoutButton = $("logoutBtn");

    if (logoutButton) {
        logoutButton.addEventListener(
            "click",
            function () {
                localStorage.removeItem("rb_session_v2");
                localStorage.removeItem("wayfoodPassenger");
                localStorage.removeItem("wayfoodVendor");

                window.location.href = "login.html";
            }
        );
    }

    // =====================================
    // REFRESH DATA
    // =====================================

    window.addEventListener("focus", loadDatabase);

    // =====================================
    // INITIALIZE DASHBOARD
    // =====================================

    renderVendorOptions();
    calculateScore();
    renderAll();
    loadDatabase();

});
