export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const cat = await prisma.category.update({
      where: { id },
      data: { name: body?.name, type: body?.type },
    });
    return NextResponse.json(cat);
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    // Check if category has transactions
    const count = await prisma.transaction.count({ where: { categoryId: id } });
    if (count > 0) {
      return NextResponse.json({ error: 'No se puede borrar una categoría con movimientos asociados. Reasigná los movimientos primero.' }, { status: 400 });
    }
    // Also delete budget if exists
    await prisma.budget.deleteMany({ where: { categoryId: id } });
    await prisma.category.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Error' }, { status: 500 });
  }
}
