// Recordatorios: la configuración se guarda en la base (tabla ReminderConfig) vía /api/reminders.
// En el navegador solo se recuerda qué aviso ya se mostró hoy en este dispositivo.

export interface ReminderSettings {
  dailyEnabled: boolean;
  dailyTime: string; // "HH:MM"
  weeklyEnabled: boolean;
  weeklyDay: number; // 0 = domingo ... 6 = sábado
  weeklyTime: string; // "HH:MM"
}

export const DEFAULT_REMINDERS: ReminderSettings = {
  dailyEnabled: true,
  dailyTime: '21:00',
  weeklyEnabled: true,
  weeklyDay: 0,
  weeklyTime: '18:00',
};

export const WEEK_DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

const LAST_DAILY_KEY = 'finanzas.reminders.lastDaily';
const LAST_WEEKLY_KEY = 'finanzas.reminders.lastWeekly';
export const REMINDERS_CHANGED_EVENT = 'finanzas:reminders-changed';

export async function fetchReminderSettings(): Promise<ReminderSettings> {
  try {
    const res = await fetch('/api/reminders', { cache: 'no-store' });
    if (!res.ok) return DEFAULT_REMINDERS;
    return { ...DEFAULT_REMINDERS, ...(await res.json()) };
  } catch {
    return DEFAULT_REMINDERS;
  }
}

export async function saveReminderSettings(s: ReminderSettings): Promise<boolean> {
  try {
    const res = await fetch('/api/reminders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(s),
    });
    if (!res.ok) return false;
    window.dispatchEvent(new Event(REMINDERS_CHANGED_EVENT));
    return true;
  } catch {
    return false;
  }
}

export const getLastDaily = () => window.localStorage.getItem(LAST_DAILY_KEY);
export const setLastDaily = (day: string) => window.localStorage.setItem(LAST_DAILY_KEY, day);
export const getLastWeekly = () => window.localStorage.getItem(LAST_WEEKLY_KEY);
export const setLastWeekly = (day: string) => window.localStorage.setItem(LAST_WEEKLY_KEY, day);

/** "YYYY-MM-DD" de una fecha en el horario local del dispositivo */
export function localDayKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** "YYYY-MM-DD" de la fecha de un movimiento (se guardan como medianoche UTC del día elegido) */
export function txDayKey(date: string | Date): string {
  return new Date(date).toISOString().slice(0, 10);
}

/** Minutos desde medianoche de un "HH:MM" */
export function timeToMinutes(t: string): number {
  const [h, m] = (t || '0:0').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function nowMinutes(d: Date = new Date()): number {
  return d.getHours() * 60 + d.getMinutes();
}

/** Días (YYYY-MM-DD) de los últimos 7 días terminando hoy */
export function lastSevenDayKeys(today: Date = new Date()): string[] {
  const keys: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    keys.push(localDayKey(d));
  }
  return keys;
}

export function notificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

/** Muestra una notificación del sistema si hay permiso. Devuelve true si se mostró. */
export async function showSystemNotification(title: string, body: string, url = '/'): Promise<boolean> {
  if (!notificationsSupported() || Notification.permission !== 'granted') return false;
  const options: NotificationOptions = { body, icon: '/icon-192.png', badge: '/icon-192.png', tag: title, data: { url } };
  try {
    // En celulares (Android) solo funciona a través del service worker
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, options);
        return true;
      }
    }
    const n = new Notification(title, options);
    n.onclick = () => { window.focus(); window.location.href = url; };
    return true;
  } catch {
    return false;
  }
}
