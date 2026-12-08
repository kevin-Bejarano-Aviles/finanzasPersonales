'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { formatARS, currentMonthKey, monthLabel } from '@/lib/format';
import { ChevronLeft, ChevronRight, TrendingUp, TrendingDown, Wallet, AlertTriangle, BarChart3, Download } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FadeIn, SlideIn, Stagger, StaggerItem } from '@/components/ui/animate';
import { cn } from '@/lib/utils';
import dynamic from 'next/dynamic';

const CategoryChart = dynamic(() => import('./category-chart'), { ssr: false, loading: () => <div className="h-64 bg-muted/30 rounded-xl animate-pulse" /> });
const TrendChart = dynamic(() => import('./trend-chart'), { ssr: false, loading: () => <div className="h-64 bg-muted/30 rounded-xl animate-pulse" /> });

interface CategoryBreakdown {
  categoryId: string; categoryName: string; spent: number; budget: number; diff: number; pct: number | null; over: boolean;
}

export function ResumenClient() {
  const [month, setMonth] = useState(currentMonthKey());
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/resumen?month=${month}`);
      const d = await res.json();
      setData(d);
    } catch {
      toast.error('Error al cargar el resumen');
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const changeMonth = (dir: number) => {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(y, m - 1 + dir, 1);
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  const incomeVar = data?.prevIncome ? Math.round(((data?.income - data?.prevIncome) / data.prevIncome) * 100) : null;
  const expenseVar = data?.prevExpense ? Math.round(((data?.expense - data?.prevExpense) / data.prevExpense) * 100) : null;

  return (
    <div className="pt-4 md:pt-20 px-4 max-w-3xl mx-auto pb-4">
      <FadeIn>
        <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight mb-1">Resumen mensual</h1>
        <p className="text-muted-foreground text-sm mb-5">Cómo te fue en el mes, categoría por categoría</p>
      </FadeIn>

      {/* Month selector */}
      <div className="flex items-center justify-between gap-2 mb-5">
        <div className="flex items-center gap-1 bg-card rounded-lg px-2 py-1 w-fit" style={{ boxShadow: 'var(--shadow-sm)' }}>
          <Button variant="ghost" size="icon-sm" onClick={() => changeMonth(-1)}><ChevronLeft className="w-4 h-4" /></Button>
          <span className="text-sm font-medium min-w-[120px] text-center">{monthLabel(month)}</span>
          <Button variant="ghost" size="icon-sm" onClick={() => changeMonth(1)}><ChevronRight className="w-4 h-4" /></Button>
        </div>
        <Button variant="outline" size="sm" asChild>
          <a href={`/api/export?month=${month}`} download={`finanzas-${month}.xlsx`}>
            <Download className="w-4 h-4 mr-1" /> Exportar
          </a>
        </Button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1,2,3].map((i: number) => <div key={i} className="h-24 bg-muted/50 rounded-xl animate-pulse" />)}
        </div>
      ) : (
        <>
          {/* KPI cards */}
          <SlideIn from="bottom">
            <div className="grid grid-cols-3 gap-3 mb-6">
              <Card className="border-0" style={{ boxShadow: 'var(--shadow-sm)' }}>
                <CardContent className="p-3 text-center">
                  <TrendingUp className="w-5 h-5 mx-auto mb-1 text-emerald-500" />
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Ingresos</p>
                  <p className="font-mono text-sm font-semibold text-emerald-600">{formatARS(data?.income)}</p>
                  {incomeVar != null && <p className={cn('text-[10px] font-mono', incomeVar >= 0 ? 'text-emerald-500' : 'text-red-500')}>{incomeVar >= 0 ? '+' : ''}{incomeVar}% vs anterior</p>}
                </CardContent>
              </Card>
              <Card className="border-0" style={{ boxShadow: 'var(--shadow-sm)' }}>
                <CardContent className="p-3 text-center">
                  <TrendingDown className="w-5 h-5 mx-auto mb-1 text-red-500" />
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Gastos</p>
                  <p className="font-mono text-sm font-semibold text-red-500">{formatARS(data?.expense)}</p>
                  {expenseVar != null && <p className={cn('text-[10px] font-mono', expenseVar <= 0 ? 'text-emerald-500' : 'text-red-500')}>{expenseVar >= 0 ? '+' : ''}{expenseVar}% vs anterior</p>}
                </CardContent>
              </Card>
              <Card className="border-0" style={{ boxShadow: 'var(--shadow-sm)' }}>
                <CardContent className="p-3 text-center">
                  <Wallet className="w-5 h-5 mx-auto mb-1 text-primary" />
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Saldo</p>
                  <p className={cn('font-mono text-sm font-semibold', (data?.balance ?? 0) >= 0 ? 'text-emerald-600' : 'text-red-500')}>{formatARS(data?.balance)}</p>
                </CardContent>
              </Card>
            </div>
          </SlideIn>

          {/* Category breakdown */}
          <FadeIn>
            <Card className="border-0 mb-6" style={{ boxShadow: 'var(--shadow-md)' }}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-display flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-primary" /> Gastos por categoría
                </CardTitle>
              </CardHeader>
              <CardContent>
                {(data?.categoryBreakdown?.length ?? 0) === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-6">No hay gastos registrados en este mes.</p>
                ) : (
                  <div className="space-y-3">
                    {data?.categoryBreakdown?.map((cat: CategoryBreakdown) => (
                      <div key={cat?.categoryId} className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium">{cat?.categoryName}</span>
                          <div className="flex items-center gap-2">
                            <span className={cn('font-mono text-xs', cat?.over ? 'text-red-500 font-bold' : 'text-muted-foreground')}>
                              {formatARS(cat?.spent)}
                              {cat?.budget ? ` / ${formatARS(cat.budget)}` : ''}
                            </span>
                            {cat?.pct != null && (
                              <span className={cn(
                                'text-[10px] font-mono px-1.5 py-0.5 rounded-full',
                                cat?.over ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                              )}>
                                {cat.pct}%
                              </span>
                            )}
                          </div>
                        </div>
                        {cat?.budget ? (
                          <div className="h-2 bg-muted rounded-full overflow-hidden">
                            <div
                              className={cn('h-full rounded-full transition-all', cat?.over ? 'bg-red-500' : 'bg-primary')}
                              style={{ width: `${Math.min(cat?.pct ?? 0, 100)}%` }}
                            />
                          </div>
                        ) : null}
                        {cat?.over && (
                          <div className="flex items-center gap-1 text-[10px] text-red-500">
                            <AlertTriangle className="w-3 h-3" /> Superaste el presupuesto por {formatARS(Math.abs(cat?.diff ?? 0))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </FadeIn>

          {/* Charts */}
          {(data?.categoryBreakdown?.length ?? 0) > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <FadeIn>
                <Card className="border-0" style={{ boxShadow: 'var(--shadow-md)' }}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-display">Gastos por categoría</CardTitle>
                  </CardHeader>
                  <CardContent className="h-64">
                    <CategoryChart data={data?.categoryBreakdown ?? []} />
                  </CardContent>
                </Card>
              </FadeIn>
              <FadeIn>
                <Card className="border-0" style={{ boxShadow: 'var(--shadow-md)' }}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-display">Ingresos vs Gastos (12 meses)</CardTitle>
                  </CardHeader>
                  <CardContent className="h-64">
                    <TrendChart data={data?.trend ?? []} />
                  </CardContent>
                </Card>
              </FadeIn>
            </div>
          )}
        </>
      )}
    </div>
  );
}
