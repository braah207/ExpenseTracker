'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomBytes } = require('node:crypto');
const { mkdtempSync, rmSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const { initializeDatabase } = require('../database/et03/initialize.cjs');
const { createApp } = require('../server');
const { requireSession } = require('../src/controllers/AuthController');

// Generated dummy credentials are never printed.
const freshPassword = () => ' סוד ' + randomBytes(18).toString('hex') + ' ';
const account = (username = 'noa') => ({ username, password: freshPassword() });
const header = (response, name) => response.headers.get(name) || '';

async function fixture(t) {
    const dir = mkdtempSync(join(tmpdir(), 'et18-'));
    const file = join(dir, 'test.db');
    let server, db, origin;
    async function start() {
        db = initializeDatabase(file);
        server = createApp(db).listen(0, '127.0.0.1');
        await once(server, 'listening');
        origin = 'http://127.0.0.1:' + server.address().port;
    }
    async function stop() {
        if (server?.listening) await new Promise(resolve => server.close(resolve));
        if (db?.isOpen) db.close();
    }
    t.after(async () => {
        await stop();
        rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
    });
    await start();

    async function call(path, { method = 'GET', body, cookie, source = origin,
        raw, type = 'application/json' } = {}) {
        const headers = {};
        if (source !== null) headers.Origin = source;
        if (cookie) headers.Cookie = cookie;
        const payload = raw ?? JSON.stringify(body);
        if (payload !== undefined) headers['Content-Type'] = type;
        const r = await fetch(origin + path, { method, headers, body: payload });
        const text = await r.text();
        if (path.startsWith('/api/')) {
            assert.equal(header(r, 'cache-control'), 'no-store');
            assert.ok(!/password|argon2|et\.sid|sessionId|stack|SQLITE_/i.test(text));
            if (body?.password) assert.ok(!text.includes(body.password));
        }
        return {
            status: r.status, headers: r.headers,
            body: header(r, 'content-type').includes('application/json') ? JSON.parse(text) : text,
            cookie: header(r, 'set-cookie').split(';')[0]
        };
    }

    const post = (route, body, cookie, extra = {}) =>
        call('/api/auth/' + route, { method: 'POST', body, cookie, ...extra });
    const me = cookie => call('/api/auth/me', { cookie });
    const count = () => db.prepare('SELECT COUNT(*) AS n FROM Users').get().n;
    const users = () => db.prepare('SELECT * FROM Users ORDER BY id').all();
    async function login(input) {
        const r = await post('login', input);
        assert.equal(r.status, 200);
        assert.ok(r.cookie.startsWith('et.sid='));
        return r.cookie;
    }
    return { call, post, me, count, users, login, restart: async () => { await stop(); await start(); } };
}

test('ET-02 page and ET-04 form remain public, database remains private', async t => {
    const f = await fixture(t);
    assert.equal((await f.call('/')).status, 200);
    assert.equal((await f.call('/expense-form/')).status, 200);
    assert.equal((await f.call('/data/ExpenseTracker.db')).status, 404);
    assert.equal((await f.call('/server.js')).status, 404);
});

test('Registration normalizes the name but does not sign in', async t => {
    const f = await fixture(t);
    const r = await f.post('register', account(' NoA '));
    assert.equal(r.status, 201);
    assert.deepEqual(r.body, { username: 'noa' });
    assert.ok(!r.cookie);
    assert.equal((await f.me()).status, 401);
    assert.equal(f.count(), 1);
});

test('Bad registration data cannot create users', async t => {
    const f = await fixture(t);
    const a = account();
    for (const bad of [
        {}, account('ab'), account('a'.repeat(33)), account('a-b'), account('שםשלי'),
        { ...a, password: 'x'.repeat(14) }, { ...a, password: 'x'.repeat(129) },
        { ...a, password: 15 }, { ...a, userId: 9 }
    ]) {
        assert.equal((await f.post('register', bad)).status, 400);
    }
    assert.equal(f.count(), 0);
});

test('Name and password boundaries including Hebrew and spaces', async t => {
    const f = await fixture(t);
    for (const [username, n] of [['u_1', 15], ['z'.repeat(32), 128]]) {
        const a = { username, password: ' ' + 'ש'.repeat(n - 2) + ' ' };
        assert.equal((await f.post('register', a)).status, 201);
        assert.equal((await f.post('login', a)).status, 200);
    }
});

test('Duplicate normalized name gives 409 without changing stored credentials', async t => {
    const f = await fixture(t);
    const a = account();
    await f.post('register', a);
    const before = f.users()[0].passwordHash;
    assert.equal((await f.post('register', account(' NOA '))).status, 409);
    assert.equal(f.count(), 1);
    assert.ok(f.users()[0].passwordHash === before);
    await f.login(a);
});

test('Concurrent registration has only one winner', async t => {
    const f = await fixture(t);
    const rs = await Promise.all([f.post('register', account()), f.post('register', account('NoA'))]);
    assert.deepEqual(rs.map(r => r.status).sort(), [201, 409]);
    assert.equal(f.count(), 1);
});

test('Distinct random Argon2id salts for identical input passwords', async t => {
    const f = await fixture(t);
    const a = account();
    await f.post('register', a);
    await f.post('register', { ...a, username: 'omer' });
    const hashes = f.users().map(row => row.passwordHash);
    assert.equal(hashes.length, 2);
    assert.ok(hashes.every(h => h.startsWith('$argon2id$') && !h.includes(a.password)));
    assert.ok(hashes[0].split('$')[4] !== hashes[1].split('$')[4]);
});

test('Wrong password, trimmed password and unknown name give identical 401', async t => {
    const f = await fixture(t);
    const a = account();
    await f.post('register', a);
    for (const bad of [account(), { ...a, password: a.password.trim() }, account('unknown')]) {
        const r = await f.post('login', bad);
        assert.equal(r.status, 401);
        assert.deepEqual(r.body, { error: 'INVALID_CREDENTIALS' });
        assert.ok(!r.cookie);
    }
    assert.equal((await f.me()).status, 401);
});

test('Login issues a fresh restricted cookie and me returns only the name', async t => {
    const f = await fixture(t);
    const a = account();
    await f.post('register', a);
    const r = await f.post('login', { ...a, username: ' NoA ' });
    assert.equal(r.status, 200);
    assert.deepEqual(r.body, { username: 'noa' });
    const attributes = header(r, 'set-cookie');
    for (const item of ['HttpOnly', 'SameSite=Strict', 'Path=/']) {
        assert.ok(attributes.includes(item));
    }
    assert.ok(!attributes.includes('noa'));
    const current = await f.me(r.cookie);
    assert.equal(current.status, 200);
    assert.deepEqual(current.body, { username: 'noa' });
    const second = await f.login(a);
    assert.ok(second !== r.cookie);
});

test('Active user cannot register or switch accounts directly', async t => {
    const f = await fixture(t);
    const a = account(), b = account('omer');
    await f.post('register', a);
    const cookie = await f.login(a);
    assert.equal((await f.post('register', b, cookie)).status, 409);
    assert.equal((await f.post('login', b, cookie)).status, 409);
    assert.deepEqual((await f.me(cookie)).body, { username: 'noa' });
    assert.equal(f.count(), 1);
});

test('Logout invalidates the cookie and is idempotent', async t => {
    const f = await fixture(t);
    const a = account();
    await f.post('register', a);
    const old = await f.login(a);
    const out = await f.post('logout', undefined, old);
    assert.equal(out.status, 204);
    assert.equal(out.body, '');
    assert.ok(header(out, 'set-cookie').includes('Expires='));
    assert.equal((await f.me(old)).status, 401);
    assert.equal((await f.post('logout')).status, 204);
    const fresh = await f.login(a);
    assert.ok(old !== fresh);
    assert.equal((await f.me(old)).status, 401);
});

test('Two clients stay separate and one logout does not end the other session', async t => {
    const f = await fixture(t);
    const a = account(), b = account('omer');
    await f.post('register', a);
    await f.post('register', b);
    const first = await f.login(a), second = await f.login(b);
    assert.deepEqual((await f.me(first)).body, { username: 'noa' });
    assert.deepEqual((await f.me(second)).body, { username: 'omer' });
    await f.post('logout', undefined, first);
    assert.equal((await f.me(first)).status, 401);
    assert.equal((await f.me(second)).status, 200);
});

test('Reopening the same SQLite file keeps the account, not the old session', async t => {
    const f = await fixture(t);
    const a = account();
    await f.post('register', a);
    const old = await f.login(a);
    await f.restart();
    assert.equal((await f.me(old)).status, 401);
    assert.equal(f.count(), 1);
    await f.login(a);
});

test('Missing and foreign origins fail on every state-changing route', async t => {
    const f = await fixture(t);
    const a = account();
    for (const source of [null, 'https://example.invalid']) {
        for (const route of ['register', 'login', 'logout']) {
            const r = await f.post(route, a, undefined, { source });
            assert.equal(r.status, 403);
        }
    }
    assert.equal(f.count(), 0);
});

test('Non-JSON, malformed and oversized bodies are rejected', async t => {
    const f = await fixture(t);
    const send = (raw, type) => f.post('register', undefined, undefined, { raw, type });
    assert.equal((await send('{}', 'text/plain')).status, 415);
    assert.equal((await send('{')).status, 400);
    assert.equal((await send(JSON.stringify({ x: 'a'.repeat(9000) }))).status, 413);
    assert.equal(f.count(), 0);
});

test('Repeated failed logins reach 429', async t => {
    const f = await fixture(t);
    for (let i = 0; i < 5; i++) {
        assert.equal((await f.post('login', account())).status, 401);
    }
    assert.equal((await f.post('login', account())).status, 429);
});

test('Expense and summary guards work without an expense implementation', async t => {
    const f = await fixture(t);
    const a = account(), data = { amountAgorot: 100, date: '2026-11-09', categoryId: 1 };
    const paths = ['/api/expenses?month=2026-11', '/api/summary?month=2026-11'];
    const blocked = async cookie => {
        for (const path of paths) assert.equal((await f.call(path, { cookie })).status, 401);
        assert.equal((await f.call('/api/expenses', { method: 'POST', body: data, cookie })).status, 401);
    };
    await blocked();
    await f.post('register', a);
    const cookie = await f.login(a);
    for (const path of paths) {
        assert.equal((await f.call(path + '&userId=9', { cookie })).status, 400);
    }
    const r = await f.call('/api/expenses', {
        method: 'POST', body: { ...data, userId: 9 }, cookie
    });
    assert.equal(r.status, 400);
    await f.post('logout', undefined, cookie);
    await blocked(cookie);
});

test('Only the server session provides the internal account ID', () => {
    const req = { session: { userId: 42, username: 'noa' }, query: {} };
    const res = { locals: {} };
    let calls = 0;
    requireSession(req, res, () => { calls++; });
    assert.equal(calls, 1);
    assert.deepEqual(res.locals, { userId: 42 });
});