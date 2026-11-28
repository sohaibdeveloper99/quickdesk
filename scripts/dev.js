/**
 * Run API + Vite web together for local development.
 */
const { spawn } = require('child_process');
const path = require('path');

const root = path.join(__dirname, '..');

function run(cwd, command, args) {
  const child = spawn(command, args, {
    cwd,
    stdio: 'inherit',
    shell: true,
    env: process.env,
  });
  child.on('exit', (code) => {
    if (code && code !== 0) process.exitCode = code;
  });
  return child;
}

const api = run(path.join(root, 'api'), 'npm', ['run', 'dev']);
const web = run(path.join(root, 'web'), 'npm', ['run', 'dev']);

function shutdown() {
  api.kill();
  web.kill();
  process.exit();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
