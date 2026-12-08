export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const month = url.searchParams.get('month'); // YYYY-MM
    const type = url.searchParams.get('type');
    const categoryId = url.searchParams.get('categoryId');
    const search = url.searchParams.get('search');

    const where: any = {};

    if (month) {
      const [y, m] = month.split('-').map(Number);
      where.date = {
        gte: new Date(y, m - 1, 1),
        lt: new Date(y, m, 1),
      };
    }
    if (type) where.type = type;
    if (categoryId) where.categoryId = categoryId;
    if (search) where.description = { contains: search, mode: 'insensitive' };

    const transactions = await prisma.transaction.findMany({
      where,
      include: { category: true, paymentMethod: true },
      orderBy: { date: 'desc' },
    });

    // Compute summary
    let totalIncome = 0;
    let totalExpense = 0;
    for (const t of transactions ?? []) {
      if (t?.type === 'ingreso') totalIncome += t?.amount ?? 0;
      else totalExpense += t?.amount ?? 0;
    }

    return NextResponse.json({
      transactions,
      summary: { income: totalIncome, expense: totalExpense, balance: totalIncome - totalExpense },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const t = await prisma.transaction.create({
      data: {
        date: new Date(body?.date),
        type: body?.type ?? 'gasto',
        categoryId: body?.categoryId ?? '',
        description: body?.description ?? '',
        paymentMethodId: body?.paymentMethodId ?? '',
        amount: Math.abs(Number(body?.amount) || 0),
        expenseType: body?.type === 'gasto' ? (body?.expenseType ?? 'variable') : null,
        isExample: body?.isExample ?? false,
      },
      include: { category: true, paymentMethod: true },
    });
    return NextResponse.json(t);
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Error' }, { status: 500 });
  }
}
