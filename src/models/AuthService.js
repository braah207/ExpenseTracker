'use strict';

const argon2 = require('argon2');
const options = {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1
};

function readCredentials(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input) ||
        Object.keys(input).length !== 2 ||
        !Object.hasOwn(input, 'username') || !Object.hasOwn(input, 'password') ||
        typeof input.username !== 'string' || typeof input.password !== 'string') {
        return null;
    }

    const name = input.username.trim();
    const password = input.password;
    const length = Array.from(password).length;
    if (!/^[A-Za-z0-9_]{3,32}$/.test(name) ||
        !password.isWellFormed() || length < 15 || length > 128) {
        return null;
    }
    return { username: name.toLowerCase(), password };
}

class AuthService {
    constructor(users) {
        this.users = users;
    }

    async register(input) {
        const credentials = readCredentials(input);
        if (!credentials) return { status: 400, body: { error: 'INVALID_INPUT' } };

        const { username, password } = credentials;
        // The library generates and encodes a new random salt for every account.
        const hash = await argon2.hash(password, options);
        if (!this.users.create(username, hash)) {
            return { status: 409, body: { error: 'NAME_TAKEN' } };
        }
        return { status: 201, body: { username } };
    }

    async authenticate(input) {
        const credentials = readCredentials(input);
        if (!credentials) return null;
        const { username, password } = credentials;
        const user = this.users.findByName(username);
        if (!user) {
            // Also perform Argon2 work for an unknown name.
            await argon2.hash(password, options);
            return null;
        }
        if (!await argon2.verify(user.passwordHash, password)) return null;
        return { id: user.id, username: user.username };
    }
}

module.exports = { AuthService };