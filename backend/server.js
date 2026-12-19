const express = require("express");
const cors = require("cors");
const path = require("path");
const crypto = require("crypto");
const db = require("./database");
const { createToken } = require("./middleware");
const { rateLimit } = require("express-rate-limit");

const app = express();
const PORT = process.env.PORT || 3000;

// ==========================================
// CORS CONFIGURATION
// ==========================================

app.use(cors({
    origin: [
        "https://railbite.netlify.app",
        "http://127.0.0.1:5500",
        "http://localhost:5500",
        "http://127.0.0.1:3000",
        "http://localhost:3000"
    ]
}));

app.use(express.json({ limit: "100kb" }));

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many attempts. Try again later."
    }
});

app.use("/api/login", authLimiter);
app.use("/api/register", authLimiter);
app.use("/api", require("./routes"));
const allowedRoles = [
    "passenger",
    "vendor", "expert"
];
function verifyInvitation(provided, expected) {

    if (!provided || !expected) {
        return false;
    }

    const suppliedHash = crypto
        .createHash("sha256")
        .update(provided)
        .digest();

    const expectedHash = crypto
        .createHash("sha256")
        .update(expected)
        .digest();

    return crypto.timingSafeEqual(
        suppliedHash,
        expectedHash
    );
}
// ==========================================
// PASSWORD SECURITY
// ==========================================

function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString("hex");

    const hash = crypto.scryptSync(
        password,
        salt,
        64
    ).toString("hex");

    return salt + ":" + hash;
}

function verifyPassword(password, storedPassword) {
    if (typeof storedPassword !== "string") {
        return false;
    }

    const [salt, hash] = storedPassword.split(":");

    if (!salt || !hash) return false;

    const suppliedHash = crypto.scryptSync(
        password,
        salt,
        64
    );

    const storedHash = Buffer.from(hash, "hex");

    return suppliedHash.length === storedHash.length &&
        crypto.timingSafeEqual(suppliedHash, storedHash);
}

// ==========================================
// BACKEND STATUS
// ==========================================

app.get("/api", (req, res) => {
    res.json({
        success: true,
        message: "RailBite Backend is Running!",
        database: "SQLite Connected"
    });
});

// ==========================================
// DATABASE STATUS
// ==========================================

app.get("/api/database", (req, res) => {
    const tables = db.prepare(`
        SELECT name FROM sqlite_master
        WHERE type = 'table'
        AND name NOT LIKE 'sqlite_%'
    `).all();

    res.json({
        success: true,
        tables: tables
    });
});

// ==========================================
// USER REGISTRATION
// ==========================================

app.post("/api/register", (req, res) => {
    try {
        const body = req.body || {};

        const name = String(body.name || "").trim();

        const email = String(body.email || "")
            .trim()
            .toLowerCase();

        const phone = String(body.phone || "").trim();

        const password = String(body.password || "");

        const role = String(body.role || "")
            .trim()
            .toLowerCase();

       const businessName = String(
    body.businessName || ""
).trim();

console.log("REGISTRATION CHECK:", {
    role: role,
    allowedRoles: allowedRoles,
    nameValid: name.length >= 2,
    emailValid: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
    phoneValid: /^[0-9+ -]{8,15}$/.test(phone),
    passwordValid: password.length >= 6 && password.length <= 128,
    roleValid: allowedRoles.includes(role)
});
        if (
            name.length < 2 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
            !/^[0-9+ -]{8,15}$/.test(phone) ||
            password.length < 6 ||
            password.length > 128 ||
            !allowedRoles.includes(role)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please enter valid registration details."
            });
        }
        const invitationCode = String(
    body.invitationCode || ""
).trim();

let verifiedBusinessName = "";

if (role === "vendor") {

    if (!verifyInvitation(
        invitationCode,
        process.env.VENDOR_INVITE_CODE
    )) {
        return res.status(403).json({
            success: false,
            message: "Invalid vendor invitation code."
        });
    }

    verifiedBusinessName = String(
        process.env.VENDOR_BUSINESS_NAME || ""
    ).trim();

    if (!verifiedBusinessName) {
        return res.status(503).json({
            success: false,
            message: "Vendor registration is unavailable."
        });
    }

    const existingVendor = db.prepare(`
        SELECT id FROM users
        WHERE role = 'vendor'
        AND LOWER(TRIM(businessName)) = LOWER(?)
    `).get(verifiedBusinessName);

    if (existingVendor) {
        return res.status(409).json({
            success: false,
            message: "This vendor is already registered."
        });
    }
}

if (role === "expert") {

    if (!verifyInvitation(
        invitationCode,
        process.env.EXPERT_INVITE_CODE
    )) {
        return res.status(403).json({
            success: false,
            message: "Invalid expert invitation code."
        });
    }
}

        const existingUser = db.prepare(`
            SELECT id FROM users WHERE email = ?
        `).get(email);

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "This email is already registered."
            });
        }

        const securePassword = hashPassword(password);

        const result = db.prepare(`
            INSERT INTO users
            (name, email, phone, password, role, businessName)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(
    name,
    email,
    phone,
    securePassword,
    role,
   role === "vendor"
    ? verifiedBusinessName
    : ""
);

        const user = db.prepare(`
            SELECT id, name, email, phone, role, businessName
            FROM users
            WHERE id = ?
        `).get(result.lastInsertRowid);

        console.log("New account registered:", role);

        res.status(201).json({
    success: true,
    message: "Registration successful!",
    token: createToken(user),
    user: user
});

    } catch (error) {
        console.error("Registration error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to register account."
        });
    }
});

// ==========================================
// USER LOGIN
// ==========================================

app.post("/api/login", (req, res) => {
    try {
        const body = req.body || {};

        const email = String(body.email || "")
            .trim()
            .toLowerCase();

        const password = String(body.password || "");

        if (!email || !password || password.length > 128) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid email and password."
            });
        }

        const user = db.prepare(`
            SELECT * FROM users WHERE email = ?
        `).get(email);

        if (
            !user ||
            !verifyPassword(password, user.password)
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        console.log("Account logged in:", user.role);

        res.json({
            success: true,
            message: "Login successful!",
            token: createToken(user),
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role,
                businessName: user.businessName
            }
        });

    } catch (error) {
        console.error("Login error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to log in."
        });
    }
});

// ==========================================
// DATABASE STATISTICS
// ==========================================

app.get("/api/stats", (req, res) => {
    try {
        res.json({
            success: true,

            users: db.prepare(
                "SELECT COUNT(*) AS total FROM users"
            ).get().total,

            orders: db.prepare(
                "SELECT COUNT(*) AS total FROM orders"
            ).get().total,

            inspections: db.prepare(
                "SELECT COUNT(*) AS total FROM inspections"
            ).get().total,

            complaints: db.prepare(
                "SELECT COUNT(*) AS total FROM complaints"
            ).get().total
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to retrieve statistics."
        });
    }
});

// ==========================================
// SERVE EXISTING FRONTEND
// ==========================================

const root = path.join(__dirname, "..");

app.use("/css", express.static(path.join(root, "css")));
app.use("/js", express.static(path.join(root, "js")));
app.use("/pages", express.static(path.join(root, "pages")));
app.use("/assets", express.static(path.join(root, "assets")));
app.use("/images", express.static(path.join(root, "images")));

app.get("/", (req, res) => {
    res.sendFile(path.join(root, "index.html"));
});

// ==========================================
// START SERVER
// ==========================================

app.listen(PORT, "0.0.0.0", () => {
    console.log("-----------------------------------");
    console.log("RAILBITE BACKEND STARTED");
    console.log(`Server running on port: ${PORT}`);
    console.log("Database: SQLite");
    console.log("Authentication API: Ready");
    console.log("-----------------------------------");
});