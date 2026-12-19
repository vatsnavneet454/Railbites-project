"use strict";

// RAILBITE BACKEND AUTHENTICATION
const API_URL = ["localhost", "127.0.0.1"].includes(
    window.location.hostname
)
    ? "http://127.0.0.1:3000/api"
    : "https://railbites-project-production.up.railway.app/api";

const dashboardRoutes = {
    passenger: "passenger-dashboard.html",
    vendor: "vendor-dashboard.html",
    expert: "expert-dashboard.html"
};

const allowedRoles = [
    "passenger",
    "vendor",
    "expert"
];

// DISPLAY MESSAGE

function showMessage(form, message, success = false) {
    const element = form.querySelector(".form-message");

    if (element) {
        element.textContent = message;
        element.className = success
            ? "form-message ok"
            : "form-message bad";
    } else {
        alert(message);
    }
}

// BACKEND REQUEST

async function apiRequest(endpoint, data) {
    const response = await fetch(API_URL + endpoint, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
    });

    const result = await response.json().catch(() => {
        throw new Error("Backend connection unavailable.");
    });

    if (!response.ok || !result.success) {
        throw new Error(result.message || "Request failed.");
    }

    return result;
}

// SAVE SESSION AND OPEN DASHBOARD

function loginAndRedirect(user, token, form) {

    if (!user || !token) {
        throw new Error("Authentication token missing.");
    }

    const role = String(user.role || "")
        .trim()
        .toLowerCase();

    const dashboard = dashboardRoutes[role];

    if (!dashboard) {
        throw new Error("Invalid account role.");
    }

    const session = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: role,
        businessName: user.businessName
    };

    sessionStorage.setItem("railbite_token", token);

    localStorage.setItem(
        "rb_session_v2",
        JSON.stringify(session)
    );

    localStorage.removeItem("wayfoodPassenger");
    localStorage.removeItem("wayfoodVendor");

    if (role === "passenger") {
        localStorage.setItem(
            "wayfoodPassenger",
            JSON.stringify(session)
        );
    }

    if (role === "vendor") {
        const businessName = user.businessName || user.name;

        localStorage.setItem(
            "wayfoodVendor",
            JSON.stringify({
                ...session,
                vendorName: businessName,
                businessName: businessName
            })
        );
    }

    showMessage(
        form,
        "Success! Opening your RailBite dashboard...",
        true
    );

    setTimeout(() => {
        window.location.href = "/pages/" + dashboard;
    }, 500);
}

// LOGIN FORM

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const formData = new FormData(loginForm);

        const email = String(formData.get("email") || "")
            .trim()
            .toLowerCase();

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

        const button = loginForm.querySelector('[type="submit"]');

        if (button) button.disabled = true;

        try {

            const result = await apiRequest("/login", {
                email,
                password
            });

            loginAndRedirect(
                result.user,
                result.token,
                loginForm
            );

        } catch (error) {

            showMessage(
                loginForm,
                error.message === "Failed to fetch"
                    ? "Unable to connect to RailBite server."
                    : error.message
            );

            if (button) button.disabled = false;
        }
    });
}

// REGISTER FORM

const registerForm = document.getElementById("registerForm");

if (registerForm) {

    const roleSelect = registerForm.querySelector('[name="role"]');

    const requestedRole = new URLSearchParams(
        window.location.search
    ).get("role");

    if (roleSelect) {

    

        if (allowedRoles.includes(requestedRole)) {
            roleSelect.value = requestedRole;
        }
    }

    registerForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const formData = new FormData(registerForm);

        const name = String(formData.get("name") || "").trim();

        const email = String(formData.get("email") || "")
            .trim()
            .toLowerCase();

        const phone = String(formData.get("phone") || "").trim();

        const role = String(formData.get("role") || "")
            .trim()
            .toLowerCase();

        const password = String(formData.get("password") || "");

        const confirmPassword = String(
            formData.get("confirmPassword") || ""
        );

        const invitationCode = String(
    formData.get("invitationCode") || ""
).trim();

if (
    (role === "vendor" || role === "expert") &&
    !invitationCode
) {
    showMessage(
        registerForm,
        "A valid invitation code is required."
    );
    return;
}

        if (name.length < 2) {
            showMessage(registerForm, "Please enter your full name.");
            return;
        }

        if (!email) {
            showMessage(registerForm, "Please enter your email.");
            return;
        }

        if (!/^[0-9+ -]{8,15}$/.test(phone)) {
            showMessage(registerForm, "Enter a valid mobile number.");
            return;
        }

        if (!allowedRoles.includes(role)) {
            showMessage(registerForm, "Please select a valid role.");
            return;
        }

        if (password.length < 6 || password.length > 128) {
            showMessage(
                registerForm,
                "Password must contain 6 to 128 characters."
            );
            return;
        }

        if (password !== confirmPassword) {
            showMessage(registerForm, "Passwords do not match.");
            return;
        }

        const button = registerForm.querySelector('[type="submit"]');

        if (button) button.disabled = true;

        try {

            const result = await apiRequest("/register", {
    name,
    email,
    phone,
    role,
    password,
    businessName,
    invitationCode
}); 

            loginAndRedirect(
                result.user,
                result.token,
                registerForm
            );

        } catch (error) {

            showMessage(
                registerForm,
                error.message === "Failed to fetch"
                    ? "Unable to connect to RailBite server."
                    : error.message
            );

            if (button) button.disabled = false;
        }
    });
}
// Show invitation code only for Vendor and Expert

function updateInvitationField() {
    const role = document.getElementById("registerRole");
    const label = document.getElementById("invitationLabel");
    const input = document.getElementById("invitationCode");

    if (!role || !label || !input) return;

    const needsInvitation =
        role.value === "vendor" ||
        role.value === "expert";

    label.style.display = needsInvitation ? "" : "none";
    input.style.display = needsInvitation ? "" : "none";

    input.required = needsInvitation;
    input.disabled = !needsInvitation;

    if (!needsInvitation) {
        input.value = "";
    }
}

document.getElementById("registerRole")
    ?.addEventListener("change", updateInvitationField);

document.addEventListener("click", function () {
    setTimeout(updateInvitationField, 0);
});

window.addEventListener("pageshow", updateInvitationField);

updateInvitationField();
console.log("RailBite authentication loaded successfully.");