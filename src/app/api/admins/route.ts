// /api/admins — Team management: create, list, update, delete admins
// Equivalent to AdminsController in .NET
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, requireOwner, hashPassword } from '@/lib/auth';
import { passwordProblem } from '@/lib/password-policy';

// GET — List all admins (accessible to any authenticated user)
export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth instanceof NextResponse) return auth;

  const admins = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      twoFactorEnabled: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' },
  });

  return NextResponse.json(admins);
}

// POST — Create new admin (owner only)
export async function POST(req: NextRequest) {
  const auth = await requireOwner(req);
  if (auth instanceof NextResponse) return auth;

  const body = await req.json();
  const { email, name, password, permissions } = body;

  if (!email || !password) {
    return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
  }
  const problem = passwordProblem(password);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: `An admin with email '${email}' already exists` }, { status: 409 });
  }

  const admin = await prisma.user.create({
    data: {
      email,
      name: name || email.split('@')[0],
      password: await hashPassword(password),
      role: 'member',
      permissions: JSON.stringify(permissions || ['pages']),
    },
  });

  return NextResponse.json({ success: true, message: `Team member '${email}' created`, adminId: admin.id });
}

// PATCH — Edit permissions (owner only)
export async function PATCH(req: NextRequest) {
  const auth = await requireOwner(req);
  if (auth instanceof NextResponse) return auth;

  const body = await req.json();
  const { id, permissions } = body;

  const user = await prisma.user.findUnique({ where: { id: String(id) } });
  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  if (user.role === 'owner') {
    return NextResponse.json({ error: 'Cannot modify owner permissions' }, { status: 400 });
  }

  await prisma.user.update({
    where: { id: String(id) },
    data: { permissions: JSON.stringify(permissions || ['pages']) },
  });

  return NextResponse.json({ success: true, message: 'Permissions updated' });
}

// DELETE — Remove admin (owner only)
export async function DELETE(req: NextRequest) {
  const auth = await requireOwner(req);
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');

  if (!id) {
    return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { id: id } });
  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  if (user.role === 'owner') {
    return NextResponse.json({ error: 'Cannot delete the owner account' }, { status: 400 });
  }

  await prisma.user.delete({ where: { id } });

  return NextResponse.json({ success: true, message: 'Team member removed' });
}
