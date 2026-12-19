const { DatabaseSync } = require("node:sqlite");
const path = require("path");
const fs = require("fs");

// ==========================================
// DATABASE CONFIGURATION
// ==========================================

const databaseDirectory =
    process.env.RAILWAY_VOLUME_MOUNT_PATH ||
    __dirname;

// Ensure database directory exists
fs.mkdirSync(databaseDirectory, {
    recursive: true
});

const databasePath = path.join(
    databaseDirectory,
    "railbite.db"
);

// Connect SQLite database
const db = new DatabaseSync(databasePath);

db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA busy_timeout = 5000;");

// ==========================================
// USERS TABLE
// ==========================================

db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        phone TEXT,
        password TEXT NOT NULL,
        role TEXT NOT NULL,
        businessName TEXT,
        joined TEXT DEFAULT CURRENT_TIMESTAMP
    )
`);

// ==========================================
// FOOD ORDERS TABLE
// ==========================================

db.exec(`
    CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        passenger TEXT,
        vendor TEXT,
        foodItem TEXT,
        quantity INTEGER DEFAULT 1,
        total REAL,
        status TEXT DEFAULT 'Pending',
        date TEXT DEFAULT CURRENT_TIMESTAMP
    )
`);

// ==========================================
// HYGIENE INSPECTIONS TABLE
// ==========================================

db.exec(`
    CREATE TABLE IF NOT EXISTS inspections (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        vendor TEXT NOT NULL,
        station TEXT NOT NULL,
        score INTEGER NOT NULL,
        checks TEXT,
        notes TEXT,
        date TEXT DEFAULT CURRENT_TIMESTAMP
    )
`);

// ==========================================
// COMPLAINTS TABLE
// ==========================================

db.exec(`
    CREATE TABLE IF NOT EXISTS complaints (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        passenger TEXT,
        vendor TEXT,
        type TEXT,
        text TEXT,
        status TEXT DEFAULT 'Pending',
        date TEXT DEFAULT CURRENT_TIMESTAMP
    )
`);

// ==========================================
// DATABASE STATUS
// ==========================================

console.log("-----------------------------------");
console.log("RailBite SQLite connected successfully!");
console.log("Database location:", databasePath);
console.log("Database tables created successfully!");
console.log("-----------------------------------");

module.exports = db;