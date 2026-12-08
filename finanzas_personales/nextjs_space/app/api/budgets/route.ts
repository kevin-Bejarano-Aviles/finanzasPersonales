export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const budgets = await prisma.budget.findMany({ include: { category: true } });
    return NextResponse.json(budgets);
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const budget = await prisma.budget.upsert({
      where: { categoryId: body?.categoryId ?? '' },
      create: { categoryId: body?.categoryId ?? '', amount: Number(body?.amount) || 0 },
      update: { amount: Number(body?.amount) || 0 },
      include: { category: true },
    });
    return NextResponse.json(budget);
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Error' }, { status: 500 });
  }
}
