'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { once } = require('node:events');
const { validateExpense } = require('../src/models/validateExpense');
const { validateExpenseRequest } = require('../src/controllers/validateExpenseRequest');

const good = { amountAgorot: 5025, date: '2026-11-09', categoryId: 1 };

test('Trusted categories and calendar boundaries', () => {
    for (const categoryId of [1, 2, 3, 4, 5]) {
        assert.equal(validateExpense({ ...good, categoryId }), null);
    }
    assert.equal(validateExpense(good, [2, 3]).field, 'categoryId');
    assert.equal(validateExpense({ ...good, date: '2000-02-29' }), null);
    assert.equal(validateExpense({ ...good, date: '1900-02-29' }).field, 'date');
    assert.equal(validateExpense({ ...good, amountAgorot: Infinity }).field, 'amountAgorot');
    assert.equal(validateExpense(Object.create(good)).field, 'amountAgorot');
});

test('POST validation before the simulated save', async t => {
    const app = express();
    const saved = [];
    // Isolated fixture. Production authentication and persistence belong to other tasks.
    app.use(express.json({ strict: false }));
    app.post('/api/expenses', validateExpenseRequest, (_req, res) => {
        saved.push(res.locals.expense);
        res.status(204).end();
    });
    const server = app.listen(0, '127.0.0.1');
    t.after(() => new Promise(resolve => server.close(resolve)));
    await once(server, 'listening');
    const url = 'http://127.0.0.1:' + server.address().port + '/api/expenses';

    async function post(data, suffix = '') {
        return fetch(url + suffix, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
    }

    const cases = [
        ['null', null, 'body'],
        ['array', [], 'body'],
        ['text', 'invalid', 'body'],
        ['owner in body', { ...good, userId: 2 }, 'userId'],
        ['owner in query', good, 'userId', '?userId=2'],
        ['unknown field', { ...good, notes: 'x' }, 'body']
    ];
    for (const key of Object.keys(good)) {
        const incomplete = { ...good };
        delete incomplete[key];
        cases.push(['missing ' + key, incomplete, key]);
    }
    const invalid = {
        amountAgorot: [0, -1, 0.5, '5025', true, null, Number.MAX_SAFE_INTEGER + 1],
        date: ['2026-02-30', '2026-02-29', '0000-01-01', '2026-13-01', '2026-04-31',
            '2026-1-01', '2026-11-09T00:00:00Z', '2026-11-09\n', null],
        categoryId: [0, 6, 1.2, '1', true, null]
    };
    for (const [key, values] of Object.entries(invalid)) {
        for (const value of values) {
            cases.push([key + ' = ' + JSON.stringify(value), { ...good, [key]: value }, key]);
        }
    }
    for (const [name, input, field, suffix] of cases) {
        await t.test(name, async () => {
            const response = await post(input, suffix);
            assert.equal(response.status, 400);
            const body = await response.json();
            assert.deepEqual(Object.keys(body).sort(), ['field', 'message']);
            assert.equal(body.field, field);
            assert.match(body.message, /[\u0590-\u05FF]/);
            assert.equal(saved.length, 0);
        });
    }
    for (const input of [good, { ...good, amountAgorot: 1, date: '2024-02-29', categoryId: 5 }]) {
        await t.test('valid ' + input.date, async () => {
            const before = saved.length;
            const response = await post(input);
            assert.equal(response.status, 204);
            assert.equal(saved.length, before + 1);
            assert.deepEqual(saved.at(-1), input);
        });
    }
});