'use strict';

class UserRepository {
    constructor(db) {
        this.select = db.prepare(
            'SELECT id, username, passwordHash FROM Users WHERE username = ?'
        );
        this.insert = db.prepare(
            'INSERT INTO Users (username, passwordHash) VALUES (?, ?) ' +
            'ON CONFLICT(username) DO NOTHING'
        );
    }

    findByName(username) {
        return this.select.get(username);
    }

    create(username, passwordHash) {
        return this.insert.run(username, passwordHash).changes === 1;
    }
}

module.exports = { UserRepository };