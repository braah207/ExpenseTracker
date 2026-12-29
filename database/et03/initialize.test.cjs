// JavaScript source code
const { initializeDatabase } = require('./initialize.cjs');
const { test } = require('node:test');
const { mkdtempSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const assert = require('node:assert/strict');

test('open and close temporary SQLite database', () => {
	const tempDir = mkdtempSync(join(tmpdir(), 'et03-'));
	const dbPath = join(tempDir, 'test.db');
	const db = initializeDatabase(dbPath);
	assert.equal(db.prepare('PRAGMA foreign_keys').get().foreign_keys, 1);
	const columns = db.prepare('PRAGMA table_info(Users)').all();
	assert.deepEqual(columns.map(column => column.name),
		['id', 'username', 'passwordHash']);
	assert.equal(columns[0].pk, 1);
	assert.equal(columns[1].notnull, 1);
	assert.equal(columns[2].notnull, 1);
	const insertUser = db.prepare(
		'INSERT INTO Users (username, passwordHash) VALUES (?, ?)'
	);

	insertUser.run('Shafaa'.trim().toLowerCase(), 'test-hash-1');

	assert.throws(() => {
		insertUser.run(' SHAFAA '.trim().toLowerCase(), 'test-hash-2');
	}, /UNIQUE constraint failed/);
	const categories = db.prepare(
		'SELECT id, name FROM Categories ORDER BY id'
	).all();

	assert.deepEqual(
		categories.map(c => [c.id, c.name]),
		[
			[1, 'מזון'],
			[2, 'תחבורה'],
			[3, 'קניות'],
			[4, 'בילוי'],
			[5, 'אחר']
		]
	);
	const indexes = db.prepare("PRAGMA index_list('Expenses')").all();
	const index = indexes.find(i => i.name === 'idx_expenses_user_date');

	assert.ok(index, 'Expense index is missing');
	assert.equal(index.unique, 0);

	const indexColumns = db.prepare(
		"PRAGMA index_info('idx_expenses_user_date')"
	).all();

	assert.deepEqual(indexColumns.map(c => c.name), ['userId', 'date']);
	const noaId = insertUser.run('noa', 'test-hash-3').lastInsertRowid;
	const omerId = insertUser.run('omer', 'test-hash-4').lastInsertRowid;

	assert.notEqual(noaId, omerId);

	const countExpenses = db.prepare(
		'SELECT COUNT(*) AS total FROM Expenses WHERE userId = ?'
	);

	assert.equal(countExpenses.get(noaId).total, 0);
	assert.equal(countExpenses.get(omerId).total, 0);
	const insertExpense = db.prepare(`
    INSERT INTO Expenses (userId, categoryId, date, amountAgorot)
    VALUES (?, ?, ?, ?)
`);

	insertExpense.run(noaId, 1, '2026-11-09', 10000);
	insertExpense.run(noaId, 1, '2026-11-09', 5000);

	assert.equal(countExpenses.get(noaId).total, 2);
	assert.equal(countExpenses.get(omerId).total, 0);
	insertExpense.run(omerId, 2, '2026-11-09', 8000);

	const sumExpenses = db.prepare(`
    SELECT SUM(amountAgorot) AS total
    FROM Expenses
    WHERE userId = ?
`);

	assert.equal(countExpenses.get(noaId).total, 2);
	assert.equal(countExpenses.get(omerId).total, 1);

	assert.equal(sumExpenses.get(noaId).total, 15000);
	assert.equal(sumExpenses.get(omerId).total, 8000);
	const getExpenses = db.prepare(
		'SELECT * FROM Expenses ORDER BY id'
	);

	const originalExpenses = getExpenses.all();

	assert.throws(() => {
		insertExpense.run(null, 1, '2026-11-09', 5000);
	}, /NOT NULL constraint failed: Expenses.userId/);

	assert.deepEqual(getExpenses.all(), originalExpenses);
	const missingUserId = db.prepare(
		'SELECT MAX(id) + 1 AS id FROM Users'
	).get().id;

	assert.throws(() => {
		insertExpense.run(missingUserId, 1, '2026-11-09', 5000);
	}, /FOREIGN KEY constraint failed/);

	assert.deepEqual(getExpenses.all(), originalExpenses);
	assert.throws(() => {
		insertExpense.run(noaId, null, '2026-11-09', 5000);
	}, /NOT NULL constraint failed: Expenses.categoryId/);

	assert.deepEqual(getExpenses.all(), originalExpenses);
	const missingCategoryId = db.prepare(
		'SELECT MAX(id) + 1 AS id FROM Categories'
	).get().id;

	assert.throws(() => {
		insertExpense.run(noaId, missingCategoryId, '2026-11-09', 5000);
	}, /FOREIGN KEY constraint failed/);

	assert.deepEqual(getExpenses.all(), originalExpenses);
	assert.throws(() => {
		insertExpense.run(noaId, 1, null, 5000);
	}, /NOT NULL constraint failed: Expenses.date/);

	assert.deepEqual(getExpenses.all(), originalExpenses);
	assert.throws(() => {
		insertExpense.run(noaId, 1, '2026-11-09', null);
	}, /NOT NULL constraint failed: Expenses.amountAgorot/);

	assert.deepEqual(getExpenses.all(), originalExpenses);
	for (const amount of [0, -1, 1.5, 'abc']) {
		assert.throws(() => {
			insertExpense.run(noaId, 1, '2026-11-09', amount);
		}, /CHECK constraint failed/);

		assert.deepEqual(getExpenses.all(), originalExpenses);
	}
	const originalUsers = db.prepare(
		'SELECT id, username FROM Users ORDER BY id'
	).all();

	const originalCategories = db.prepare(
		'SELECT id, name FROM Categories ORDER BY id'
	).all();
	db.close();
	const reopened = initializeDatabase(dbPath);

	assert.deepEqual(
		reopened.prepare('SELECT id, username FROM Users ORDER BY id').all(),
		originalUsers
	);

	assert.deepEqual(
		reopened.prepare('SELECT id, name FROM Categories ORDER BY id').all(),
		originalCategories
	);

	assert.deepEqual(
		reopened.prepare('SELECT * FROM Expenses ORDER BY id').all(),
		originalExpenses
	);
	assert.equal(
		reopened.prepare('PRAGMA foreign_keys').get().foreign_keys,
		1
	);

	assert.throws(() => {
		reopened.prepare(
			'INSERT INTO Expenses (userId, categoryId, date, amountAgorot) VALUES (?, ?, ?, ?)'
		).run(missingUserId, 1, '2026-11-09', 5000);
	}, /FOREIGN KEY constraint failed/);

	assert.deepEqual(
		reopened.prepare('SELECT * FROM Expenses ORDER BY id').all(),
		originalExpenses
	);
	reopened.close();
});