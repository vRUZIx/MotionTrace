'use strict';
const crypto = require('node:crypto');
const derive = require('node:util').promisify(crypto.scrypt);
const uid = () => crypto.randomUUID(),
  token = () => crypto.randomBytes(32).toString('hex');
const digest = (s) => crypto.createHash('sha256').update(s).digest('hex');
const password = (p, s) => derive(p, s, 64, { N: 131072, r: 8, p: 1, maxmem: 160 * 1024 * 1024 });
module.exports = { uid, token, digest, password };
