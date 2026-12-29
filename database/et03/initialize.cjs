// JavaScript source code
const { DatabaseSync } = require('node:sqlite');

function initializeDatabase(dbPath) {
    const db = new DatabaseSync(dbPath);
    db.exec('PRAGMA foreign_keys = ON;');
    db.exec(`
    CREATE TABLE IF NOT EXISTS Users (
        id INTEGER PRIMARY KEY,
username TEXT NOT NULL UNIQUE,
passwordHash TEXT NOT NULL
    );
`);
    db.exec(`
    CREATE TABLE IF NOT EXISTS Categories (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL UNIQUE
    );
`);
    const insertCategory = db.prepare(`
    INSERT INTO Categories (id, name)
    VALUES (?, ?)
    ON CONFLICT(id) DO NOTHING
`);

    insertCategory.run(1, 'מזון');
    insertCategory.run(2, 'תחבורה');
    insertCategory.run(3, 'קניות');
    insertCategory.run(4, 'בילוי');
    insertCategory.run(5, 'אחר');
    db.exec(`
    CREATE TABLE IF NOT EXISTS Expenses (
        id INTEGER PRIMARY KEY,
        userId INTEGER NOT NULL,
        categoryId INTEGER NOT NULL,
        date TEXT NOT NULL
            CHECK (
                date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
                AND date IS date(date, '+0 days')
            ),
        amountAgorot INTEGER NOT NULL
            CHECK (
                typeof(amountAgorot) = 'integer'
                AND amountAgorot > 0
            ),
        FOREIGN KEY (userId) REFERENCES Users(id),
        FOREIGN KEY (categoryId) REFERENCES Categories(id)
    );
`);
    db.exec(`
    CREATE INDEX IF NOT EXISTS idx_expenses_user_date
    ON Expenses (userId, date);
`);
    return db;
}

module.exports = { initializeDatabase };