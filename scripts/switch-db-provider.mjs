#!/usr/bin/env node
// Copies prisma/schema.<provider>.prisma over prisma/schema.prisma (the file the Prisma
// CLI actually reads) and regenerates the client. Prisma's datasource `provider` is a
// build-time choice, not something a single schema can switch on an env var at runtime —
// this script is the supported way to move between the two shipped variants.
//
// Usage: node scripts/switch-db-provider.mjs sqlite|postgresql
import { copyFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const prismaDir = path.join(dir, '..', 'prisma');

const provider = process.argv[2];
if (!['sqlite', 'postgresql'].includes(provider)) {
  console.error('Usage: node scripts/switch-db-provider.mjs sqlite|postgresql');
  process.exit(1);
}

const source = path.join(prismaDir, `schema.${provider}.prisma`);
const target = path.join(prismaDir, 'schema.prisma');

if (!existsSync(source)) {
  console.error(`Missing ${source}`);
  process.exit(1);
}

copyFileSync(source, target);
console.log(`✅ prisma/schema.prisma now targets ${provider}.`);

if (provider === 'postgresql') {
  console.log('   Set DATABASE_URL in .env to a postgresql:// connection string, then run:');
  console.log('   npm run db:push   (or: npx prisma migrate dev)');
} else {
  console.log('   Set DATABASE_URL in .env to file:./dev.db, then run: npm run db:push');
}

execSync('npx prisma generate', { cwd: path.join(dir, '..'), stdio: 'inherit' });
