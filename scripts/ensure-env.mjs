#!/usr/bin/env node
// Runs first in `npm run setup`. Creates .env from .env.example if needed and
// fills in the two secrets when they are missing or empty, so every install
// gets its own. Never replaces a value that is already set.
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(root, '.env');

if (!existsSync(envFile)) {
  copyFileSync(path.join(root, '.env.example'), envFile);
  console.log('✅ .env created from .env.example');
}

let text = readFileSync(envFile, 'utf8');
for (const name of ['SESSION_SECRET', 'ENCRYPTION_KEY']) {
  if (process.env[name]) continue; // provided by the host
  const line = new RegExp(`^[ \\t]*${name}[ \\t]*=[ \\t]*(.*)$`, 'm');
  const current = text.match(line)?.[1].trim().replace(/^(["'])(.*)\1$/, '$2');
  if (current) continue;
  const entry = `${name}="${randomBytes(32).toString('hex')}"`;
  text = line.test(text) ? text.replace(line, entry) : `${text.replace(/\s*$/, '')}\n\n${entry}\n`;
  console.log(`✅ ${name} generated in .env`);
}
writeFileSync(envFile, text);
