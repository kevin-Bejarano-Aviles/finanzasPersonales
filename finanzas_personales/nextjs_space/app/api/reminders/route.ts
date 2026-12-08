export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const DEFAULTS = { dailyEnabled: true, dailyTime: '21:00', weeklyEnabled: true, weeklyDay: 0, weeklyTime: '18:00' };
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function pick(c: any) {
  return {
    dailyEnabled: c.dailyEnabled,
    dailyTime: c.dailyTime,
    weeklyEnabled: c.weeklyEnabled,
    weeklyDay: c.weeklyDay,
    weeklyTime: c.weeklyTime,
  };
}

export async function GET() {
  try {
    const config = await prisma.reminderConfig.findUnique({ where: { id: 'singleton' } });
    return NextResponse.json(config ? pick(config) : DEFAULTS);
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = {
      dailyEnabled: Boolean(body?.dailyEnabled),
      dailyTime: TIME_RE.test(body?.dailyTime) ? body.dailyTime : DEFAULTS.dailyTime,
      weeklyEnabled: Boolean(body?.weeklyEnabled),
      weeklyDay: Math.min(6, Math.max(0, Math.trunc(Number(body?.weeklyDay) || 0))),
      weeklyTime: TIME_RE.test(body?.weeklyTime) ? body.weeklyTime : DEFAULTS.weeklyTime,
    };
    const config = await prisma.reminderConfig.upsert({
      where: { id: 'singleton' },
      create: { id: 'singleton', ...data },
      update: data,
    });
    return NextResponse.json(pick(config));
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Error' }, { status: 500 });
  }
}
