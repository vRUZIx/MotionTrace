'use strict';
const { execFileSync } = require('node:child_process');
const { readdirSync } = require('node:fs');
const path = require('node:path');
const dir = path.join(__dirname, 'modules');
const suites = readdirSync(dir, { recursive: true })
  .filter((file) => file.endsWith('.test.cjs'))
  .map((file) => path.join(dir, file));
execFileSync(
  process.execPath,
  [
    '--test',
    '--test-concurrency=4',
    path.join(__dirname, 'contracts.test.cjs'),
    path.join(__dirname, 'http/events.test.cjs'),
    ...suites,
  ],
  { stdio: 'inherit' },
);
