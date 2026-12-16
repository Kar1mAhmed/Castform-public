#!/usr/bin/env node
// One-command local setup for Castform.
//
//   npm run setup                      full setup
//   node scripts/setup.mjs --skip-install --skip-migrations
//
// Safe to run any number of times: it only creates what is missing and
// never overwrites a value that already exists in .dev.vars.
// No dependencies beyond Node itself, so it works before `npm install`.

import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const EXAMPLE = join(ROOT, '.dev.vars.example');
const DEV_VARS = join(ROOT, '.dev.vars');
const MIN_NODE_MAJOR = 22;
const DB_NAME = 'castform-voice';
const WINDOWS_DOC = 'docs/getting-started.md#windows-smart-app-control-blocks-wrangler';

const args = new Set(process.argv.slice(2));
const isWindows = process.platform === 'win32';

// Values the script generates when they are empty. Never overwritten.
const GENERATED = {
  // Auth.js session signing secret.
  AUTH_SECRET: () => randomBytes(32).toString('base64'),
  // AES-256-GCM key for stored Google tokens: must be 64 hex characters.
  ENCRYPTION_KEY: () => randomBytes(32).toString('hex'),
};

// Optional keys grouped by the feature they unlock.
const FEATURES = [
  ['Google sign-in & Calendar booking', ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET']],
  ['Voice agents, calls & phone numbers (Vapi)', ['VAPI_PRIVATE_KEY']],
  ['Website summaries (Gemini)', ['GEMINI_API_KEY']],
  ['Transactional email (Resend)', ['RESEND_API_KEY', 'EMAIL_FROM']],
  ['Billing (Stripe)', ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET']],
  ['Admin page (/admin)', ['ADMIN_USERNAME', 'ADMIN_PASSWORD']],
];

const color = (code) => (s) => (process.stdout.isTTY ? `\x1b[${code}m${s}\x1b[0m` : s);
const bold = color(1);
const green = color(32);
const yellow = color(33);
const red = color(31);
const dim = color(2);

const step = (msg) => console.log(`\n${bold('>')} ${msg}`);
const ok = (msg) => console.log(`  ${green('ok')}  ${msg}`);
const warn = (msg) => console.log(`  ${yellow('!!')}  ${msg}`);
const fail = (msg) => console.log(`  ${red('xx')}  ${msg}`);

function run(cmd, cmdArgs, { capture = false, env = {} } = {}) {
  // npm/npx are .cmd shims on Windows and need a shell to start. The
  // arguments here are fixed strings, so joining them is safe.
  const res = spawnSync(isWindows ? [cmd, ...cmdArgs].join(' ') : cmd, isWindows ? [] : cmdArgs, {
    cwd: ROOT,
    shell: isWindows,
    stdio: capture ? 'pipe' : 'inherit',
    encoding: 'utf8',
    env: { ...process.env, ...env },
  });
  const output = `${res.stdout ?? ''}${res.stderr ?? ''}${res.error ? String(res.error) : ''}`;
  return { status: res.error ? 1 : res.status, output };
}

// ---- .dev.vars helpers ----------------------------------------------------

const KEY_LINE = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$/;

/** Parse KEY=value lines into a Map (comments and blank lines ignored). */
function parseVars(text) {
  const vars = new Map();
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(KEY_LINE);
    if (m) vars.set(m[1], m[2].trim().replace(/^(['"])(.*)\1$/, '$2'));
  }
  return vars;
}

/** Fill an empty `KEY=` line in place; returns the new text. */
function fillValue(text, key, value) {
  const re = new RegExp(`^(\\s*${key}\\s*=)\\s*$`, 'm');
  return text.replace(re, `$1${value}`);
}

// ---- steps ----------------------------------------------------------------

function checkNode() {
  step('Checking Node.js');
  const major = Number(process.versions.node.split('.')[0]);
  if (major < MIN_NODE_MAJOR) {
    fail(`Node ${process.versions.node} found; Castform needs Node ${MIN_NODE_MAJOR} or newer.`);
    console.log('      Install it from https://nodejs.org (or use nvm / fnm) and run this again.');
    process.exit(1);
  }
  ok(`Node ${process.versions.node}`);
}

function installDeps() {
  step('Installing dependencies');
  if (args.has('--skip-install')) return warn('skipped (--skip-install)');
  if (existsSync(join(ROOT, 'node_modules'))) return ok('node_modules already present');
  const { status } = run('npm', ['install', '--no-audit', '--no-fund']);
  if (status !== 0) {
    fail('npm install failed. Fix the error above and run `npm run setup` again.');
    process.exit(1);
  }
  ok('dependencies installed');
}

function writeDevVars() {
  step('Preparing .dev.vars');
  if (!existsSync(EXAMPLE)) {
    fail('.dev.vars.example is missing; cannot create .dev.vars.');
    process.exit(1);
  }

  if (!existsSync(DEV_VARS)) {
    copyFileSync(EXAMPLE, DEV_VARS);
    ok('created .dev.vars from .dev.vars.example');
  } else {
    ok('.dev.vars already exists (existing values are kept)');
  }

  let text = readFileSync(DEV_VARS, 'utf8');
  let vars = parseVars(text);

  // Add keys that were introduced in the example after .dev.vars was made.
  const exampleVars = parseVars(readFileSync(EXAMPLE, 'utf8'));
  const missing = [...exampleVars.keys()].filter((k) => !vars.has(k));
  if (missing.length) {
    const block = missing.map((k) => `${k}=${exampleVars.get(k)}`).join('\n');
    text = `${text.replace(/\s*$/, '')}\n\n# Added by scripts/setup.mjs (new in .dev.vars.example)\n${block}\n`;
    ok(`added new keys: ${missing.join(', ')}`);
  }

  for (const [key, generate] of Object.entries(GENERATED)) {
    vars = parseVars(text);
    if (vars.get(key)) {
      ok(`${key} already set`);
      continue;
    }
    const before = text;
    text = fillValue(text, key, generate());
    if (text === before) text = `${text.replace(/\s*$/, '')}\n${key}=${generate()}\n`;
    ok(`generated ${key}`);
  }

  writeFileSync(DEV_VARS, text);
  return parseVars(text);
}

function applyMigrations() {
  step('Applying database migrations to the local D1 database');
  if (args.has('--skip-migrations')) {
    warn('skipped (--skip-migrations). Run `npm run db:migrate:local` later.');
    return true;
  }

  // CI=1 stops wrangler from asking for confirmation.
  const { status, output } = run(
    'npx',
    ['wrangler', 'd1', 'migrations', 'apply', DB_NAME, '--local'],
    { capture: true, env: { CI: '1' } },
  );
  if (output.trim()) console.log(dim(output.trim().replace(/^/gm, '      ')));

  if (status === 0) {
    ok('local database is up to date (.wrangler/state)');
    return true;
  }

  fail('could not apply migrations.');
  const blocked =
    /spawn UNKNOWN|Application Control policy|blocked this file|workerd.*(EPERM|EACCES)/i.test(
      output,
    );
  if (blocked) {
    console.log(`
      Windows blocked Wrangler's local runtime (workerd.exe). This is usually
      Smart App Control. Without workerd, local D1/KV/R2 do not work.
      Fix: run the project inside WSL 2, or see
        ${WINDOWS_DOC}`);
  } else {
    console.log(`
      Run \`npm run db:migrate:local\` to retry and see the full error.
      If you are on Windows, see ${WINDOWS_DOC}`);
  }
  return false;
}

function summary(vars, migrated) {
  step('Feature keys');
  for (const [feature, keys] of FEATURES) {
    const empty = keys.filter((k) => !vars.get(k));
    if (empty.length === 0) ok(feature);
    else console.log(`  ${dim('--')}  ${feature} ${dim(`(set ${empty.join(', ')})`)}`);
  }
  console.log(dim('      Optional: the app runs without them. See docs/configuration.md.'));

  console.log(
    `\n${bold(migrated ? green('Setup complete.') : yellow('Setup finished with warnings.'))}`,
  );
  console.log(`
  Next steps:
    ${migrated ? '' : 'npm run db:migrate:local   # fix the migration step first\n    '}npm run dev                # http://localhost:3000

  Docs: docs/getting-started.md
`);
}

checkNode();
installDeps();
const vars = writeDevVars();
const migrated = applyMigrations();
summary(vars, migrated);
process.exitCode = migrated ? 0 : 1;
