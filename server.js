'use strict';

const http = require('node:http');
const path = require('node:path');
const { mkdirSync } = require('node:fs');
const { randomBytes } = require('node:crypto');
const express = require('express');
const session = require('express-session');
const { initializeDatabase } = require('./database/et03/initialize.cjs');
const { UserRepository } = require('./src/repositories/UserRepository');
const { AuthService } = require('./src/models/AuthService');
const { createAuthController, requireSession, cookieName } =
    require('./src/controllers/AuthController');

const host = '127.0.0.1';
const port = 3000;

function createApp(db) {
    const app = express();
    const service = new AuthService(new UserRepository(db));
    app.disable('x-powered-by');

    app.use('/api', (req, res, next) => {
        res.set('Cache-Control', 'no-store');
        const authority = host + ':' + req.socket.localPort;
        const writes = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
        if (req.get('Host') !== authority ||
            (writes && req.get('Origin') !== 'http://' + authority)) {
            return res.status(403).json({ error: 'ORIGIN_DENIED' });
        }
        if ((req.headers['transfer-encoding'] ||
            Number(req.headers['content-length']) > 0) && !req.is('application/json')) {
            return res.status(415).json({ error: 'JSON_REQUIRED' });
        }
        return next();
    });

    app.use('/api', express.json({ limit: '8kb', inflate: false }));

    // One local demo process. Its secret and sessions end when the process stops.
    app.use('/api', session({
        name: cookieName,
        secret: randomBytes(32).toString('hex'),
        resave: false,
        saveUninitialized: false,
        cookie: { httpOnly: true, sameSite: 'strict', path: '/', maxAge: 30 * 60_000 }
    }));

    app.use('/api/auth', createAuthController(service));
    app.use(['/api/expenses', '/api/summary'], requireSession);
    // Add authenticated expense routes here in later tasks.
    app.use('/api', (_req, res) => res.status(404).json({ error: 'NOT_FOUND' }));

    app.use(express.static(path.join(__dirname, 'public'), {
        dotfiles: 'ignore', index: 'index.html', redirect: false
    }));
    app.use((_req, res) => res.status(404).type('text/plain').send('Not found'));

    app.use((err, _req, res, next) => {
        if (res.headersSent) return next(err);
        const status = [400, 413, 415].includes(err.status) ? err.status : 500;
        res.status(status).json({ error: status === 500 ? 'SERVER_ERROR' : 'INVALID_BODY' });
    });
    return app;
}

if (require.main === module) {
    const dir = path.join(__dirname, 'data');
    mkdirSync(dir, { recursive: true });
    const db = initializeDatabase(path.join(dir, 'ExpenseTracker.db'));
    const server = http.createServer(createApp(db));
    server.once('close', () => db.close());
    server.on('error', error => {
        console.error('Server could not start:', error.code || 'UNKNOWN');
        process.exitCode = 1;
    });
    server.listen(port, host, () => {
        console.log('ExpenseTracker: http://' + host + ':' + port + '/');
    });
}

module.exports = { createApp };