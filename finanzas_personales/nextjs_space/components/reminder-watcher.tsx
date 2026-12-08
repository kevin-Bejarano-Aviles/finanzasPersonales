'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { formatARS } from '@/lib/format';
import {
  fetchReminderSettings, getLastDaily, setLastDaily, getLastWeekly, setLastWeekly,
  localDayKey, txDayKey, timeToMinutes, nowMinutes, lastSevenDayKeys,
  showSystemNotification, REMINDERS_CHANGED_EVENT,
} from '@/lib/reminders';

interface Tx { date: string; createdAt: string; type: string; amount: number; isExample?: boolean; }

async function fetchTransactions(): Promise<Tx[]> {
  const res = await fetch('/api/transactions');
  if (!res.ok) return [];
  const data = await res.json();
  return (data?.transactions ?? []).filter((t: Tx) => !t?.isExample);
}

/**
 * Revisa cada minuto (mientras la app está abierta) si toca algún recordatorio.
 * Si la app estaba cerrada a la hora del recordatorio, lo muestra apenas la abrís.
 */
export function ReminderWatcher() {
  const router = useRouter();
  const running = useRef(false);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    const check = async () => {
      if (running.current) return;
      running.current = true;
      try {
        const s = await fetchReminderSettings();
        const now = new Date();
        const today = localDayKey(now);
        const mins = nowMinutes(now);

        const dailyDue = s.dailyEnabled && mins >= timeToMinutes(s.dailyTime) && getLastDaily() !== today;
        const weeklyDue = s.weeklyEnabled && now.getDay() === s.weeklyDay
          && mins >= timeToMinutes(s.weeklyTime) && getLastWeekly() !== today;
        if (!dailyDue && !weeklyDue) return;

        const txs = await fetchTransactions();

        if (weeklyDue) {
          setLastWeekly(today);
          const days = new Set(lastSevenDayKeys(now));
          let gastos = 0, ingresos = 0, count = 0;
          for (const t of txs) {
            if (!days.has(txDayKey(t.date))) continue;
            count++;
            if (t.type === 'ingreso') ingresos += t.amount ?? 0; else gastos += t.amount ?? 0;
          }
          const body = count === 0
            ? 'No cargaste movimientos en los últimos 7 días. ¿Te falta anotar algo?'
            : `Últimos 7 días: gastaste ${formatARS(gastos)} y te entraron ${formatARS(ingresos)}. ¿Falta cargar algo?`;
          await showSystemNotification('Resumen de la semana', body, '/resumen');
          toast('Resumen de la semana', {
            description: body,
            duration: 30000,
            action: { label: 'Ver resumen', onClick: () => router.push('/resumen') },
          });
        }

        if (dailyDue) {
          setLastDaily(today);
          const loadedToday = txs.some((t) => localDayKey(new Date(t.createdAt)) === today);
          if (!loadedToday) {
            const body = 'Hoy no cargaste ningún movimiento. ¿Gastaste algo o te entró plata?';
            await showSystemNotification('¿Anotaste lo de hoy?', body, '/');
            toast('¿Anotaste lo de hoy?', {
              description: body,
              duration: 30000,
              action: { label: 'Cargar ahora', onClick: () => router.push('/') },
            });
          }
        }
      } catch {
        // si falla la red o la base, se vuelve a intentar en el próximo chequeo
      } finally {
        running.current = false;
      }
    };

    check();
    const interval = setInterval(check, 60_000);
    const onVisible = () => { if (document.visibilityState === 'visible') check(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener(REMINDERS_CHANGED_EVENT, check);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener(REMINDERS_CHANGED_EVENT, check);
    };
  }, [router]);

  return null;
}
