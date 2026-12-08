export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const config = await prisma.projectionConfig.findUnique({ where: { id: 'singleton' } });
    const extras = await prisma.extraordinaryExpense.findMany({ orderBy: { targetMonth: 'asc' } });

    // Calculate average of variable expenses from last 3 complete months with data
    const now = new Date();
    // Get all variable expense transactions grouped by month
    const allVarExpenses = await prisma.transaction.findMany({
      where: { type: 'gasto', expenseType: 'variable' },
      select: { date: true, amount: true },
      orderBy: { date: 'desc' },
    });

    // Group by month
    const byMonth: Record<string, number> = {};
    for (const t of allVarExpenses ?? []) {
      const d = new Date(t?.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      byMonth[key] = (byMonth[key] ?? 0) + (t?.amount ?? 0);
    }

    // Current month key (exclude it, only complete months)
    const currentKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    // Get completed months (not current), sorted descending, take 3
    const completedMonths = Object.keys(byMonth)
      .filter((k: string) => k < currentKey)
      .sort((a: string, b: string) => b.localeCompare(a))
      .slice(0, 3);

    let suggestedVariable: number | null = null;
    let variableMonthsUsed = completedMonths?.length ?? 0;

    if (variableMonthsUsed >= 1) {
      const sum = completedMonths.reduce((acc: number, k: string) => acc + (byMonth[k] ?? 0), 0);
      suggestedVariable = sum / variableMonthsUsed;
    }

    return NextResponse.json({
      config: config ?? {
        id: 'singleton',
        initialBalance: 0,
        estimatedMonthlyIncome: 0,
        fixedMonthlyExpenses: 0,
        monthlyAdjustmentPct: 0,
        manualVariableExpenses: null,
      },
      extras,
      suggestion: {
        averageVariable: suggestedVariable,
        monthsUsed: variableMonthsUsed,
        monthsDetail: completedMonths?.map((k: string) => ({ month: k, total: byMonth[k] ?? 0 })),
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const config = await prisma.projectionConfig.upsert({
      where: { id: 'singleton' },
      create: {
        id: 'singleton',
        initialBalance: Number(body?.initialBalance) || 0,
        estimatedMonthlyIncome: Number(body?.estimatedMonthlyIncome) || 0,
        fixedMonthlyExpenses: Number(body?.fixedMonthlyExpenses) || 0,
        monthlyAdjustmentPct: Number(body?.monthlyAdjustmentPct) || 0,
        manualVariableExpenses: body?.manualVariableExpenses != null ? Number(body.manualVariableExpenses) : null,
      },
      update: {
        initialBalance: Number(body?.initialBalance) || 0,
        estimatedMonthlyIncome: Number(body?.estimatedMonthlyIncome) || 0,
        fixedMonthlyExpenses: Number(body?.fixedMonthlyExpenses) || 0,
        monthlyAdjustmentPct: Number(body?.monthlyAdjustmentPct) || 0,
        manualVariableExpenses: body?.manualVariableExpenses != null ? Number(body.manualVariableExpenses) : null,
      },
    });
    return NextResponse.json(config);
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Error' }, { status: 500 });
  }
}
