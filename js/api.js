"use strict";

// ==========================================
// RAILBITE FRONTEND API CONNECTION
// ==========================================

window.RailBiteAPI = {

    baseURL: ["localhost", "127.0.0.1"].includes(
        window.location.hostname
    )
        ? "http://127.0.0.1:3000/api"
        : "https://railbites-project-production.up.railway.app/api",

    // ==========================================
    // COMMON API REQUEST
    // ==========================================

    async request(endpoint, method = "GET", data = null) {

        const token = sessionStorage.getItem(
            "railbite_token"
        );

        const options = {
            method: method,
            headers: {
                "Content-Type": "application/json"
            }
        };

        if (token) {
            options.headers.Authorization =
                "Bearer " + token;
        }

        if (data !== null) {
            options.body = JSON.stringify(data);
        }

        let response;

        try {

            response = await fetch(
                this.baseURL + endpoint,
                options
            );

        } catch (error) {

            throw new Error(
                "Cannot connect to RailBite backend."
            );

        }

        const contentType =
            response.headers.get("content-type") || "";

        if (!contentType.includes("application/json")) {

            throw new Error(
                "Backend API is not connected correctly."
            );

        }

        const result = await response.json();

        if (!response.ok || result.success === false) {

            throw new Error(
                result.message || "Backend request failed."
            );

        }

        return result;
    },

    // ==========================================
    // AUTHENTICATION
    // ==========================================

    login(data) {
        return this.request("/login", "POST", data);
    },

    register(data) {
        return this.request("/register", "POST", data);
    },

    // ==========================================
    // FOOD ORDERS
    // ==========================================

    getOrders() {
        return this.request("/orders");
    },

    placeOrder(order) {
        return this.request("/orders", "POST", order);
    },

    updateOrder(id, status, vendor) {

        return this.request(
            "/orders/" + encodeURIComponent(id),
            "PUT",
            { status, vendor }
        );

    },

    // ==========================================
    // COMPLAINTS
    // ==========================================

    getComplaints() {
        return this.request("/complaints");
    },

    submitComplaint(complaint) {

        return this.request(
            "/complaints",
            "POST",
            complaint
        );

    },

    // ==========================================
    // HYGIENE INSPECTIONS
    // ==========================================

    getInspections() {
        return this.request("/inspections");
    },

    saveInspection(inspection) {

        return this.request(
            "/inspections",
            "POST",
            inspection
        );

    },

    // ==========================================
    // VENDORS AND RATINGS
    // ==========================================

    getVendors() {
        return this.request("/vendors");
    },

    getRatings() {
        return this.request("/ratings");
    },

    // ==========================================
    // DATABASE STATISTICS
    // ==========================================

    getStats() {
        return this.request("/stats");
    }

};

console.log("RailBite API connected:", RailBiteAPI.baseURL);