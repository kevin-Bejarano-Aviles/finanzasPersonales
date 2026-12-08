'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { formatARS, formatDateAR, currentMonthKey, monthLabel } from '@/lib/format';
import { Plus, Search, ChevronLeft, ChevronRight, Pencil, Trash2, ArrowUpCircle, ArrowDownCircle, Wallet, Info, X } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FadeIn, SlideIn, Stagger, StaggerItem } from '@/components/ui/animate';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

interface Category { id: string; name: string; type: string; }
interface PaymentMethod { id: string; name: string; }
interface Transaction {
  id: string; date: string; type: string; categoryId: string; description: string;
  paymentMethodId: string; amount: number; expenseType: string | null; isExample: boolean;
  category: Category; paymentMethod: PaymentMethod;
}

export function MovimientosClient() {
  const [month, setMonth] = useState(currentMonthKey());
  const [typeFilter, setTypeFilter] = useState('todos');
  const [catFilter, setCatFilter] = useState('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState({ income: 0, expense: 0, balance: 0 });
  const [categories, setCategories] = useState<Category[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [hasExamples, setHasExamples] = useState(false);

  // Form state
  const [formDate, setFormDate] = useState('');
  const [formType, setFormType] = useState('gasto');
  const [formCategoryId, setFormCategoryId] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formPaymentMethodId, setFormPaymentMethodId] = useState('');
  const [formAmount, setFormAmount] = useState('');
  const [formExpenseType, setFormExpenseType] = useState('variable');
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ month });
      if (typeFilter !== 'todos') params.set('type', typeFilter);
      if (catFilter !== 'todos') params.set('categoryId', catFilter);
      if (searchQuery) params.set('search', searchQuery);

      const [txRes, catRes, pmRes] = await Promise.all([
        fetch(`/api/transactions?${params}`),
        fetch('/api/categories'),
        fetch('/api/payment-methods'),
      ]);
      const txData = await txRes.json();
      const catData = await catRes.json();
      const pmData = await pmRes.json();

      setTransactions(txData?.transactions ?? []);
      setSummary(txData?.summary ?? { income: 0, expense: 0, balance: 0 });
      setCategories(catData ?? []);
      setPaymentMethods(pmData ?? []);
      setHasExamples((txData?.transactions ?? []).some((t: any) => t?.isExample));
    } catch {
      toast.error('Error al cargar los datos');
    } finally {
      setLoading(false);
    }
  }, [month, typeFilter, catFilter, searchQuery]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openNewForm = () => {
    const today = new Date();
    const dd = String(today.getDate()).padStart(2, '0');
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const yyyy = today.getFullYear();
    setFormDate(`${yyyy}-${mm}-${dd}`);
    setFormType('gasto');
    setFormCategoryId('');
    setFormDescription('');
    setFormPaymentMethodId('');
    setFormAmount('');
    setFormExpenseType('variable');
    setEditingTx(null);
    setShowForm(true);
  };

  const openEditForm = (tx: Transaction) => {
    const d = new Date(tx?.date);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    setFormDate(`${yyyy}-${mm}-${dd}`);
    setFormType(tx?.type ?? 'gasto');
    setFormCategoryId(tx?.categoryId ?? '');
    setFormDescription(tx?.description ?? '');
    setFormPaymentMethodId(tx?.paymentMethodId ?? '');
    setFormAmount(String(tx?.amount ?? ''));
    setFormExpenseType(tx?.expenseType ?? 'variable');
    setEditingTx(tx);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!formCategoryId || !formPaymentMethodId || !formAmount || !formDate) {
      toast.error('Completá todos los campos obligatorios');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        date: formDate,
        type: formType,
        categoryId: formCategoryId,
        description: formDescription,
        paymentMethodId: formPaymentMethodId,
        amount: formAmount,
        expenseType: formType === 'gasto' ? formExpenseType : null,
      };
      const url = editingTx ? `/api/transactions/${editingTx.id}` : '/api/transactions';
      const method = editingTx ? 'PUT' : 'POST';
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!res.ok) throw new Error();
      toast.success(editingTx ? 'Movimiento actualizado' : 'Movimiento registrado');
      setShowForm(false);
      fetchData();
    } catch {
      toast.error('Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      await fetch(`/api/transactions/${deletingId}`, { method: 'DELETE' });
      toast.success('Movimiento eliminado');
      setDeletingId(null);
      fetchData();
    } catch {
      toast.error('Error al eliminar');
    }
  };

  const changeMonth = (dir: number) => {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(y, m - 1 + dir, 1);
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  const filteredCategories = categories?.filter((c: Category) => {
    if (formType === 'ingreso') return c?.type === 'ingreso';
    return c?.type === 'gasto';
  }) ?? [];

  return (
    <div className="pt-4 md:pt-20 px-4 max-w-3xl mx-auto pb-4">
      <FadeIn>
        <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight mb-1">Movimientos</h1>
        <p className="text-muted-foreground text-sm mb-5">Registrá y revisá tus ingresos y gastos</p>
      </FadeIn>

      {/* Summary cards */}
      <SlideIn from="bottom">
        <div className="grid grid-cols-3 gap-3 mb-5">
          <Card className="border-0" style={{ boxShadow: 'var(--shadow-sm)' }}>
            <CardContent className="p-3 text-center">
              <ArrowUpCircle className="w-5 h-5 mx-auto mb-1 text-emerald-500" />
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Ingresos</p>
              <p className="font-mono text-sm font-semibold text-emerald-600">{formatARS(summary?.income)}</p>
            </CardContent>
          </Card>
          <Card className="border-0" style={{ boxShadow: 'var(--shadow-sm)' }}>
            <CardContent className="p-3 text-center">
              <ArrowDownCircle className="w-5 h-5 mx-auto mb-1 text-red-500" />
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Gastos</p>
              <p className="font-mono text-sm font-semibold text-red-500">{formatARS(summary?.expense)}</p>
            </CardContent>
          </Card>
          <Card className="border-0" style={{ boxShadow: 'var(--shadow-sm)' }}>
            <CardContent className="p-3 text-center">
              <Wallet className="w-5 h-5 mx-auto mb-1 text-primary" />
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Saldo</p>
              <p className={cn('font-mono text-sm font-semibold', (summary?.balance ?? 0) >= 0 ? 'text-emerald-600' : 'text-red-500')}>{formatARS(summary?.balance)}</p>
            </CardContent>
          </Card>
        </div>
      </SlideIn>

      {/* Month selector + filters */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <div className="flex items-center gap-1 bg-card rounded-lg px-2 py-1" style={{ boxShadow: 'var(--shadow-sm)' }}>
          <Button variant="ghost" size="icon-sm" onClick={() => changeMonth(-1)}><ChevronLeft className="w-4 h-4" /></Button>
          <span className="text-sm font-medium min-w-[120px] text-center">{monthLabel(month)}</span>
          <Button variant="ghost" size="icon-sm" onClick={() => changeMonth(1)}><ChevronRight className="w-4 h-4" /></Button>
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[110px] h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos</SelectItem>
            <SelectItem value="ingreso">Ingresos</SelectItem>
            <SelectItem value="gasto">Gastos</SelectItem>
          </SelectContent>
        </Select>
        <Select value={catFilter} onValueChange={setCatFilter}>
          <SelectTrigger className="w-[130px] h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todas las cat.</SelectItem>
            {categories?.map((c: Category) => <SelectItem key={c?.id} value={c?.id ?? ''}>{c?.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="relative flex-1 min-w-[140px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input
            placeholder="Buscar..."
            value={searchQuery}
            onChange={(e: any) => setSearchQuery(e?.target?.value ?? '')}
            className="h-8 text-xs pl-8"
          />
        </div>
      </div>

      {/* Example notice */}
      {hasExamples && (
        <div className="flex items-start gap-2 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-3 mb-4 text-xs text-amber-800 dark:text-amber-200">
          <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>Algunos movimientos son <strong>de ejemplo</strong> (marcados con [EJEMPLO]). Podés borrarlos desde <strong>Configuración</strong> sin afectar tus datos reales.</span>
        </div>
      )}

      {/* Transaction list */}
      {loading ? (
        <div className="space-y-3">
          {[1,2,3].map((i: number) => <div key={i} className="h-16 bg-muted/50 rounded-xl animate-pulse" />)}
        </div>
      ) : (transactions?.length ?? 0) === 0 ? (
        <Card className="border-0 text-center py-12" style={{ boxShadow: 'var(--shadow-sm)' }}>
          <CardContent>
            <Wallet className="w-10 h-10 mx-auto mb-3 text-muted-foreground/40" />
            <p className="text-muted-foreground text-sm">No hay movimientos en este período.</p>
            <p className="text-muted-foreground text-xs mt-1">Tocá el botón <strong>+</strong> para agregar el primero.</p>
          </CardContent>
        </Card>
      ) : (
        <Stagger className="space-y-2">
          {transactions?.map((tx: Transaction) => (
            <StaggerItem key={tx?.id}>
              <Card className={cn('border-0 transition-all duration-fast hover:scale-[1.01]', tx?.isExample && 'ring-1 ring-amber-300 dark:ring-amber-700')} style={{ boxShadow: 'var(--shadow-sm)' }}>
                <CardContent className="p-3 flex items-center gap-3">
                  <div className={cn('w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0', tx?.type === 'ingreso' ? 'bg-emerald-100 dark:bg-emerald-900/40' : 'bg-red-100 dark:bg-red-900/40')}>
                    {tx?.type === 'ingreso'
                      ? <ArrowUpCircle className="w-4 h-4 text-emerald-600" />
                      : <ArrowDownCircle className="w-4 h-4 text-red-500" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{tx?.description || tx?.category?.name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatDateAR(tx?.date)} · {tx?.category?.name} · {tx?.paymentMethod?.name}
                      {tx?.expenseType ? ` · ${tx.expenseType === 'fijo' ? 'Fijo' : 'Variable'}` : ''}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className={cn('font-mono text-sm font-semibold', tx?.type === 'ingreso' ? 'text-emerald-600' : 'text-red-500')}>
                      {tx?.type === 'ingreso' ? '+' : '-'}{formatARS(tx?.amount)}
                    </p>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <Button variant="ghost" size="icon-sm" onClick={() => openEditForm(tx)}><Pencil className="w-3.5 h-3.5" /></Button>
                    <Button variant="ghost" size="icon-sm" onClick={() => setDeletingId(tx?.id ?? null)}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
                  </div>
                </CardContent>
              </Card>
            </StaggerItem>
          ))}
        </Stagger>
      )}

      {/* FAB */}
      <button
        onClick={openNewForm}
        className="fixed bottom-20 md:bottom-6 right-4 md:right-8 w-14 h-14 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg hover:scale-105 transition-transform z-40"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Form Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md mx-auto">
          <DialogHeader>
            <DialogTitle className="font-display">{editingTx ? 'Editar movimiento' : 'Nuevo movimiento'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-xs">Fecha</Label>
              <Input type="date" value={formDate} onChange={(e: any) => setFormDate(e?.target?.value ?? '')} className="mt-1" />
            </div>
            <div>
              <Label className="text-xs">Tipo</Label>
              <Select value={formType} onValueChange={(v: string) => { setFormType(v); setFormCategoryId(''); }}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ingreso">Ingreso</SelectItem>
                  <SelectItem value="gasto">Gasto</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Categoría</Label>
              <Select value={formCategoryId} onValueChange={setFormCategoryId}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Elegí una categoría" /></SelectTrigger>
                <SelectContent>
                  {filteredCategories?.map((c: Category) => <SelectItem key={c?.id} value={c?.id ?? ''}>{c?.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Descripción</Label>
              <Input value={formDescription} onChange={(e: any) => setFormDescription(e?.target?.value ?? '')} placeholder="Ej: Supermercado Día" className="mt-1" />
            </div>
            <div>
              <Label className="text-xs">Medio de pago</Label>
              <Select value={formPaymentMethodId} onValueChange={setFormPaymentMethodId}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Elegí un medio" /></SelectTrigger>
                <SelectContent>
                  {paymentMethods?.map((pm: PaymentMethod) => <SelectItem key={pm?.id} value={pm?.id ?? ''}>{pm?.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Monto (siempre positivo)</Label>
              <Input type="number" inputMode="decimal" min="0" step="0.01" value={formAmount} onChange={(e: any) => setFormAmount(e?.target?.value ?? '')} placeholder="0,00" className="mt-1 font-mono" />
            </div>
            {formType === 'gasto' && (
              <div>
                <Label className="text-xs">Tipo de gasto</Label>
                <Select value={formExpenseType} onValueChange={setFormExpenseType}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fijo">Fijo</SelectItem>
                    <SelectItem value="variable">Variable</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancelar</Button>
            <Button onClick={handleSave} loading={saving}>{editingTx ? 'Guardar cambios' : 'Registrar'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deletingId} onOpenChange={(o: boolean) => { if (!o) setDeletingId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar este movimiento?</AlertDialogTitle>
            <AlertDialogDescription>Esta acción no se puede deshacer.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">Eliminar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
