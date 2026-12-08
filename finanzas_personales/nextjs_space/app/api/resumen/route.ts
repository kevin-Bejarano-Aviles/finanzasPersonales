export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const month = url.searchParams.get('month'); // YYYY-MM
    if (!month) return NextResponse.json({ error: 'Falta el parámetro month' }, { status: 400 });

    const [y, m] = month.split('-').map(Number);
    const start = new Date(y, m - 1, 1);
    const end = new Date(y, m, 1);

    // Prev month
    const prevStart = new Date(y, m - 2, 1);
    const prevEnd = new Date(y, m - 1, 1);

    const [currentTx, prevTx, budgets] = await Promise.all([
      prisma.transaction.findMany({
        where: { date: { gte: start, lt: end } },
        include: { category: true },
      }),
      prisma.transaction.findMany({
        where: { date: { gte: prevStart, lt: prevEnd } },
        include: { category: true },
      }),
      prisma.budget.findMany({ include: { category: true } }),
    ]);

    // Current month totals
    let income = 0, expense = 0;
    const byCategory: Record<string, { name: string; spent: number }> = {};

    for (const t of currentTx ?? []) {
      if (t?.type === 'ingreso') income += t?.amount ?? 0;
      else {
        expense += t?.amount ?? 0;
        const catId = t?.categoryId ?? 'unknown';
        if (!byCategory[catId]) byCategory[catId] = { name: t?.category?.name ?? '', spent: 0 };
        byCategory[catId].spent += t?.amount ?? 0;
      }
    }

    // Prev month totals
    let prevIncome = 0, prevExpense = 0;
    for (const t of prevTx ?? []) {
      if (t?.type === 'ingreso') prevIncome += t?.amount ?? 0;
      else prevExpense += t?.amount ?? 0;
    }

    // Build category breakdown with budgets
    const categoryBreakdown = Object.entries(byCategory ?? {}).map(([catId, data]: [string, any]) => {
      const budget = budgets?.find((b: any) => b?.categoryId === catId);
      return {
        categoryId: catId,
        categoryName: data?.name ?? '',
        spent: data?.spent ?? 0,
        budget: budget?.amount ?? 0,
        diff: (budget?.amount ?? 0) - (data?.spent ?? 0),
        pct: budget?.amount ? Math.round(((data?.spent ?? 0) / budget.amount) * 100) : null,
        over: budget?.amount ? (data?.spent ?? 0) > budget.amount : false,
      };
    }).sort((a: any, b: any) => (b?.spent ?? 0) - (a?.spent ?? 0));

    // Last 12 months trend
    const months: string[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(y, m - 1 - i, 1);
      months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }

    const trendStart = new Date(y, m - 12, 1);
    const allTx = await prisma.transaction.findMany({
      where: { date: { gte: trendStart, lt: end } },
      select: { date: true, type: true, amount: true },
    });

    const trend = months.map((mk: string) => {
      let mIncome = 0, mExpense = 0;
      for (const t of allTx ?? []) {
        const d = new Date(t?.date);
        const tk = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        if (tk === mk) {
          if (t?.type === 'ingreso') mIncome += t?.amount ?? 0;
          else mExpense += t?.amount ?? 0;
        }
      }
      return { month: mk, income: mIncome, expense: mExpense };
    });

    return NextResponse.json({
      income,
      expense,
      balance: income - expense,
      prevIncome,
      prevExpense,
      prevBalance: prevIncome - prevExpense,
      categoryBreakdown,
      trend,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Error' }, { status: 500 });
  }
}
