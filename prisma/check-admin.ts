// Locked out? Gives an existing admin a new random password and turns 2FA off.
// Needs access to the server and its database.
//
// Usage: npx tsx prisma/check-admin.ts you@example.com
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';

const prisma = new PrismaClient();

async function main() {
  const email = process.argv[2];
  if (!email) {
    const users = await prisma.user.findMany({ select: { email: true, role: true } });
    console.log('Usage: npx tsx prisma/check-admin.ts <email>\nAccounts:');
    for (const u of users) console.log(`  ${u.email} (${u.role})`);
    return;
  }
  const password = randomBytes(12).toString('base64url');
  await prisma.user.update({
    where: { email },
    data: { password: await bcrypt.hash(password, 10), twoFactorEnabled: false, twoFactorSecret: null },
  });
  console.log(`New password for ${email}: ${password}\nChange it after logging in.`);
}

main()
  .catch(e => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
