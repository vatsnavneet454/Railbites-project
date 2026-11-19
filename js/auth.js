
// =====================================
// RAILBITE AUTHENTICATION
// Browser storage demo version
// =====================================

const dashboardRoutes = {
    passenger: "passenger.html",
    vendor: "vendor.html",
    expert: "expert.html"
};

// =====================================
// DISPLAY FORM MESSAGE
// =====================================

function showMessage(form, message, success = false) {

    if (!form) return;

    const messageElement = form.querySelector(".form-message");

    if (!messageElement) return;

    messageElement.textContent = message;

    messageElement.className = success
        ? "form-message ok"
        : "form-message bad";

}

// =====================================
// GET CORRECT DASHBOARD URL
// =====================================

function getDashboardUrl(role) {

    const dashboardFile = dashboardRoutes[role];

    if (!dashboardFile) {
        return null;
    }

    const currentPath = window.location.pathname;

    // On pages/login.html or pages/register.html
    // dashboards are in the same pages folder.
    const isInsidePagesFolder =
        /\/pages\/(login|register)\.html$/i.test(currentPath);

    if (isInsidePagesFolder) {
        return new URL(dashboardFile, window.location.href).href;
    }

    // On the homepage, dashboards are inside /pages/
    return new URL(
        "pages/" + dashboardFile,
        window.location.href
    ).href;

}

// =====================================
// SAVE SESSION AND REDIRECT
// =====================================

function loginAndRedirect(user, form) {

    const dashboardUrl = getDashboardUrl(user.role);

    if (!dashboardUrl) {

        showMessage(
            form,
            "This account role does not have a dashboard configured."
        );

        return;

    }

    try {

        RB.set(RB.K.session, {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        });

        showMessage(
            form,
            "Success! Opening your RailBite workspace...",
            true
        );

        setTimeout(() => {

            window.location.href = dashboardUrl;

        }, 700);

    } catch (error) {

        console.error("Session error:", error);

        showMessage(
            form,
            "Unable to save your session. Please check browser storage."
        );

    }

}

// =====================================
// REGISTER FORM
// Works on homepage popup and register.html
// =====================================

const registerForm = document.getElementById("registerForm");

if (registerForm) {

    // Select role from URL on standalone register page
    const params = new URLSearchParams(window.location.search);

    const roleSelect = registerForm.querySelector('[name="role"]');

    const requestedRole = params.get("role");

    const allowedRoles = [
        "passenger",
        "vendor",
        "expert"
    ];

    if (
        roleSelect &&
        allowedRoles.includes(requestedRole)
    ) {

        roleSelect.value = requestedRole;

    }

    registerForm.addEventListener("submit", event => {

        event.preventDefault();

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
        );

        const password = String(
            formData.get("password") || ""
        );

        const confirmPassword = String(
            formData.get("confirmPassword") || ""
        );

        // Check name
        if (name.length < 2) {

            showMessage(
                registerForm,
                "Please enter your full name."
            );

            return;

        }

        // Check email
        if (!email) {

            showMessage(
                registerForm,
                "Please enter your email address."
            );

            return;

        }

        // Check phone
        if (!/^[0-9+ -]{8,15}$/.test(phone)) {

            showMessage(
                registerForm,
                "Please enter a valid mobile number."
            );

            return;

        }

        // Check role
        if (!allowedRoles.includes(role)) {

            showMessage(
                registerForm,
                "Please select a valid account role."
            );

            return;

        }

        // Check password length
        if (password.length < 6) {

            showMessage(
                registerForm,
                "Password must contain at least 6 characters."
            );

            return;

        }

        // Check matching passwords
        if (password !== confirmPassword) {

            showMessage(
                registerForm,
                "Your passwords do not match."
            );

            return;

        }

        try {

            // Get existing users
            const users = RB.get(RB.K.users, []);

            // Prevent duplicate accounts
            const existingUser = users.find(user =>
                user.email.toLowerCase() === email
            );

            if (existingUser) {

                showMessage(
                    registerForm,
                    "This email is already registered. Please log in."
                );

                return;

            }

            // Create new user
            const newUser = {
                id: Date.now(),
                name: name,
                email: email,
                phone: phone,
                role: role,
                password: password,
                joined: new Date().toISOString()
            };

            // Save user
            users.push(newUser);

            RB.set(RB.K.users, users);

            // Automatically log in after registration
            loginAndRedirect(newUser, registerForm);

        } catch (error) {

            console.error("Registration error:", error);

            showMessage(
                registerForm,
                "Unable to create your account. Please check browser storage."
            );

        }

    });

}

// =====================================
// LOGIN FORM
// Works on homepage popup and login.html
// =====================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", event => {

        event.preventDefault();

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

            // Find matching user
            const users = RB.get(RB.K.users, []);

            const user = users.find(account =>
                account.email.toLowerCase() === email &&
                account.password === password
            );

            if (!user) {

                showMessage(
                    loginForm,
                    "We couldn't match those details. Check them or create an account."
                );

                return;

            }

            // Save session and redirect
            loginAndRedirect(user, loginForm);

        } catch (error) {

            console.error("Login error:", error);

            showMessage(
                loginForm,
                "Unable to log in. Please try again."
            );

        }

    });

}
