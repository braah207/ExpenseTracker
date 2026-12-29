'use strict';

const http = require('node:http');
const path = require('node:path');
const express = require('express');

const host = '127.0.0.1';
const port = 3000;
const app = express();
const publicDir = path.join(__dirname, 'public');

app.disable('x-powered-by');
app.use(express.static(publicDir, {
    dotfiles: 'ignore',
    index: 'index.html',
    redirect: false
}));

app.use((_req, res) => {
    res.status(404).type('text/plain').send('Not found');
});

const server = http.createServer(app);

server.on('error', (error) => {
    console.error('Server could not start:', error.code || 'UNKNOWN');
    process.exitCode = 1;
});

server.listen(port, host, () => {
    console.log(`ExpenseTracker: http://${host}:${port}/`);
});