'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Bell, BellRing } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  ReminderSettings, DEFAULT_REMINDERS, WEEK_DAYS,
  fetchReminderSettings, saveReminderSettings, notificationsSupported, showSystemNotification,
} from '@/lib/reminders';

type Perm = NotificationPermission | 'unsupported';

export function RemindersCard() {
  const [s, setS] = useState<ReminderSettings>(DEFAULT_REMINDERS);
  const [perm, setPerm] = useState<Perm>('default');

  useEffect(() => {
    fetchReminderSettings().then(setS);
    setPerm(notificationsSupported() ? Notification.permission : 'unsupported');
  }, []);

  const update = async (patch: Partial<ReminderSettings>) => {
    const prev = s;
    const next = { ...s, ...patch };
    setS(next);
    const ok = await saveReminderSettings(next);
    if (!ok) { setS(prev); toast.error('No se pudo guardar el recordatorio'); }
  };

  const enableNotifications = async () => {
    if (!notificationsSupported()) return;
    const p = await Notification.requestPermission();
    setPerm(p);
    if (p === 'granted') toast.success('Notificaciones activadas');
    else toast.error('No se dieron permisos de notificación');
  };

  const test = async () => {
    const shown = await showSystemNotification('Prueba de recordatorio', 'Así te va a llegar el aviso para cargar tus movimientos.');
    if (!shown) toast('Prueba de recordatorio', { description: 'Así te va a aparecer el aviso dentro de la app.' });
  };

  return (
    <Card className="border-0" style={{ boxShadow: 'var(--shadow-md)' }}>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-display flex items-center gap-2"><Bell className="w-4 h-4 text-primary" /> Recordatorios</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <div>
              <Label htmlFor="rem-daily" className="text-sm">Recordatorio diario</Label>
              <p className="text-xs text-muted-foreground">Te avisa si ese día no cargaste ningún movimiento.</p>
            </div>
            <Switch id="rem-daily" checked={s.dailyEnabled} onCheckedChange={(v: boolean) => update({ dailyEnabled: v })} />
          </div>
          {s.dailyEnabled && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Todos los días a las</span>
              <Input type="time" value={s.dailyTime} onChange={(e: any) => e?.target?.value && update({ dailyTime: e.target.value })} className="w-[120px] font-mono" />
            </div>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <div>
              <Label htmlFor="rem-weekly" className="text-sm">Resumen semanal</Label>
              <p className="text-xs text-muted-foreground">Te muestra cuánto gastaste y cuánto te entró en los últimos 7 días.</p>
            </div>
            <Switch id="rem-weekly" checked={s.weeklyEnabled} onCheckedChange={(v: boolean) => update({ weeklyEnabled: v })} />
          </div>
          {s.weeklyEnabled && (
            <div className="flex flex-wrap items-center gap-2">
              <Select value={String(s.weeklyDay)} onValueChange={(v: string) => update({ weeklyDay: Number(v) })}>
                <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {WEEK_DAYS.map((d, i) => <SelectItem key={d} value={String(i)}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
              <span className="text-sm text-muted-foreground">a las</span>
              <Input type="time" value={s.weeklyTime} onChange={(e: any) => e?.target?.value && update({ weeklyTime: e.target.value })} className="w-[120px] font-mono" />
            </div>
          )}
        </div>

        <div className="rounded-xl bg-muted/40 p-3 space-y-2">
          {perm === 'granted' ? (
            <p className="text-xs text-muted-foreground flex items-center gap-1.5"><BellRing className="w-3.5 h-3.5 text-primary" /> Notificaciones activadas en este dispositivo.</p>
          ) : perm === 'denied' ? (
            <p className="text-xs text-muted-foreground">Bloqueaste las notificaciones para esta página. Podés habilitarlas desde la configuración del navegador. Igual vas a ver los avisos dentro de la app.</p>
          ) : perm === 'unsupported' ? (
            <p className="text-xs text-muted-foreground">Este navegador no permite notificaciones. Vas a ver los avisos dentro de la app.</p>
          ) : (
            <Button size="sm" variant="outline" onClick={enableNotifications}><BellRing className="w-4 h-4 mr-1" /> Activar notificaciones</Button>
          )}
          <p className="text-[11px] text-muted-foreground">Los avisos aparecen mientras la app está abierta (aunque sea en otra pestaña). Si estaba cerrada a esa hora, te aparecen apenas la abras. Los horarios se guardan en la base, así que valen para todos tus dispositivos.</p>
          <Button size="xs" variant="ghost" onClick={test}>Probar aviso</Button>
        </div>
      </CardContent>
    </Card>
  );
}
