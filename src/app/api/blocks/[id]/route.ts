// PATCH /api/blocks/:id — guardar datos JSON del bloque
// DELETE /api/blocks/:id — eliminar bloque (recursivo)
// Equivalente a SaveBlock y DeleteBlock en ManagerController.cs
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  const auth = await requireAuth(req);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;
  try {
    const body = await req.json();
    let newJsonData: string;

    if (typeof body.field === 'string') {
      // Single-field partial update — used by live inline editing, which only
      // knows the one field it just changed, not the block's full jsonData.
      const existing = await prisma.block.findUnique({ where: { id }, select: { jsonData: true } });
      if (!existing) return NextResponse.json({ error: 'Bloque no encontrado' }, { status: 404 });
      const data = existing.jsonData ? JSON.parse(existing.jsonData) : {};
      data[body.field] = { ...(data[body.field] ?? {}), Value: body.value };
      newJsonData = JSON.stringify(data);
    } else {
      newJsonData = typeof body.jsonData === 'string' ? body.jsonData : JSON.stringify(body.jsonData);
    }

    const block = await prisma.block.update({ where: { id }, data: { jsonData: newJsonData } });
    return NextResponse.json(block);
  } catch {
    return NextResponse.json({ error: 'Bloque no encontrado' }, { status: 404 });
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const auth = await requireAuth(req);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;
  try {
    // Borrado recursivo: hijos y nietos
    const children = await prisma.block.findMany({ where: { parentId: id } });
    for (const child of children) {
      await prisma.block.deleteMany({ where: { parentId: child.id } });
    }
    await prisma.block.deleteMany({ where: { parentId: id } });
    await prisma.block.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Bloque no encontrado' }, { status: 404 });
  }
}
