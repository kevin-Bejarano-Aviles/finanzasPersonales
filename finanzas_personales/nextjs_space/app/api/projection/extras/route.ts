export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const extra = await prisma.extraordinaryExpense.create({
      data: {
        targetMonth: body?.targetMonth ?? '',
        monthOffset: body?.monthOffset ?? 0,
        amount: Math.abs(Number(body?.amount) || 0),
        description: body?.description ?? '',
      },
    });
    return NextResponse.json(extra);
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Error' }, { status: 500 });
  }
}
