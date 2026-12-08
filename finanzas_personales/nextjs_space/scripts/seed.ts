import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Categories
  const cats = [
    { name: 'Sueldo', type: 'ingreso' },
    { name: 'Freelance', type: 'ingreso' },
    { name: 'Supermercado', type: 'gasto' },
    { name: 'Alquiler', type: 'gasto' },
    { name: 'Servicios', type: 'gasto' },
    { name: 'Transporte', type: 'gasto' },
    { name: 'Entretenimiento', type: 'gasto' },
    { name: 'Restaurantes', type: 'gasto' },
    { name: 'Salud', type: 'gasto' },
    { name: 'Ropa', type: 'gasto' },
  ];

  const catMap: Record<string, string> = {};
  for (const c of cats) {
    const cat = await prisma.category.upsert({
      where: { name: c.name },
      create: { name: c.name, type: c.type, isDefault: true },
      update: { type: c.type },
    });
    catMap[c.name] = cat.id;
  }

  // Payment methods
  const pms = ['Efectivo', 'Débito', 'Crédito', 'Transferencia'];
  const pmMap: Record<string, string> = {};
  for (const name of pms) {
    const pm = await prisma.paymentMethod.upsert({
      where: { name },
      create: { name, isDefault: true },
      update: {},
    });
    pmMap[name] = pm.id;
  }

  // Budgets for expense categories
  const budgetDefaults: Record<string, number> = {
    'Supermercado': 120000,
    'Alquiler': 250000,
    'Servicios': 45000,
    'Transporte': 30000,
    'Entretenimiento': 40000,
    'Restaurantes': 35000,
    'Salud': 20000,
    'Ropa': 25000,
  };

  for (const [catName, amount] of Object.entries(budgetDefaults)) {
    const catId = catMap[catName];
    if (catId) {
      await prisma.budget.upsert({
        where: { categoryId: catId },
        create: { categoryId: catId, amount },
        update: { amount },
      });
    }
  }

  // Example transactions spread across 3-4 months
  // We'll create them in Sep, Oct, Nov 2026 (past complete months) + some in Dec 2026
  const exampleTx = [
    // Sep 2026
    { date: new Date(2026, 8, 5), type: 'ingreso', cat: 'Sueldo', desc: '[EJEMPLO] Sueldo septiembre', pm: 'Transferencia', amount: 450000, expenseType: null },
    { date: new Date(2026, 8, 10), type: 'gasto', cat: 'Alquiler', desc: '[EJEMPLO] Alquiler septiembre', pm: 'Transferencia', amount: 240000, expenseType: 'fijo' },
    { date: new Date(2026, 8, 15), type: 'gasto', cat: 'Supermercado', desc: '[EJEMPLO] Compra semanal Carrefour', pm: 'Débito', amount: 35000, expenseType: 'variable' },
    { date: new Date(2026, 8, 22), type: 'gasto', cat: 'Entretenimiento', desc: '[EJEMPLO] Cine + pochoclos', pm: 'Crédito', amount: 12000, expenseType: 'variable' },
    // Oct 2026
    { date: new Date(2026, 9, 5), type: 'ingreso', cat: 'Sueldo', desc: '[EJEMPLO] Sueldo octubre', pm: 'Transferencia', amount: 450000, expenseType: null },
    { date: new Date(2026, 9, 7), type: 'gasto', cat: 'Alquiler', desc: '[EJEMPLO] Alquiler octubre', pm: 'Transferencia', amount: 240000, expenseType: 'fijo' },
    { date: new Date(2026, 9, 12), type: 'gasto', cat: 'Servicios', desc: '[EJEMPLO] Luz + gas + internet', pm: 'Débito', amount: 42000, expenseType: 'fijo' },
    { date: new Date(2026, 9, 18), type: 'gasto', cat: 'Restaurantes', desc: '[EJEMPLO] Cena cumpleaños', pm: 'Crédito', amount: 28000, expenseType: 'variable' },
    { date: new Date(2026, 9, 25), type: 'ingreso', cat: 'Freelance', desc: '[EJEMPLO] Proyecto web', pm: 'Transferencia', amount: 80000, expenseType: null },
    // Nov 2026
    { date: new Date(2026, 10, 3), type: 'ingreso', cat: 'Sueldo', desc: '[EJEMPLO] Sueldo noviembre', pm: 'Transferencia', amount: 450000, expenseType: null },
    { date: new Date(2026, 10, 8), type: 'gasto', cat: 'Alquiler', desc: '[EJEMPLO] Alquiler noviembre', pm: 'Transferencia', amount: 240000, expenseType: 'fijo' },
    { date: new Date(2026, 10, 14), type: 'gasto', cat: 'Supermercado', desc: '[EJEMPLO] Compras del mes', pm: 'Efectivo', amount: 48000, expenseType: 'variable' },
    { date: new Date(2026, 10, 20), type: 'gasto', cat: 'Transporte', desc: '[EJEMPLO] Carga SUBE + taxi', pm: 'Efectivo', amount: 15000, expenseType: 'variable' },
    // Dec 2026
    { date: new Date(2026, 11, 2), type: 'gasto', cat: 'Ropa', desc: '[EJEMPLO] Remera + zapatillas', pm: 'Crédito', amount: 55000, expenseType: 'variable' },
  ];

  // Check if examples already exist
  const existingExamples = await prisma.transaction.count({ where: { isExample: true } });
  if (existingExamples === 0) {
    for (const tx of exampleTx) {
      await prisma.transaction.create({
        data: {
          date: tx.date,
          type: tx.type,
          categoryId: catMap[tx.cat],
          description: tx.desc,
          paymentMethodId: pmMap[tx.pm],
          amount: tx.amount,
          expenseType: tx.expenseType,
          isExample: true,
        },
      });
    }
    console.log(`Creados ${exampleTx.length} movimientos de ejemplo`);
  } else {
    console.log(`Ya existen ${existingExamples} movimientos de ejemplo, se omite la creación`);
  }

  // Projection config
  await prisma.projectionConfig.upsert({
    where: { id: 'singleton' },
    create: {
      id: 'singleton',
      initialBalance: 150000,
      estimatedMonthlyIncome: 450000,
      fixedMonthlyExpenses: 282000,
      monthlyAdjustmentPct: 0,
      manualVariableExpenses: null,
    },
    update: {},
  });

  console.log('Seed completado');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
