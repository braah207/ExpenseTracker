'use strict';

const { mkdirSync } = require('node:fs');
const path = require('node:path');
const { initializeDatabase } = require('../../database/et03/initialize.cjs');

const defaultDbPath = path.resolve(__dirname, '../../data/ExpenseTracker.db');

// Tests pass a separate absolute filename. Importing this module opens nothing.
function openDatabase(dbPath = defaultDbPath) {
    if (!path.isAbsolute(dbPath)) {
        throw new TypeError('An absolute SQLite path is required');
    }
    mkdirSync(path.dirname(dbPath), { recursive: true });
    return initializeDatabase(dbPath);
}

module.exports = { openDatabase };