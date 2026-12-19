
"use strict";

const express = require("express");
const db = require("./database");

const {
    authenticate,
    allowRoles
} = require("./middleware");

const router = express.Router();

// ==========================================
// ERROR HANDLING
// ==========================================

function handleError(res, error) {
    console.error(error);

    res.status(500).json({
        success: false,
        message: "Database operation failed."
    });
}

function clean(value) {
    return typeof value === "string"
        ? value.trim()
        : "";
}

// ==========================================
// VENDOR IDENTITY CHECK
// ==========================================

function vendorIdentity(req, res, next) {

    if (req.user.role !== "vendor") {
        return next();
    }

    const name = clean(req.user.businessName);

    if (!name) {
        return res.status(403).json({
            success: false,
            message: "Vendor business name is missing."
        });
    }

    try {

        const row = db.prepare(`
            SELECT COUNT(*) AS total
            FROM users
            WHERE role = 'vendor'
            AND LOWER(TRIM(businessName)) = LOWER(?)
        `).get(name);

        if (row.total !== 1) {
            return res.status(403).json({
                success: false,
                message: "Vendor identity requires verification."
            });
        }

        req.vendorName = name;

        next();

    } catch (error) {
        handleError(res, error);
    }
}

// ==========================================
// GET FOOD ORDERS
// ==========================================

router.get(
    "/orders",
    authenticate,
    allowRoles("passenger", "vendor"),
    vendorIdentity,
    (req, res) => {

        try {

            const field = req.user.role === "vendor"
                ? "vendor"
                : "passenger";

            const identity = req.user.role === "vendor"
                ? req.vendorName
                : req.user.email;

            const orders = db.prepare(`
                SELECT id, passenger, vendor,
                       foodItem AS food,
                       total AS price,
                       quantity, status, date
                FROM orders
                WHERE ${field} = ?
                ORDER BY id ASC
            `).all(identity);

            res.json(orders);

        } catch (error) {
            handleError(res, error);
        }
    }
);

// ==========================================
// PLACE FOOD ORDER
// ==========================================

router.post(
    "/orders",
    authenticate,
    allowRoles("passenger"),
    (req, res) => {

        try {

            const body = req.body || {};

            const vendor = clean(body.vendor);
            const food = clean(body.food);
            const price = Number(body.price);

            if (
                !vendor ||
                !food ||
                !Number.isFinite(price) ||
                price <= 0 ||
                price > 10000
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid order details."
                });
            }

            const result = db.prepare(`
                INSERT INTO orders
                (passenger, vendor, foodItem,
                 quantity, total, status, date)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `).run(
                req.user.email,
                vendor,
                food,
                1,
                price,
                "Placed (demo)",
                new Date().toLocaleString("en-IN")
            );

            console.log("New food order saved");

            res.status(201).json({
                success: true,
                id: Number(result.lastInsertRowid)
            });

        } catch (error) {
            handleError(res, error);
        }
    }
);

// ==========================================
// UPDATE ORDER STATUS
// ==========================================

router.put(
    "/orders/:id",
    authenticate,
    allowRoles("vendor"),
    vendorIdentity,
    (req, res) => {

        try {

            const status = clean(req.body?.status);
            const id = Number(req.params.id);

            const allowedStatuses = [
                "Placed (demo)",
                "Preparing",
                "Ready",
                "Completed",
                "Cancelled"
            ];

            if (
                !allowedStatuses.includes(status) ||
                !Number.isSafeInteger(id) ||
                id <= 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid order update."
                });
            }

            const result = db.prepare(`
                UPDATE orders
                SET status = ?
                WHERE id = ? AND vendor = ?
            `).run(
                status,
                id,
                req.vendorName
            );

            if (!result.changes) {
                return res.status(404).json({
                    success: false,
                    message: "Order not found."
                });
            }

            console.log("Order status updated:", status);

            res.json({
                success: true
            });

        } catch (error) {
            handleError(res, error);
        }
    }
);

// ==========================================
// GET COMPLAINTS
// ==========================================

router.get(
    "/complaints",
    authenticate,
    allowRoles("passenger", "vendor", "expert"),
    vendorIdentity,
    (req, res) => {

        try {

            let complaints;

            if (req.user.role === "expert") {

                complaints = db.prepare(`
                    SELECT * FROM complaints
                    ORDER BY id ASC
                `).all();

            } else if (req.user.role === "vendor") {

                complaints = db.prepare(`
                    SELECT * FROM complaints
                    WHERE vendor = ?
                    ORDER BY id ASC
                `).all(req.vendorName);

            } else {

                complaints = db.prepare(`
                    SELECT * FROM complaints
                    WHERE passenger = ?
                    ORDER BY id ASC
                `).all(req.user.email);

            }

            res.json(complaints);

        } catch (error) {
            handleError(res, error);
        }
    }
);

// ==========================================
// SUBMIT COMPLAINT
// ==========================================

router.post(
    "/complaints",
    authenticate,
    allowRoles("passenger"),
    (req, res) => {

        try {

            const body = req.body || {};

            const vendor = clean(body.vendor);
            const type = clean(body.type);
            const text = clean(body.text);

            if (
                !vendor ||
                !type ||
                !text ||
                text.length > 2000
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Complete all complaint details."
                });
            }

            const result = db.prepare(`
                INSERT INTO complaints
                (passenger, vendor, type,
                 text, status, date)
                VALUES (?, ?, ?, ?, ?, ?)
            `).run(
                req.user.email,
                vendor,
                type,
                text,
                "Submitted (demo)",
                new Date().toLocaleString("en-IN")
            );

            console.log("New complaint saved");

            res.status(201).json({
                success: true,
                id: Number(result.lastInsertRowid)
            });

        } catch (error) {
            handleError(res, error);
        }
    }
);

// ==========================================
// GET HYGIENE INSPECTIONS
// ==========================================

router.get(
    "/inspections",
    authenticate,
    allowRoles("expert"),
    (req, res) => {

        try {

            const rows = db.prepare(`
                SELECT * FROM inspections
                ORDER BY id ASC
            `).all();

            const inspections = rows.map(item => {

                let checks = [];

                try {
                    checks = JSON.parse(
                        item.checks || "[]"
                    );
                } catch {
                    checks = [];
                }

                return {
                    ...item,
                    checks
                };
            });

            res.json(inspections);

        } catch (error) {
            handleError(res, error);
        }
    }
);

// ==========================================
// SAVE HYGIENE INSPECTION
// ==========================================

router.post(
    "/inspections",
    authenticate,
    allowRoles("expert"),
    (req, res) => {

        try {

            const body = req.body || {};

            const vendor = clean(body.vendor);
            const station = clean(body.station);
            const notes = clean(body.notes);
            const checks = body.checks;

            const allowedChecks = [
                "Preparation area clean",
                "Food storage appropriate",
                "Staff hygiene maintained",
                "Ingredients checked",
                "Utensils sanitised"
            ];

            if (
                !vendor ||
                !station ||
                !notes ||
                notes.length > 2000 ||
                !Array.isArray(checks) ||
                !checks.every(
                    check => allowedChecks.includes(check)
                )
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid inspection details."
                });
            }

            const validChecks = [...new Set(checks)];

            const score = validChecks.length * 20;

            const result = db.prepare(`
                INSERT INTO inspections
                (vendor, station, score,
                 checks, notes, date)
                VALUES (?, ?, ?, ?, ?, ?)
            `).run(
                vendor,
                station,
                score,
                JSON.stringify(validChecks),
                notes,
                new Date().toLocaleString("en-IN")
            );

            console.log(
                "Hygiene inspection saved:",
                score + "%"
            );

            res.status(201).json({
                success: true,
                id: Number(result.lastInsertRowid),
                score
            });

        } catch (error) {
            handleError(res, error);
        }
    }
);

// ==========================================
// GET REGISTERED VENDORS
// ==========================================

router.get(
    "/vendors",
    authenticate,
    (req, res) => {

        try {

            const vendors = db.prepare(`
                SELECT id, name, businessName
                FROM users
                WHERE role = 'vendor'
            `).all();

            res.json(vendors);

        } catch (error) {
            handleError(res, error);
        }
    }
);

// ==========================================
// GET LATEST HYGIENE RATINGS
// ==========================================

router.get("/ratings", (req, res) => {

    try {

        const ratings = db.prepare(`
            SELECT vendor, station, score, date
            FROM inspections
            WHERE id IN (
                SELECT MAX(id)
                FROM inspections
                GROUP BY vendor
            )
        `).all();

        res.json(ratings);

    } catch (error) {
        handleError(res, error);
    }
});

module.exports = router;
