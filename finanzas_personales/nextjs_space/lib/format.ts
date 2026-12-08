/** Format a number as ARS currency: $ 1.234.567,89 */
export function formatARS(value: number | null | undefined): string {
  const v = value ?? 0;
  return v.toLocaleString('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** Format a Date to dd/mm/aaaa */
export function formatDateAR(date: Date | string | null | undefined): string {
  if (!date) return '';
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'America/Buenos_Aires' });
}

/** Parse dd/mm/yyyy string to Date */
export function parseDateAR(str: string): Date | null {
  const parts = str?.split('/');
  if (parts?.length !== 3) return null;
  const [day, month, year] = parts;
  return new Date(Number(year), Number(month) - 1, Number(day));
}

/** Get current month as YYYY-MM */
export function currentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

/** Get month label in Spanish */
export function monthLabel(key: string): string {
  const [y, m] = key.split('-');
  const d = new Date(Number(y), Number(m) - 1, 1);
  const name = d.toLocaleDateString('es-AR', { month: 'long', year: 'numeric', timeZone: 'America/Buenos_Aires' });
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export function monthKeyFromDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}
