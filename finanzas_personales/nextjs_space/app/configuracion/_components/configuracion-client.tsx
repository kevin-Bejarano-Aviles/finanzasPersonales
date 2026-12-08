'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { formatARS } from '@/lib/format';
import { Tag, CreditCard, Target, Trash2, Plus, Pencil, Check, X, Info, BookOpen, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { FadeIn, Stagger, StaggerItem } from '@/components/ui/animate';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { cn } from '@/lib/utils';
import { RemindersCard } from './reminders-card';

interface Category { id: string; name: string; type: string; }
interface PaymentMethod { id: string; name: string; }
interface Budget { id: string; categoryId: string; amount: number; category: Category; }

export function ConfiguracionClient() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);

  // Add/edit state
  const [newCatName, setNewCatName] = useState('');
  const [newCatType, setNewCatType] = useState('gasto');
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [editCatName, setEditCatName] = useState('');

  const [newPmName, setNewPmName] = useState('');
  const [editingPm, setEditingPm] = useState<PaymentMethod | null>(null);
  const [editPmName, setEditPmName] = useState('');

  const [budgetCatId, setBudgetCatId] = useState('');
  const [budgetAmount, setBudgetAmount] = useState('');

  const [showDeleteExamples, setShowDeleteExamples] = useState(false);
  const [showDeleteAll, setShowDeleteAll] = useState(false);
  const [hasExamples, setHasExamples] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, pmRes, budRes, txRes] = await Promise.all([
        fetch('/api/categories'),
        fetch('/api/payment-methods'),
        fetch('/api/budgets'),
        fetch('/api/transactions?'),
      ]);
      setCategories(await catRes.json() ?? []);
      setPaymentMethods(await pmRes.json() ?? []);
      setBudgets(await budRes.json() ?? []);
      const txData = await txRes.json();
      setHasExamples((txData?.transactions ?? []).some((t: any) => t?.isExample));
    } catch {
      toast.error('Error al cargar datos');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Category CRUD
  const addCategory = async () => {
    if (!newCatName?.trim()) { toast.error('Escribí un nombre'); return; }
    try {
      await fetch('/api/categories', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: newCatName.trim(), type: newCatType }) });
      toast.success('Categoría agregada');
      setNewCatName('');
      fetchData();
    } catch { toast.error('Error'); }
  };

  const saveEditCat = async () => {
    if (!editingCat || !editCatName?.trim()) return;
    try {
      await fetch(`/api/categories/${editingCat.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: editCatName.trim() }) });
      toast.success('Categoría actualizada');
      setEditingCat(null);
      fetchData();
    } catch { toast.error('Error'); }
  };

  const deleteCat = async (id: string) => {
    try {
      const res = await fetch(`/api/categories/${id}`, { method: 'DELETE' });
      if (!res.ok) { const d = await res.json(); toast.error(d?.error ?? 'Error'); return; }
      toast.success('Categoría eliminada');
      fetchData();
    } catch { toast.error('Error'); }
  };

  // Payment method CRUD
  const addPm = async () => {
    if (!newPmName?.trim()) { toast.error('Escribí un nombre'); return; }
    try {
      await fetch('/api/payment-methods', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: newPmName.trim() }) });
      toast.success('Medio de pago agregado');
      setNewPmName('');
      fetchData();
    } catch { toast.error('Error'); }
  };

  const saveEditPm = async () => {
    if (!editingPm || !editPmName?.trim()) return;
    try {
      await fetch(`/api/payment-methods/${editingPm.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: editPmName.trim() }) });
      toast.success('Medio de pago actualizado');
      setEditingPm(null);
      fetchData();
    } catch { toast.error('Error'); }
  };

  const deletePm = async (id: string) => {
    try {
      const res = await fetch(`/api/payment-methods/${id}`, { method: 'DELETE' });
      if (!res.ok) { const d = await res.json(); toast.error(d?.error ?? 'Error'); return; }
      toast.success('Medio eliminado');
      fetchData();
    } catch { toast.error('Error'); }
  };

  // Budget
  const saveBudget = async () => {
    if (!budgetCatId || !budgetAmount) { toast.error('Elegí categoría y monto'); return; }
    try {
      await fetch('/api/budgets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ categoryId: budgetCatId, amount: budgetAmount }) });
      toast.success('Presupuesto guardado');
      setBudgetCatId(''); setBudgetAmount('');
      fetchData();
    } catch { toast.error('Error'); }
  };

  // Delete examples / all
  const handleDeleteExamples = async () => {
    try {
      const res = await fetch('/api/transactions/delete-examples', { method: 'DELETE' });
      const d = await res.json();
      toast.success(`${d?.deleted ?? 0} movimientos de ejemplo eliminados`);
      setShowDeleteExamples(false);
      fetchData();
    } catch { toast.error('Error'); }
  };

  const handleDeleteAll = async () => {
    try {
      const res = await fetch('/api/transactions/delete-all', { method: 'DELETE' });
      const d = await res.json();
      toast.success(`${d?.deleted ?? 0} movimientos eliminados`);
      setShowDeleteAll(false);
      fetchData();
    } catch { toast.error('Error'); }
  };

  const gastoCats = categories?.filter((c: Category) => c?.type === 'gasto') ?? [];

  if (loading) {
    return (
      <div className="pt-4 md:pt-20 px-4 max-w-3xl mx-auto pb-4 space-y-3">
        {[1,2,3].map((i: number) => <div key={i} className="h-20 bg-muted/50 rounded-xl animate-pulse" />)}
      </div>
    );
  }

  return (
    <div className="pt-4 md:pt-20 px-4 max-w-3xl mx-auto pb-4">
      <FadeIn>
        <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight mb-1">Configuración</h1>
        <p className="text-muted-foreground text-sm mb-5">Personalizá recordatorios, categorías, medios de pago y presupuestos</p>
      </FadeIn>

      <div className="space-y-5">
        {/* Reminders */}
        <FadeIn>
          <RemindersCard />
        </FadeIn>

        {/* Categories */}
        <FadeIn>
          <Card className="border-0" style={{ boxShadow: 'var(--shadow-md)' }}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-display flex items-center gap-2"><Tag className="w-4 h-4 text-primary" /> Categorías</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2 mb-3">
                <Input placeholder="Nueva categoría" value={newCatName} onChange={(e: any) => setNewCatName(e?.target?.value ?? '')} className="flex-1" />
                <Select value={newCatType} onValueChange={setNewCatType}>
                  <SelectTrigger className="w-[100px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gasto">Gasto</SelectItem>
                    <SelectItem value="ingreso">Ingreso</SelectItem>
                  </SelectContent>
                </Select>
                <Button size="sm" onClick={addCategory}><Plus className="w-4 h-4" /></Button>
              </div>
              <div className="space-y-1">
                {categories?.map((c: Category) => (
                  <div key={c?.id} className="flex items-center gap-2 bg-muted/30 rounded-lg px-3 py-2">
                    {editingCat?.id === c?.id ? (
                      <>
                        <Input value={editCatName} onChange={(e: any) => setEditCatName(e?.target?.value ?? '')} className="flex-1 h-7 text-sm" />
                        <Button variant="ghost" size="icon-sm" onClick={saveEditCat}><Check className="w-3.5 h-3.5 text-emerald-500" /></Button>
                        <Button variant="ghost" size="icon-sm" onClick={() => setEditingCat(null)}><X className="w-3.5 h-3.5" /></Button>
                      </>
                    ) : (
                      <>
                        <span className="flex-1 text-sm">{c?.name}</span>
                        <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full', c?.type === 'ingreso' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' : 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300')}>
                          {c?.type === 'ingreso' ? 'Ingreso' : 'Gasto'}
                        </span>
                        <Button variant="ghost" size="icon-sm" onClick={() => { setEditingCat(c); setEditCatName(c?.name ?? ''); }}><Pencil className="w-3.5 h-3.5" /></Button>
                        <Button variant="ghost" size="icon-sm" onClick={() => deleteCat(c?.id ?? '')}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
                      </>
                    )}
                  </div>
                ))}
                {(categories?.length ?? 0) === 0 && <p className="text-sm text-muted-foreground text-center py-3">No hay categorías. Agregá la primera arriba.</p>}
              </div>
            </CardContent>
          </Card>
        </FadeIn>

        {/* Payment methods */}
        <FadeIn>
          <Card className="border-0" style={{ boxShadow: 'var(--shadow-md)' }}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-display flex items-center gap-2"><CreditCard className="w-4 h-4 text-primary" /> Medios de pago</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2 mb-3">
                <Input placeholder="Nuevo medio" value={newPmName} onChange={(e: any) => setNewPmName(e?.target?.value ?? '')} className="flex-1" />
                <Button size="sm" onClick={addPm}><Plus className="w-4 h-4" /></Button>
              </div>
              <div className="space-y-1">
                {paymentMethods?.map((pm: PaymentMethod) => (
                  <div key={pm?.id} className="flex items-center gap-2 bg-muted/30 rounded-lg px-3 py-2">
                    {editingPm?.id === pm?.id ? (
                      <>
                        <Input value={editPmName} onChange={(e: any) => setEditPmName(e?.target?.value ?? '')} className="flex-1 h-7 text-sm" />
                        <Button variant="ghost" size="icon-sm" onClick={saveEditPm}><Check className="w-3.5 h-3.5 text-emerald-500" /></Button>
                        <Button variant="ghost" size="icon-sm" onClick={() => setEditingPm(null)}><X className="w-3.5 h-3.5" /></Button>
                      </>
                    ) : (
                      <>
                        <span className="flex-1 text-sm">{pm?.name}</span>
                        <Button variant="ghost" size="icon-sm" onClick={() => { setEditingPm(pm); setEditPmName(pm?.name ?? ''); }}><Pencil className="w-3.5 h-3.5" /></Button>
                        <Button variant="ghost" size="icon-sm" onClick={() => deletePm(pm?.id ?? '')}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
                      </>
                    )}
                  </div>
                ))}
                {(paymentMethods?.length ?? 0) === 0 && <p className="text-sm text-muted-foreground text-center py-3">No hay medios de pago. Agregá el primero arriba.</p>}
              </div>
            </CardContent>
          </Card>
        </FadeIn>

        {/* Budgets */}
        <FadeIn>
          <Card className="border-0" style={{ boxShadow: 'var(--shadow-md)' }}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-display flex items-center gap-2"><Target className="w-4 h-4 text-primary" /> Presupuesto por categoría</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2 mb-3">
                <Select value={budgetCatId} onValueChange={setBudgetCatId}>
                  <SelectTrigger className="flex-1"><SelectValue placeholder="Categoría de gasto" /></SelectTrigger>
                  <SelectContent>
                    {gastoCats?.map((c: Category) => <SelectItem key={c?.id} value={c?.id ?? ''}>{c?.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Input type="number" placeholder="Monto" value={budgetAmount} onChange={(e: any) => setBudgetAmount(e?.target?.value ?? '')} className="w-[120px] font-mono" />
                <Button size="sm" onClick={saveBudget}><Check className="w-4 h-4" /></Button>
              </div>
              <div className="space-y-1">
                {budgets?.map((b: Budget) => (
                  <div key={b?.id} className="flex items-center justify-between bg-muted/30 rounded-lg px-3 py-2">
                    <span className="text-sm">{b?.category?.name}</span>
                    <span className="font-mono text-sm text-muted-foreground">{formatARS(b?.amount)}</span>
                  </div>
                ))}
                {(budgets?.length ?? 0) === 0 && <p className="text-sm text-muted-foreground text-center py-3">No hay presupuestos definidos. Elegí una categoría de gasto y un monto.</p>}
              </div>
            </CardContent>
          </Card>
        </FadeIn>

        {/* Data management */}
        <FadeIn>
          <Card className="border-0" style={{ boxShadow: 'var(--shadow-md)' }}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-display flex items-center gap-2"><Trash2 className="w-4 h-4 text-destructive" /> Datos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {hasExamples && (
                <div className="flex items-start gap-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-3">
                  <Info className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-amber-800 dark:text-amber-200">Datos de ejemplo activos</p>
                    <p className="text-xs text-amber-700 dark:text-amber-300 mt-0.5">Tenés movimientos marcados como [EJEMPLO]. Borrarlos no afecta tus datos reales.</p>
                    <Button size="xs" variant="outline" className="mt-2 text-amber-700 border-amber-300" onClick={() => setShowDeleteExamples(true)}>
                      <Trash2 className="w-3 h-3 mr-1" /> Borrar datos de ejemplo
                    </Button>
                  </div>
                </div>
              )}
              <Button variant="destructive" size="sm" onClick={() => setShowDeleteAll(true)}>
                <AlertTriangle className="w-4 h-4 mr-1" /> Vaciar todo el registro
              </Button>
              <p className="text-[10px] text-muted-foreground">Esto elimina TODOS los movimientos. Las categorías, medios de pago y presupuestos se mantienen.</p>
            </CardContent>
          </Card>
        </FadeIn>

        {/* How to use */}
        <FadeIn>
          <Card className="border-0" style={{ boxShadow: 'var(--shadow-md)' }}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-display flex items-center gap-2"><BookOpen className="w-4 h-4 text-primary" /> Cómo usar</CardTitle>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible>
                <AccordionItem value="uso">
                  <AccordionTrigger className="text-sm">Guía rápida</AccordionTrigger>
                  <AccordionContent className="text-sm space-y-2 text-muted-foreground">
                    <p><strong>1. Configurá tus categorías</strong> — Arriba en esta misma página podés agregar, renombrar o borrar categorías de ingreso y gasto.</p>
                    <p><strong>2. Configurá medios de pago</strong> — Efectivo, Débito, Crédito, Transferencia, o lo que uses.</p>
                    <p><strong>3. Registrá movimientos</strong> — En la sección Movimientos, tocá el botón + para cargar ingresos o gastos. La fecha se pone sola en hoy.</p>
                    <p><strong>4. Revisá el resumen</strong> — En Resumen Mensual ves cuánto gastaste por categoría, si te pasaste del presupuesto, y la tendencia de los últimos meses.</p>
                    <p><strong>5. Proyectá</strong> — En Proyección cargá tus supuestos y la app te muestra cómo van a evolucionar tus finanzas los próximos 12 meses.</p>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="colores">
                  <AccordionTrigger className="text-sm">Leyenda de colores</AccordionTrigger>
                  <AccordionContent className="text-sm space-y-1.5">
                    <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-emerald-500" /> Verde: ingresos o dentro del presupuesto</div>
                    <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-red-500" /> Rojo: gastos, presupuesto superado o saldo negativo</div>
                    <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-amber-500" /> Amarillo/naranja: datos de ejemplo o advertencias</div>
                    <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-primary" /> Teal: saldo positivo o acento de la app</div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>
        </FadeIn>
      </div>

      {/* Dialogs */}
      <AlertDialog open={showDeleteExamples} onOpenChange={setShowDeleteExamples}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Borrar los datos de ejemplo?</AlertDialogTitle>
            <AlertDialogDescription>Se van a eliminar todos los movimientos marcados como [EJEMPLO]. Tus datos reales no se tocan.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteExamples} className="bg-destructive text-destructive-foreground">Sí, borrar ejemplos</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showDeleteAll} onOpenChange={setShowDeleteAll}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Vaciar TODO el registro?</AlertDialogTitle>
            <AlertDialogDescription>Esto elimina TODOS los movimientos (ejemplos y reales). Las categorías, medios de pago y presupuestos se mantienen. Esta acción no se puede deshacer.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteAll} className="bg-destructive text-destructive-foreground">Sí, vaciar todo</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
