'use strict';

class ExpenseRepository {
    constructor(db) {
        this.db = db;
    }

    // The caller supplies the authenticated owner and the validated ET-05 fields.
    save(userId, expense) {
        if (!Number.isSafeInteger(userId) || userId < 1) {
            throw new TypeError('A trusted account ID is required');
        }
        if (!expense || typeof expense !== 'object' || Array.isArray(expense)
            || 'userId' in expense) {
            throw new TypeError('Expense must not specify an owner');
        }

        const { categoryId, date, amountAgorot } = expense;
        if (!Number.isSafeInteger(categoryId) || categoryId < 1
            || typeof date !== 'string'
            || !Number.isSafeInteger(amountAgorot) || amountAgorot < 1) {
            throw new TypeError('Invalid expense fields');
        }

        const db = this.db;
        if (db.isTransaction) {
            throw new Error('save requires its own transaction');
        }

        let committing = false;
        try {
            db.exec('BEGIN IMMEDIATE');
            const row = db.prepare(`
                INSERT INTO Expenses (userId, categoryId, date, amountAgorot)
                VALUES (?, ?, ?, ?)
                RETURNING id, userId, categoryId, date, amountAgorot
            `).get(userId, categoryId, date, amountAgorot);
            if (!row) {
                throw new Error('Insert returned no row');
            }

            committing = true;
            db.exec('COMMIT');
            return { ...row };
        } catch (error) {
            // Only report a definite failure. Never retry an uncertain commit.
            if (db.isTransaction) {
                db.exec('ROLLBACK');
            } else if (committing) {
                throw error;
            }
            const failure = new Error('Expense could not be saved');
            failure.code = 'SAVE_FAILED';
            throw failure;
        }
    }
}

module.exports = { ExpenseRepository };