// Prepares the project so it can run. Safe to run many times.
//   1. Checks the Node.js version
//   2. Creates server/.env and client/.env from the examples (if they do not exist)
//   3. Installs dependencies (only if they are missing or package-lock.json changed)
// Works on Windows, macOS and Linux. Used by start.sh, start.bat and "npm run setup".

import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const MIN_NODE = [22, 12];

function step(message) {
  console.log(`\x1b[36m›\x1b[0m ${message}`);
}

function fail(message) {
  console.error(`\x1b[31m✖ ${message}\x1b[0m`);
  process.exit(1);
}

// 1. Node version
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < MIN_NODE[0] || (major === MIN_NODE[0] && minor < MIN_NODE[1])) {
  fail(`Node.js ${MIN_NODE.join('.')} or newer is needed (you have ${process.versions.node}). Get it at https://nodejs.org`);
}
step(`Node.js ${process.versions.node}`);

// 2. .env files
for (const folder of ['server', 'client']) {
  const env = join(root, folder, '.env');
  if (!existsSync(env)) {
    copyFileSync(join(root, folder, '.env.example'), env);
    step(`Created ${folder}/.env from ${folder}/.env.example`);
  }
}

// 3. Dependencies
const modules = join(root, 'node_modules');
const marker = join(modules, '.package-lock.json'); // written by npm after every install
const lock = join(root, 'package-lock.json');
const needsInstall = !existsSync(marker) || statSync(lock).mtimeMs > statSync(marker).mtimeMs;

if (needsInstall) {
  step('Installing dependencies (first time takes about a minute)…');
  const result = spawnSync('npm', ['install', '--no-audit', '--no-fund'], { cwd: root, stdio: 'inherit', shell: true });
  if (result.status !== 0) fail('npm install failed. Read the error above.');
} else {
  step('Dependencies already installed');
}

console.log('\x1b[32m✔ Ready\x1b[0m');
