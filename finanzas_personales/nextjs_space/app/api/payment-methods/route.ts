export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const methods = await prisma.paymentMethod.findMany({ orderBy: { name: 'asc' } });
    return NextResponse.json(methods);
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const pm = await prisma.paymentMethod.create({
      data: { name: body?.name ?? '' },
    });
    return NextResponse.json(pm);
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Error' }, { status: 500 });
  }
}
