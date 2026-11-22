
"use strict";

// =====================================
// RAILBITE QUALITY EXPERT DASHBOARD
// Browser-storage demonstration
// =====================================

document.addEventListener("DOMContentLoaded", function () {

    const INSPECTION_KEY = "railbiteInspections";
    const COMPLAINT_KEY = "railbiteComplaints";

    const DEMO_VENDORS = [
        "Railway Kitchen",
        "Fresh Track Foods",
        "Station Snacks"
    ];

    // =====================================
    // STORAGE HELPERS
    // =====================================

    function readArray(key) {
        try {
            const data = JSON.parse(
                localStorage.getItem(key) || "[]"
            );

            return Array.isArray(data) ? data : [];
        } catch (error) {
            console.warn("Unable to read:", key, error);
            return [];
        }
    }

    function saveArray(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error("Storage error:", error);
            alert("Unable to save data. Check browser storage.");
            return false;
        }
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(
            /[&<>"']/g,
            function (char) {
                return {
                    "&": "&amp;",
                    "<": "&lt;",
                    ">": "&gt;",
                    '"': "&quot;",
                    "'": "&#39;"
                }[char];
            }
        );
    }

    function setText(id, value) {
        const element = document.getElementById(id);

        if (element) {
            element.textContent = value;
        }
    }

    let inspections = readArray(INSPECTION_KEY);

    // =====================================
    // EXPERT PROFILE
    // =====================================

    function loadExpertProfile() {
        try {
            if (
                typeof RB !== "undefined" &&
                RB &&
                RB.K &&
                typeof RB.get === "function"
            ) {
                const session = RB.get(RB.K.session, null);

                if (session && session.role === "expert") {
                    const name = String(
                        session.name || "Quality Expert"
                    ).trim();

                    setText("expertName", name);
                    setText(
                        "expertAvatar",
                        name.charAt(0).toUpperCase()
                    );
                }
            }
        } catch (error) {
            console.warn("Profile load error:", error);
        }
    }

    // =====================================
    // VENDOR LIST
    // =====================================

    function getVendorNames() {
        const names = new Set(DEMO_VENDORS);

        inspections.forEach(function (item) {
            if (item.vendor) {
                names.add(item.vendor);
            }
        });

        try {
            if (
                typeof RB !== "undefined" &&
                RB &&
                RB.K &&
                typeof RB.get === "function"
            ) {
                const users = RB.get(RB.K.users, []);

                if (Array.isArray(users)) {
                    users.forEach(function (user) {
                        if (user.role === "vendor") {
                            const name =
                                user.businessName ||
                                user.vendorName ||
                                user.name;

                            if (name) {
                                names.add(name);
                            }
                        }
                    });
                }
            }
        } catch (error) {
            console.warn("Vendor storage error:", error);
        }

        try {
            const savedVendor = JSON.parse(
                localStorage.getItem("wayfoodVendor") || "null"
            );

            if (savedVendor) {
                const name =
                    savedVendor.businessName ||
                    savedVendor.vendorName ||
                    savedVendor.name;

                if (name) {
                    names.add(name);
                }
            }
        } catch (error) {
            console.warn("Demo vendor load error:", error);
        }

        return [...names];
    }

    function renderVendorOptions() {
        const select = document.getElementById(
            "inspectionVendor"
        );

        if (!select) return;

        const previousValue = select.value;
        const names = getVendorNames();

        select.innerHTML = names.map(function (name) {
            return `
                <option value="${escapeHTML(name)}">
                    ${escapeHTML(name)}
                </option>
            `;
        }).join("");

        if (names.includes(previousValue)) {
            select.value = previousValue;
        }
    }

    // =====================================
    // NAVIGATION
    // =====================================

    function showPage(pageId) {
        const target = document.getElementById(pageId);

        if (!target || !target.classList.contains("expert-page")) {
            return;
        }

        document.querySelectorAll(".expert-page")
            .forEach(function (page) {
                page.classList.toggle(
                    "active",
                    page.id === pageId
                );
            });

        document.querySelectorAll(".expert-nav-item")
            .forEach(function (button) {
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
        .forEach(function (button) {
            button.addEventListener("click", function () {
                showPage(button.dataset.page);
            });
        });

    document.querySelectorAll("[data-open]")
        .forEach(function (button) {
            button.addEventListener("click", function () {
                showPage(button.dataset.open);
            });
        });

    // =====================================
    // LIVE SCORE
    // =====================================

    const checklist = document.querySelectorAll(
        'input[name="inspectionCheck"]'
    );

    function calculateScore() {
        const checked = [...checklist].filter(
            function (input) {
                return input.checked;
            }
        );

        const score = checked.length * 20;

        setText("scorePreview", score + "%");

        return {
            score: score,
            checks: checked.map(function (input) {
                return input.value;
            })
        };
    }

    checklist.forEach(function (input) {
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

        inspections.forEach(function (item) {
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
    // INSPECTION RECORD
    // =====================================

    function inspectionRecord(item) {
        return `
            <div class="expert-record">
                <div>
                    <strong>${escapeHTML(item.vendor)}</strong>

                    <small>
                        ${escapeHTML(item.station)} ·
                        ${escapeHTML(item.date)}
                    </small>

                    <small>${escapeHTML(item.notes)}</small>
                </div>

                <span>${Number(item.score) || 0}%</span>
            </div>
        `;
    }

    // =====================================
    // OVERVIEW
    // =====================================

    function renderOverview() {
        const latest = latestInspectionsByVendor();

        setText("inspectionCount", inspections.length);
        setText("vendorCount", latest.length);
        setText(
            "complaintCount",
            readArray(COMPLAINT_KEY).length
        );

        let average = "—";

        if (latest.length) {
            const total = latest.reduce(
                function (sum, item) {
                    return sum + (Number(item.score) || 0);
                },
                0
            );

            average = Math.round(
                total / latest.length
            ) + "%";
        }

        setText("averageScore", average);

        const container = document.getElementById(
            "recentInspections"
        );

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
    // VENDOR RATINGS
    // =====================================

    function renderVendorRatings() {
        const container = document.getElementById(
            "vendorRatings"
        );

        if (!container) return;

        const latest = latestInspectionsByVendor();

        container.innerHTML = latest.length
            ? latest.map(function (item) {
                return `
                    <article class="expert-vendor-card">
                        <span class="expert-eyebrow">
                            LATEST DEMO INSPECTION
                        </span>

                        <h3>${escapeHTML(item.vendor)}</h3>
                        <p>${escapeHTML(item.station)}</p>

                        <strong>
                            ${Number(item.score) || 0}%
                        </strong>

                        <small>${escapeHTML(item.date)}</small>
                    </article>
                `;
            }).join("")
            : '<p class="expert-empty">No vendor ratings available yet. Complete an inspection first.</p>';
    }

    // =====================================
    // COMPLAINTS
    // =====================================

    function renderComplaints() {
        const container = document.getElementById(
            "expertComplaints"
        );

        if (!container) return;

        const complaints = readArray(COMPLAINT_KEY);

        container.innerHTML = complaints.length
            ? [...complaints]
                .reverse()
                .map(function (item) {
                    return `
                        <div class="expert-record">
                            <div>
                                <strong>
                                    ${escapeHTML(item.type || "Food complaint")}
                                </strong>

                                <small>
                                    Vendor:
                                    ${escapeHTML(item.vendor || "Not specified")}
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
                                ${escapeHTML(item.status || "Pending")}
                            </span>
                        </div>
                    `;
                }).join("")
            : '<p class="expert-empty">No complaints received yet.</p>';
    }

    // =====================================
    // REPORTS
    // =====================================

    function renderReports() {
        const container = document.getElementById(
            "inspectionReports"
        );

        if (!container) return;

        container.innerHTML = inspections.length
            ? [...inspections]
                .reverse()
                .map(inspectionRecord)
                .join("")
            : '<p class="expert-empty">No inspection reports yet.</p>';
    }

    function renderAll() {
        inspections = readArray(INSPECTION_KEY);

        renderOverview();
        renderVendorRatings();
        renderComplaints();
        renderReports();
    }

    // =====================================
    // SAVE INSPECTION
    // =====================================

    const inspectionForm = document.getElementById(
        "inspectionForm"
    );

    if (inspectionForm) {
        inspectionForm.addEventListener(
            "submit",
            function (event) {
                event.preventDefault();

                const vendor = document.getElementById(
                    "inspectionVendor"
                ).value;

                const station = document.getElementById(
                    "inspectionStation"
                ).value.trim();

                const notes = document.getElementById(
                    "inspectionNotes"
                ).value.trim();

                if (!vendor || !station || !notes) {
                    alert("Please complete all inspection details.");
                    return;
                }

                const result = calculateScore();

                const newInspection = {
                    id: Date.now(),
                    vendor: vendor,
                    station: station,
                    score: result.score,
                    checks: result.checks,
                    notes: notes,
                    date: new Date().toLocaleString("en-IN")
                };

                inspections = readArray(INSPECTION_KEY);
                inspections.push(newInspection);

                if (!saveArray(INSPECTION_KEY, inspections)) {
                    return;
                }

                inspectionForm.reset();
                calculateScore();
                renderAll();

                alert("Inspection saved successfully!");

                showPage("reports");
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

    const exportButton = document.getElementById(
        "exportBtn"
    );

    if (exportButton) {
        exportButton.addEventListener(
            "click",
            function () {
                inspections = readArray(INSPECTION_KEY);

                if (!inspections.length) {
                    alert("No inspection records to export.");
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
                    ...inspections.map(function (item) {
                        return [
                            item.vendor,
                            item.station,
                            item.score,
                            Array.isArray(item.checks)
                                ? item.checks.join("; ")
                                : "",
                            item.notes,
                            item.date
                        ];
                    })
                ];

                const csv = rows
                    .map(function (row) {
                        return row.map(csvCell).join(",");
                    })
                    .join("\r\n");

                const blob = new Blob(
                    ["\uFEFF" + csv],
                    {
                        type: "text/csv;charset=utf-8;"
                    }
                );

                const url = URL.createObjectURL(blob);
                const link = document.createElement("a");

                link.href = url;
                link.download = "railbite-inspection-report.csv";

                document.body.appendChild(link);
                link.click();
                link.remove();

                setTimeout(function () {
                    URL.revokeObjectURL(url);
                }, 1000);
            }
        );
    }

    // =====================================
    // LOGOUT
    // =====================================

    const logoutButton = document.getElementById(
        "logoutBtn"
    );

    if (logoutButton) {
        logoutButton.addEventListener(
            "click",
            function () {
                try {
                    if (
                        typeof RB !== "undefined" &&
                        RB &&
                        RB.K &&
                        typeof RB.set === "function"
                    ) {
                        RB.set(RB.K.session, null);
                    }
                } catch (error) {
                    console.error("Logout error:", error);
                }

                window.location.href = "login.html";
            }
        );
    }

    // =====================================
    // REFRESH DATA
    // =====================================

    window.addEventListener("focus", function () {
        renderVendorOptions();
        renderAll();
    });

    // =====================================
    // INITIALIZE
    // =====================================

    loadExpertProfile();
    renderVendorOptions();
    calculateScore();
    renderAll();

});
