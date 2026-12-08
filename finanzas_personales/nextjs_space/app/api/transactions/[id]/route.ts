export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const t = await prisma.transaction.update({
      where: { id },
      data: {
        date: body?.date ? new Date(body.date) : undefined,
        type: body?.type,
        categoryId: body?.categoryId,
        description: body?.description,
        paymentMethodId: body?.paymentMethodId,
        amount: body?.amount !== undefined ? Math.abs(Number(body.amount) || 0) : undefined,
        expenseType: body?.type === 'gasto' ? (body?.expenseType ?? 'variable') : null,
      },
      include: { category: true, paymentMethod: true },
    });
    return NextResponse.json(t);
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await prisma.transaction.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Error' }, { status: 500 });
  }
}
