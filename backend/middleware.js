"use strict";

const jwt = require("jsonwebtoken");
const db = require("./database");
const path = require("path");
const fs = require("fs");

// Load local environment variables
const envPath = path.join(__dirname, ".env");

if (fs.existsSync(envPath)) {
    process.loadEnvFile(envPath);
}

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET is missing or invalid.");
}

// ==========================================
// GENERATE AUTHENTICATION TOKEN
// ==========================================

function createToken(user) {
    return jwt.sign(
        {
            sub: String(user.id)
        },
        JWT_SECRET,
        {
            algorithm: "HS256",
            expiresIn: "8h",
            issuer: "railbite"
        }
    );
}

// ==========================================
// VERIFY AUTHENTICATION TOKEN
// ==========================================

function authenticate(req, res, next) {

    const header = req.headers.authorization || "";

    if (!header.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Please log in first."
        });
    }

    const token = header.slice(7);

    let decoded;

    try {
        decoded = jwt.verify(token, JWT_SECRET, {
            algorithms: ["HS256"],
            issuer: "railbite"
        });

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Session expired or invalid. Please log in again."
        });
    }

    try {
        const user = db.prepare(`
            SELECT id, name, email, role, businessName
            FROM users
            WHERE id = ?
        `).get(Number(decoded.sub));

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Account not found."
            });
        }

        req.user = user;

        next();

    } catch (error) {
        console.error("Authentication database error:", error);

        return res.status(500).json({
            success: false,
            message: "Authentication unavailable."
        });
    }
}

// ==========================================
// ROLE-BASED ACCESS CONTROL
// ==========================================

function allowRoles(...roles) {

    return (req, res, next) => {

        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "Access denied."
            });
        }

        next();
    };
}

module.exports = {
    createToken,
    authenticate,
    allowRoles
};
