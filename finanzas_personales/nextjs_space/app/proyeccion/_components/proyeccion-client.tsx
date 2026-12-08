'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { formatARS, monthLabel } from '@/lib/format';
import { TrendingUp, AlertTriangle, Lightbulb, Save, Plus, Trash2, Info, Settings } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FadeIn, SlideIn, Stagger, StaggerItem } from '@/components/ui/animate';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

interface ProjectionConfig {
  initialBalance: number;
  estimatedMonthlyIncome: number;
  fixedMonthlyExpenses: number;
  monthlyAdjustmentPct: number;
  manualVariableExpenses: number | null;
}

interface ExtraExpense {
  id: string;
  targetMonth: string;
  amount: number;
  description: string;
}

interface Suggestion {
  averageVariable: number | null;
  monthsUsed: number;
  monthsDetail: Array<{ month: string; total: number }>;
}

interface MonthProjection {
  key: string;
  estimatedIncome: number;
  fixedExpenses: number;
  variableExpenses: number;
  extraordinaryExpenses: number;
  monthlyBalance: number;
  cumulativeBalance: number;
  isEstimated: boolean;
}

export function ProyeccionClient() {
  const [config, setConfig] = useState<ProjectionConfig>({
    initialBalance: 0, estimatedMonthlyIncome: 0, fixedMonthlyExpenses: 0, monthlyAdjustmentPct: 0, manualVariableExpenses: null,
  });
  const [extras, setExtras] = useState<ExtraExpense[]>([]);
  const [suggestion, setSuggestion] = useState<Suggestion>({ averageVariable: null, monthsUsed: 0, monthsDetail: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showExtraForm, setShowExtraForm] = useState(false);
  const [extraMonth, setExtraMonth] = useState('');
  const [extraAmount, setExtraAmount] = useState('');
  const [extraDesc, setExtraDesc] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/projection');
      const d = await res.json();
      setConfig(d?.config ?? { initialBalance: 0, estimatedMonthlyIncome: 0, fixedMonthlyExpenses: 0, monthlyAdjustmentPct: 0, manualVariableExpenses: null });
      setExtras(d?.extras ?? []);
      setSuggestion(d?.suggestion ?? { averageVariable: null, monthsUsed: 0, monthsDetail: [] });
    } catch {
      toast.error('Error al cargar la proyección');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSaveConfig = async () => {
    setSaving(true);
    try {
      await fetch('/api/projection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
      toast.success('Supuestos guardados');
    } catch {
      toast.error('Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const addExtra = async () => {
    if (!extraMonth || !extraAmount) { toast.error('Completá mes y monto'); return; }
    try {
      await fetch('/api/projection/extras', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetMonth: extraMonth, amount: extraAmount, description: extraDesc, monthOffset: 0 }),
      });
      toast.success('Gasto extraordinario agregado');
      setShowExtraForm(false);
      setExtraMonth(''); setExtraAmount(''); setExtraDesc('');
      fetchData();
    } catch {
      toast.error('Error al agregar');
    }
  };

  const deleteExtra = async (id: string) => {
    try {
      await fetch(`/api/projection/extras/${id}`, { method: 'DELETE' });
      toast.success('Eliminado');
      fetchData();
    } catch {
      toast.error('Error');
    }
  };

  const applySuggestion = () => {
    if (suggestion?.averageVariable != null) {
      setConfig((prev: ProjectionConfig) => ({ ...(prev ?? {}), manualVariableExpenses: Math.round(suggestion.averageVariable ?? 0) }));
      toast.success('Sugerencia aplicada. Guardá los supuestos para confirmar.');
    }
  };

  // Calculate projection
  const months: MonthProjection[] = [];
  const now = new Date();
  let cumulative = config?.initialBalance ?? 0;
  const variableBase = config?.manualVariableExpenses ?? suggestion?.averageVariable ?? 0;

  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

    const adjustmentFactor = Math.pow(1 + (config?.monthlyAdjustmentPct ?? 0) / 100, i);
    const fixedExp = (config?.fixedMonthlyExpenses ?? 0) * adjustmentFactor;
    const varExp = variableBase * adjustmentFactor;
    const extraExp = (extras ?? []).filter((e: ExtraExpense) => e?.targetMonth === key).reduce((s: number, e: ExtraExpense) => s + (e?.amount ?? 0), 0);
    const income = config?.estimatedMonthlyIncome ?? 0;
    const monthBal = income - fixedExp - varExp - extraExp;
    cumulative += monthBal;

    months.push({
      key,
      estimatedIncome: income,
      fixedExpenses: fixedExp,
      variableExpenses: varExp,
      extraordinaryExpenses: extraExp,
      monthlyBalance: monthBal,
      cumulativeBalance: cumulative,
      isEstimated: true,
    });
  }

  // Generate month options for extra expenses
  const monthOptions: string[] = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    monthOptions.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }

  if (loading) {
    return (
      <div className="pt-4 md:pt-20 px-4 max-w-3xl mx-auto pb-4 space-y-3">
        {[1,2,3].map((i: number) => <div key={i} className="h-24 bg-muted/50 rounded-xl animate-pulse" />)}
      </div>
    );
  }

  return (
    <div className="pt-4 md:pt-20 px-4 max-w-4xl mx-auto pb-4">
      <FadeIn>
        <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight mb-1">Proyección a 12 meses</h1>
        <p className="text-muted-foreground text-sm mb-5">Visualizá cómo van a evolucionar tus finanzas</p>
      </FadeIn>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 mb-5 text-xs text-muted-foreground">
        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-primary/40 inline-block" /> Estimado</span>
        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" /> Saldo negativo</span>
      </div>

      {/* Config panel */}
      <SlideIn from="bottom">
        <Card className="border-0 mb-6" style={{ boxShadow: 'var(--shadow-md)' }}>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-display flex items-center gap-2">
              <Settings className="w-4 h-4 text-primary" /> Supuestos de proyección
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs">Saldo inicial</Label>
                <Input type="number" inputMode="decimal" className="mt-1 font-mono" value={config?.initialBalance ?? 0}
                  onChange={(e: any) => setConfig((p: ProjectionConfig) => ({ ...(p ?? {}), initialBalance: Number(e?.target?.value) || 0 }))} />
              </div>
              <div>
                <Label className="text-xs">Ingreso mensual estimado</Label>
                <Input type="number" inputMode="decimal" className="mt-1 font-mono" value={config?.estimatedMonthlyIncome ?? 0}
                  onChange={(e: any) => setConfig((p: ProjectionConfig) => ({ ...(p ?? {}), estimatedMonthlyIncome: Number(e?.target?.value) || 0 }))} />
              </div>
              <div>
                <Label className="text-xs">Gastos fijos mensuales</Label>
                <Input type="number" inputMode="decimal" className="mt-1 font-mono" value={config?.fixedMonthlyExpenses ?? 0}
                  onChange={(e: any) => setConfig((p: ProjectionConfig) => ({ ...(p ?? {}), fixedMonthlyExpenses: Number(e?.target?.value) || 0 }))} />
              </div>
              <div>
                <Label className="text-xs">Ajuste mensual de gastos (%)</Label>
                <Input type="number" inputMode="decimal" className="mt-1 font-mono" value={config?.monthlyAdjustmentPct ?? 0}
                  onChange={(e: any) => setConfig((p: ProjectionConfig) => ({ ...(p ?? {}), monthlyAdjustmentPct: Number(e?.target?.value) || 0 }))} />
                <p className="text-[10px] text-muted-foreground mt-0.5">Se aplica acumulativamente mes a mes. Valor inicial: 0%</p>
              </div>
              <div className="sm:col-span-2">
                <Label className="text-xs">Gastos variables estimados (manual)</Label>
                <Input type="number" inputMode="decimal" className="mt-1 font-mono" value={config?.manualVariableExpenses ?? ''}
                  placeholder={suggestion?.averageVariable != null ? `Sugerido: ${formatARS(suggestion.averageVariable)}` : 'Sin historial suficiente'}
                  onChange={(e: any) => setConfig((p: ProjectionConfig) => ({ ...(p ?? {}), manualVariableExpenses: e?.target?.value ? Number(e.target.value) : null }))} />

                {/* Suggestion */}
                {suggestion?.averageVariable != null ? (
                  <div className="flex items-start gap-2 bg-primary/5 border border-primary/20 rounded-lg p-2.5 mt-2 text-xs">
                    <Lightbulb className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p><strong>Sugerencia:</strong> promedio de tus gastos variables de los últimos {suggestion.monthsUsed} mes{suggestion.monthsUsed > 1 ? 'es' : ''} completos: <span className="font-mono font-semibold">{formatARS(suggestion.averageVariable)}</span></p>
                      {(suggestion?.monthsDetail?.length ?? 0) > 0 && (
                        <p className="text-muted-foreground mt-0.5">
                          Meses usados: {suggestion.monthsDetail?.map((m: any) => `${monthLabel(m?.month)} (${formatARS(m?.total)})`).join(', ')}
                        </p>
                      )}
                      <Button size="xs" className="mt-1.5" onClick={applySuggestion}>Usar sugerencia</Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-2 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-2.5 mt-2 text-xs text-amber-800 dark:text-amber-200">
                    <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <p>No hay historial suficiente de gastos variables para sugerir un promedio. Cargá una estimación manual arriba.</p>
                  </div>
                )}
              </div>
            </div>
            <div className="flex justify-end mt-4">
              <Button onClick={handleSaveConfig} loading={saving}><Save className="w-4 h-4 mr-1" /> Guardar supuestos</Button>
            </div>
          </CardContent>
        </Card>
      </SlideIn>

      {/* Extraordinary expenses */}
      <FadeIn>
        <Card className="border-0 mb-6" style={{ boxShadow: 'var(--shadow-md)' }}>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-display flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-warning" /> Gastos extraordinarios
              </CardTitle>
              <Button size="xs" variant="outline" onClick={() => setShowExtraForm(true)}><Plus className="w-3 h-3 mr-1" /> Agregar</Button>
            </div>
          </CardHeader>
          <CardContent>
            {(extras?.length ?? 0) === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No hay gastos extraordinarios cargados.</p>
            ) : (
              <div className="space-y-2">
                {extras?.map((e: ExtraExpense) => (
                  <div key={e?.id} className="flex items-center justify-between bg-muted/30 rounded-lg px-3 py-2">
                    <div>
                      <p className="text-sm font-medium">{e?.description || 'Sin descripción'}</p>
                      <p className="text-xs text-muted-foreground">{monthLabel(e?.targetMonth ?? '')} · <span className="font-mono">{formatARS(e?.amount)}</span></p>
                    </div>
                    <Button variant="ghost" size="icon-sm" onClick={() => deleteExtra(e?.id ?? '')}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </FadeIn>

      {/* Projection table as cards */}
      <FadeIn>
        <h2 className="font-display text-lg font-semibold mb-3 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-primary" /> Proyección mensual
        </h2>
      </FadeIn>

      <Stagger className="space-y-3 mb-6">
        {months?.map((m: MonthProjection) => (
          <StaggerItem key={m?.key}>
            <Card className={cn('border-0 transition-all', (m?.cumulativeBalance ?? 0) < 0 && 'ring-2 ring-red-400 dark:ring-red-600')} style={{ boxShadow: 'var(--shadow-sm)' }}>
              <CardContent className="p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-display font-semibold text-sm">{monthLabel(m?.key ?? '')}</span>
                  <span className={cn('font-mono text-xs px-2 py-0.5 rounded-full', (m?.cumulativeBalance ?? 0) >= 0 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' : 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300')}>
                    Acum: {formatARS(m?.cumulativeBalance)}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div>
                    <p className="text-muted-foreground">Ingresos</p>
                    <p className="font-mono text-emerald-600">{formatARS(m?.estimatedIncome)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">G. Fijos</p>
                    <p className="font-mono text-red-500">{formatARS(m?.fixedExpenses)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">G. Variables</p>
                    <p className="font-mono text-red-500">{formatARS(m?.variableExpenses)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">G. Extra</p>
                    <p className="font-mono text-orange-500">{(m?.extraordinaryExpenses ?? 0) > 0 ? formatARS(m.extraordinaryExpenses) : '-'}</p>
                  </div>
                </div>
                <div className="mt-2 pt-2 border-t border-border flex justify-between items-center text-xs">
                  <span className="text-muted-foreground">Saldo del mes</span>
                  <span className={cn('font-mono font-semibold', (m?.monthlyBalance ?? 0) >= 0 ? 'text-emerald-600' : 'text-red-500')}>{formatARS(m?.monthlyBalance)}</span>
                </div>
                {(m?.cumulativeBalance ?? 0) < 0 && (
                  <div className="flex items-center gap-1 text-[10px] text-red-500 mt-1">
                    <AlertTriangle className="w-3 h-3" /> Saldo acumulado negativo
                  </div>
                )}
              </CardContent>
            </Card>
          </StaggerItem>
        ))}
      </Stagger>

      {/* Final accumulated */}
      <FadeIn>
        <Card className="border-0 mb-6" style={{ boxShadow: 'var(--shadow-md)' }}>
          <CardContent className="p-4 text-center">
            <p className="text-sm text-muted-foreground mb-1">Saldo acumulado al final de los 12 meses</p>
            <p className={cn('font-mono text-2xl font-bold', (months?.[11]?.cumulativeBalance ?? 0) >= 0 ? 'text-emerald-600' : 'text-red-500')}>
              {formatARS(months?.[11]?.cumulativeBalance)}
            </p>
          </CardContent>
        </Card>
      </FadeIn>

      {/* Extra expense dialog */}
      <Dialog open={showExtraForm} onOpenChange={setShowExtraForm}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display">Gasto extraordinario</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-xs">Mes</Label>
              <select className="w-full mt-1 h-9 rounded-md border border-input bg-background px-3 text-sm" value={extraMonth} onChange={(e: any) => setExtraMonth(e?.target?.value ?? '')}>
                <option value="">Elegí un mes</option>
                {monthOptions.map((mo: string) => <option key={mo} value={mo}>{monthLabel(mo)}</option>)}
              </select>
            </div>
            <div>
              <Label className="text-xs">Monto</Label>
              <Input type="number" inputMode="decimal" min="0" value={extraAmount} onChange={(e: any) => setExtraAmount(e?.target?.value ?? '')} className="mt-1 font-mono" />
            </div>
            <div>
              <Label className="text-xs">Descripción</Label>
              <Input value={extraDesc} onChange={(e: any) => setExtraDesc(e?.target?.value ?? '')} placeholder="Ej: Arreglo auto" className="mt-1" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowExtraForm(false)}>Cancelar</Button>
            <Button onClick={addExtra}>Agregar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
