'use strict';

const express = require('express');
const { rateLimit } = require('express-rate-limit');

const cookieName = 'et.sid';

function requireSession(req, res, next) {
    const id = req.session?.userId;
    if (!Number.isSafeInteger(id) || id < 1) {
        return res.status(401).json({ error: 'LOGIN_REQUIRED' });
    }
    if (Object.hasOwn(req.query, 'userId') ||
        (req.body != null && Object.hasOwn(req.body, 'userId'))) {
        return res.status(400).json({ field: 'userId', message: 'אין לשלוח מזהה משתמש' });
    }
    res.locals.userId = id;
    return next();
}

function guestOnly(req, res, next) {
    if (req.session.userId != null) {
        return res.status(409).json({ error: 'LOGOUT_FIRST' });
    }
    return next();
}

function sessionAction(req, action) {
    return new Promise((resolve, reject) => {
        req.session[action](err => err ? reject(err) : resolve());
    });
}

function createAuthController(service) {
    const router = express.Router();
    const attempts = rateLimit({
        windowMs: 60_000,
        limit: 5,
        skipSuccessfulRequests: true,
        standardHeaders: 'draft-7',
        legacyHeaders: false,
        message: { error: 'TOO_MANY_ATTEMPTS' }
    });

    router.post('/register', guestOnly, async (req, res) => {
        const result = await service.register(req.body);
        res.status(result.status).json(result.body);
    });

    router.post('/login', guestOnly, attempts, async (req, res) => {
        const user = await service.authenticate(req.body);
        if (!user) return res.status(401).json({ error: 'INVALID_CREDENTIALS' });
        await sessionAction(req, 'regenerate');
        req.session.userId = user.id;
        req.session.username = user.username;
        await sessionAction(req, 'save');
        return res.status(200).json({ username: user.username });
    });

    router.get('/me', requireSession, (req, res) => {
        res.json({ username: req.session.username });
    });

    router.post('/logout', async (req, res) => {
        await sessionAction(req, 'destroy');
        res.clearCookie(cookieName, { path: '/', httpOnly: true, sameSite: 'strict' });
        res.status(204).end();
    });

    return router;
}

module.exports = { createAuthController, requireSession, cookieName };