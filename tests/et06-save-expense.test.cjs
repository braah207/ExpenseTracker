'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openDatabase } = require('../src/repositories/openDatabase.cjs');
const { ExpenseRepository } = require('../src/repositories/ExpenseRepository.cjs');

function fixture(t) {
    const parent = fs.realpathSync(os.tmpdir());
    const root = fs.mkdtempSync(path.join(parent, 'et06-'));
    const file = path.join(root, 'data', 'ExpenseTracker.db');
    let db;
    t.after(() => {
        if (db?.isOpen) db.close();
        const actual = fs.realpathSync(root);
        assert.equal(actual, root);
        assert.equal(path.dirname(actual), parent);
        assert.ok(path.basename(actual).startsWith('et06-'));
        fs.rmSync(actual, { recursive: true, force: true });
    });

    assert.equal(fs.existsSync(path.dirname(file)), false);
    db = openDatabase(file);
    const addUser = db.prepare('INSERT INTO Users (username, passwordHash) VALUES (?, ?)');
    const noa = addUser.run('noa', 'fixture-only-a').lastInsertRowid;
    const omer = addUser.run('omer', 'fixture-only-b').lastInsertRowid;

    return {
        file, noa, omer,
        get db() { return db; },
        get repo() { return new ExpenseRepository(db); },
        reopen() {
            db.close();
            db = openDatabase(file);
        },
        rows() {
            return db.prepare('SELECT * FROM Expenses ORDER BY id').all()
                .map(row => ({ ...row }));
        },
        totals(userId) {
            return {
                ...db.prepare(`
                SELECT COUNT(*) AS count, COALESCE(SUM(amountAgorot), 0) AS total
                FROM Expenses WHERE userId = ?
            `).get(userId)
            };
        }
    };
}

function expense(amountAgorot = 5025) {
    return { amountAgorot, date: '2026-11-09', categoryId: 1 };
}

test('01 creates the missing folder and reuses the ET-03 schema', t => {
    const f = fixture(t);
    assert.ok(fs.existsSync(f.file));
    assert.equal(f.db.prepare('PRAGMA foreign_keys').get().foreign_keys, 1);
    assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM Categories').get().n, 5);
    assert.deepEqual(f.rows(), []);
});

test('02 saves 50.25 as 5025 once and preserves it after reopening', t => {
    const f = fixture(t);
    const saved = f.repo.save(f.noa, expense());
    assert.ok(Number.isSafeInteger(saved.id) && saved.id > 0);
    assert.deepEqual(saved, { id: saved.id, userId: f.noa, ...expense() });
    assert.equal(f.db.isTransaction, false);
    assert.deepEqual(f.rows(), [saved]);
    f.reopen();
    assert.deepEqual(f.rows(), [saved]);
});

test('03 two owners on the same date stay separate', t => {
    const f = fixture(t);
    f.repo.save(f.noa, expense(10000));
    f.repo.save(f.noa, expense(5000));
    f.repo.save(f.omer, { ...expense(8000), categoryId: 2 });
    f.reopen();
    assert.deepEqual(f.totals(f.noa), { count: 2, total: 15000 });
    assert.deepEqual(f.totals(f.omer), { count: 1, total: 8000 });
});

test('04 missing or invalid owner arguments cannot create a row', t => {
    const f = fixture(t);
    for (const id of [undefined, null, 0, -1, 1.5, String(f.noa)]) {
        assert.throws(() => f.repo.save(id, expense()), TypeError);
    }
    assert.deepEqual(f.rows(), []);
});

test('05 rejects an owner inside the expense, even if it matches', t => {
    const f = fixture(t);
    for (const id of [f.noa, f.omer, null]) {
        assert.throws(() => f.repo.save(f.noa, { ...expense(), userId: id }), TypeError);
    }
    assert.deepEqual(f.rows(), []);
});

test('06 invalid amounts do not change an existing row', t => {
    const f = fixture(t);
    const original = f.repo.save(f.noa, expense());
    for (const value of [0, -1, 1.5, '5025', null, Number.MAX_SAFE_INTEGER + 1]) {
        assert.throws(() => f.repo.save(f.noa, expense(value)), TypeError);
        assert.deepEqual(f.rows(), [original]);
    }
});

test('07 SQLite rejects a missing account, unknown category and impossible date', t => {
    const f = fixture(t);
    for (const [id, input] of [
        [f.omer + 100, expense()],
        [f.noa, { ...expense(), categoryId: 999 }],
        [f.noa, { ...expense(), date: '2026-02-30' }]
    ]) {
        assert.throws(() => f.repo.save(id, input), { code: 'SAVE_FAILED' });
        assert.equal(f.db.isTransaction, false);
        assert.deepEqual(f.rows(), []);
    }
});

test('08 a failed write rolls back. One explicit retry moves 100 to 150', t => {
    const f = fixture(t);
    const original = f.repo.save(f.noa, expense(10000));
    // FAIL after INSERT leaves the attempted row for our rollback to undo.
    f.db.exec(`
        CREATE TEMP TRIGGER fail_for_et06 AFTER INSERT ON Expenses
        BEGIN
            SELECT RAISE(FAIL, 'private-test-detail');
        END;
    `);
    assert.throws(() => f.repo.save(f.noa, expense(5000)), error => {
        assert.equal(error.code, 'SAVE_FAILED');
        assert.doesNotMatch(error.message, /private-test-detail|SQLITE/i);
        return true;
    });
    assert.equal(f.db.isTransaction, false);
    assert.deepEqual(f.rows(), [original]);
    f.db.exec('DROP TRIGGER temp.fail_for_et06');
    f.reopen();
    assert.deepEqual(f.totals(f.noa), { count: 1, total: 10000 });
    const retry = f.repo.save(f.noa, expense(5000));
    f.reopen();
    assert.deepEqual(f.rows(), [original, retry]);
    assert.deepEqual(f.totals(f.noa), { count: 2, total: 15000 });
});

test('09 a caller-owned transaction is never committed or rolled back by save', t => {
    const f = fixture(t);
    f.db.exec('BEGIN');
    assert.throws(() => f.repo.save(f.noa, expense()), /own transaction/);
    assert.equal(f.db.isTransaction, true);
    assert.deepEqual(f.rows(), []);
    f.db.exec('ROLLBACK');
});