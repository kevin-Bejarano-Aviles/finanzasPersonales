export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import { prisma } from '@/lib/prisma';

const ARS = '"$" #,##0.00;-"$" #,##0.00';
const TEAL = 'FF2A9D8F';

function monthName(y: number, m: number) {
  const s = new Date(y, m - 1, 1).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Los movimientos se guardan como medianoche UTC del día elegido: se usa esa fecha tal cual */
function txDate(d: Date) {
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

function styleHeader(row: ExcelJS.Row) {
  row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  row.eachCell((c) => {
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TEAL } };
    c.alignment = { vertical: 'middle' };
  });
}

export async function GET(req: NextRequest) {
  try {
    const month = new URL(req.url).searchParams.get('month'); // YYYY-MM
    if (!month || !/^\d{4}-\d{2}$/.test(month)) {
      return NextResponse.json({ error: 'Falta el parámetro month (YYYY-MM)' }, { status: 400 });
    }
    const [y, m] = month.split('-').map(Number);
    const start = new Date(y, m - 1, 1);
    const end = new Date(y, m, 1);

    const [txs, budgets] = await Promise.all([
      prisma.transaction.findMany({
        where: { date: { gte: start, lt: end } },
        include: { category: true, paymentMethod: true },
        orderBy: { date: 'asc' },
      }),
      prisma.budget.findMany({ include: { category: true } }),
    ]);

    let income = 0, expense = 0, fixed = 0, variable = 0;
    const byCat: Record<string, { name: string; spent: number }> = {};
    for (const t of txs) {
      if (t.type === 'ingreso') { income += t.amount; continue; }
      expense += t.amount;
      if (t.expenseType === 'fijo') fixed += t.amount; else variable += t.amount;
      byCat[t.categoryId] ??= { name: t.category?.name ?? '', spent: 0 };
      byCat[t.categoryId].spent += t.amount;
    }

    const wb = new ExcelJS.Workbook();
    wb.creator = 'Mis Finanzas';
    wb.created = new Date();

    // Hoja 1: Resumen
    const ws = wb.addWorksheet('Resumen');
    ws.columns = [{ width: 28 }, { width: 18 }, { width: 18 }, { width: 18 }, { width: 12 }];
    ws.addRow([`Resumen de ${monthName(y, m)}`]).font = { bold: true, size: 14 };
    ws.addRow([]);
    const totals: [string, number][] = [
      ['Ingresos', income],
      ['Gastos', expense],
      ['  Fijos', fixed],
      ['  Variables', variable],
      ['Saldo', income - expense],
    ];
    for (const [label, value] of totals) {
      const r = ws.addRow([label, value]);
      r.getCell(2).numFmt = ARS;
      if (!label.startsWith(' ')) r.getCell(1).font = { bold: true };
    }
    ws.addRow([]);
    styleHeader(ws.addRow(['Categoría', 'Gastado', 'Presupuesto', 'Diferencia', '% usado']));
    const cats = Object.entries(byCat).sort((a, b) => b[1].spent - a[1].spent);
    for (const [catId, c] of cats) {
      const budget = budgets.find((b) => b.categoryId === catId)?.amount ?? 0;
      const r = ws.addRow([c.name, c.spent, budget || null, budget ? budget - c.spent : null, budget ? c.spent / budget : null]);
      [2, 3, 4].forEach((i) => (r.getCell(i).numFmt = ARS));
      r.getCell(5).numFmt = '0%';
      if (budget && c.spent > budget) r.getCell(2).font = { color: { argb: 'FFDC2626' }, bold: true };
    }
    if (cats.length === 0) ws.addRow(['No hay gastos en este mes']);

    // Hoja 2: Movimientos
    const mv = wb.addWorksheet('Movimientos');
    mv.columns = [
      { header: 'Fecha', key: 'date', width: 12, style: { numFmt: 'dd/mm/yyyy' } },
      { header: 'Tipo', key: 'type', width: 10 },
      { header: 'Categoría', key: 'cat', width: 20 },
      { header: 'Descripción', key: 'desc', width: 32 },
      { header: 'Medio de pago', key: 'pm', width: 16 },
      { header: 'Fijo/Variable', key: 'exp', width: 14 },
      { header: 'Monto', key: 'amount', width: 16, style: { numFmt: ARS } },
    ];
    styleHeader(mv.getRow(1));
    for (const t of txs) {
      mv.addRow({
        date: txDate(t.date),
        type: t.type === 'ingreso' ? 'Ingreso' : 'Gasto',
        cat: t.category?.name ?? '',
        desc: t.isExample ? `[EJEMPLO] ${t.description}` : t.description,
        pm: t.paymentMethod?.name ?? '',
        exp: t.type === 'gasto' ? (t.expenseType === 'fijo' ? 'Fijo' : 'Variable') : '',
        amount: t.type === 'ingreso' ? t.amount : -t.amount,
      });
    }
    mv.views = [{ state: 'frozen', ySplit: 1 }];
    if (txs.length) mv.autoFilter = { from: 'A1', to: `G${txs.length + 1}` };

    const buffer = await wb.xlsx.writeBuffer();
    return new NextResponse(buffer as ArrayBuffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="finanzas-${month}.xlsx"`,
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Error' }, { status: 500 });
  }
}
