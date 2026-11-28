// start-server.js — standalone server launcher (no TypeScript needed)
// This compiles and starts the server in a way compatible with Windows
process.chdir(__dirname);

// Set env vars from .env if present
const fs = require('fs');
const path = require('path');

try {
  const envFile = fs.readFileSync('.env', 'utf8');
  for (const line of envFile.split('\n')) {
    const m = line.match(/^(\w+)=(.*)$/);
    if (m) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch {}

// Start the compiled server
require('./dist/index.js');
