
"use strict";

// ==========================================
// RAILBITE AUTHENTICATION
// Browser-storage demo version
// ==========================================

// Correct dashboard filenames
// All dashboard files must be inside /pages/
const dashboardRoutes = {
    passenger: "passenger-dashboard.html",
    vendor: "vendor-dashboard.html",
    expert: "expert-dashboard.html"
};

const allowedRoles = Object.keys(dashboardRoutes);

// ==========================================
// DISPLAY FORM MESSAGE
// ==========================================

function showMessage(form, message, success = false) {
    if (!form) return;

    const messageElement = form.querySelector(".form-message");

    if (!messageElement) {
        if (!success) {
            alert(message);
        }
        return;
    }

    messageElement.textContent = message;

    messageElement.className = success
        ? "form-message ok"
        : "form-message bad";
}

// ==========================================
// CHECK STORAGE SYSTEM
// ==========================================

function storageAvailable() {
    return (
        typeof RB !== "undefined" &&
        RB !== null &&
        typeof RB.K === "object" &&
        typeof RB.get === "function" &&
        typeof RB.set === "function" &&
        RB.K.users != null &&
        RB.K.session != null
    );
}

// ==========================================
// GET CORRECT DASHBOARD URL
// ==========================================

function getDashboardUrl(role) {
    const normalizedRole = String(role || "")
        .trim()
        .toLowerCase();

    const dashboardFile = dashboardRoutes[normalizedRole];

    if (!dashboardFile) {
        return null;
    }

    // auth.js is located in /js/
    // dashboard files are located in /pages/
    const scriptElement = [...document.scripts].find(
        script => {
            const src = script.getAttribute("src") || "";
            return /(?:^|\/)auth\.js(?:\?|#|$)/i.test(src);
        }
    );

    if (scriptElement) {
        const scriptUrl = new URL(
            scriptElement.getAttribute("src"),
            document.baseURI
        );

        return new URL(
            "../pages/" + dashboardFile,
            scriptUrl
        ).href;
    }

    // Fallback for login.html/register.html
    if (/\/pages\/[^/]+\.html$/i.test(window.location.pathname)) {
        return new URL(
            dashboardFile,
            window.location.href
        ).href;
    }

    // Fallback for index.html
    return new URL(
        "pages/" + dashboardFile,
        document.baseURI
    ).href;
}

// ==========================================
// SAVE SESSION AND REDIRECT
// ==========================================

function loginAndRedirect(user, form) {
    if (!storageAvailable()) {
        showMessage(
            form,
            "Storage system is unavailable. Check js/store.js."
        );
        return;
    }

    const role = String(user.role || "")
        .trim()
        .toLowerCase();

    const dashboardUrl = getDashboardUrl(role);

    if (!dashboardUrl) {
        showMessage(
            form,
            "This account role does not have a dashboard configured."
        );
        return;
    }

    try {
        // Save logged-in user session
        RB.set(RB.K.session, {
            id: user.id,
            name: user.name,
            email: user.email,
            role: role
        });

        // Compatibility with existing passenger dashboard
        if (role === "passenger") {
            localStorage.setItem(
                "wayfoodPassenger",
                JSON.stringify({
                    id: user.id,
                    name: user.name,
                    email: user.email
                })
            );
        }

        // Compatibility with existing vendor dashboard
        if (role === "vendor") {
            const businessName =
                user.businessName ||
                user.vendorName ||
                user.name;

            localStorage.setItem(
                "wayfoodVendor",
                JSON.stringify({
                    id: user.id,
                    name: user.name,
                    vendorName: businessName,
                    businessName: businessName,
                    email: user.email
                })
            );
        }

        showMessage(
            form,
            "Login successful! Opening your RailBite dashboard...",
            true
        );

        // Open correct dashboard
        window.setTimeout(function () {
            window.location.assign(dashboardUrl);
        }, 500);

    } catch (error) {
        console.error("Session error:", error);

        showMessage(
            form,
            "Unable to save your session. Check browser storage."
        );
    }
}

// ==========================================
// REGISTER FORM
// ==========================================

const registerForm = document.getElementById("registerForm");

if (registerForm) {

    const params = new URLSearchParams(
        window.location.search
    );

    const roleSelect = registerForm.querySelector(
        '[name="role"]'
    );

    const requestedRole = String(
        params.get("role") || ""
    ).toLowerCase();

    // Preselect role when registering from homepage
    if (
        roleSelect &&
        allowedRoles.includes(requestedRole)
    ) {
        roleSelect.value = requestedRole;
    }

    registerForm.addEventListener(
        "submit",
        function (event) {
            event.preventDefault();

            if (!storageAvailable()) {
                showMessage(
                    registerForm,
                    "Storage system is unavailable. Check js/store.js."
                );
                return;
            }

            const formData = new FormData(registerForm);

            const name = String(
                formData.get("name") || ""
            ).trim();

            const email = String(
                formData.get("email") || ""
            ).trim().toLowerCase();

            const phone = String(
                formData.get("phone") || ""
            ).trim();

            const role = String(
                formData.get("role") || ""
            ).trim().toLowerCase();

            const password = String(
                formData.get("password") || ""
            );

            const confirmPassword = String(
                formData.get("confirmPassword") || ""
            );

            // Validate name
            if (name.length < 2) {
                showMessage(
                    registerForm,
                    "Please enter your full name."
                );
                return;
            }

            // Validate email
            if (!email) {
                showMessage(
                    registerForm,
                    "Please enter your email address."
                );
                return;
            }

            // Validate phone
            if (!/^[0-9+ -]{8,15}$/.test(phone)) {
                showMessage(
                    registerForm,
                    "Please enter a valid mobile number."
                );
                return;
            }

            // Validate role
            if (!allowedRoles.includes(role)) {
                showMessage(
                    registerForm,
                    "Please select a valid account role."
                );
                return;
            }

            // Validate password
            if (password.length < 6) {
                showMessage(
                    registerForm,
                    "Password must contain at least 6 characters."
                );
                return;
            }

            // Confirm password
            if (password !== confirmPassword) {
                showMessage(
                    registerForm,
                    "Your passwords do not match."
                );
                return;
            }

            try {
                const users = RB.get(RB.K.users, []);

                if (!Array.isArray(users)) {
                    showMessage(
                        registerForm,
                        "Account data is invalid. Please check storage."
                    );
                    return;
                }

                // Check duplicate email
                const existingUser = users.find(
                    function (user) {
                        return String(user.email || "")
                            .trim()
                            .toLowerCase() === email;
                    }
                );

                if (existingUser) {
                    showMessage(
                        registerForm,
                        "This email is already registered. Please log in."
                    );
                    return;
                }

                // Create account
                const newUser = {
                    id: Date.now(),
                    name: name,
                    email: email,
                    phone: phone,
                    role: role,
                    password: password,
                    joined: new Date().toISOString()
                };

                // Save vendor business name if provided
                const businessName = String(
                    formData.get("businessName") ||
                    formData.get("vendorName") ||
                    ""
                ).trim();

                if (role === "vendor" && businessName) {
                    newUser.businessName = businessName;
                }

                // Save account
                users.push(newUser);
                RB.set(RB.K.users, users);

                // Automatically log in after registration
                loginAndRedirect(newUser, registerForm);

            } catch (error) {
                console.error("Registration error:", error);

                showMessage(
                    registerForm,
                    "Unable to create your account. Check browser storage."
                );
            }
        }
    );
}

// ==========================================
// LOGIN FORM
// ==========================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener(
        "submit",
        function (event) {
            event.preventDefault();

            if (!storageAvailable()) {
                showMessage(
                    loginForm,
                    "Storage system is unavailable. Check js/store.js."
                );
                return;
            }

            const formData = new FormData(loginForm);

            const email = String(
                formData.get("email") || ""
            ).trim().toLowerCase();

            const password = String(
                formData.get("password") || ""
            );

            if (!email || !password) {
                showMessage(
                    loginForm,
                    "Please enter your email and password."
                );
                return;
            }

            try {
                const users = RB.get(RB.K.users, []);

                if (!Array.isArray(users)) {
                    showMessage(
                        loginForm,
                        "Account data is invalid. Please check storage."
                    );
                    return;
                }

                // Find matching account
                const user = users.find(
                    function (account) {
                        return (
                            String(account.email || "")
                                .trim()
                                .toLowerCase() === email &&
                            account.password === password
                        );
                    }
                );

                if (!user) {
                    showMessage(
                        loginForm,
                        "We couldn't match those details. Check them or create an account."
                    );
                    return;
                }

                // Login and redirect based on account role
                loginAndRedirect(user, loginForm);

            } catch (error) {
                console.error("Login error:", error);

                showMessage(
                    loginForm,
                    "Unable to log in. Please try again."
                );
            }
        }
    );
}
