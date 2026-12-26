export function formatINR(amount: number, hideAmounts = false): string {
  if (hideAmounts) return '₹••••';
  const safe = Number.isFinite(amount) ? amount : 0;
  return '₹' + safe.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

export function formatPct(pct: number, hideAmounts = false): string {
  if (hideAmounts) return '••%';
  const safe = Number.isFinite(pct) ? pct : 0;
  return `${safe.toFixed(1)}%`;
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(iso: string): string {
  const today = todayISO();
  if (iso === today) return 'Today';
  const yest = new Date();
  yest.setDate(yest.getDate() - 1);
  const yestStr = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, '0')}-${String(yest.getDate()).padStart(2, '0')}`;
  if (iso === yestStr) return 'Yesterday';

  const dt = new Date(`${iso}T00:00:00`);
  return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export async function hashPin(pin: string): Promise<string> {
  const enc = new TextEncoder().encode(`tracke_pin_v1:${pin}`);
  const buf = await crypto.subtle.digest('SHA-256', enc);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function computeTotals(items: Array<{ type: 'saved' | 'spent' | 'income'; amount: number }>) {
  let saved = 0;
  let spent = 0;
  let income = 0;
  for (const item of items) {
    if (item.type === 'saved') saved += Number(item.amount) || 0;
    else if (item.type === 'spent') spent += Number(item.amount) || 0;
    else if (item.type === 'income') income += Number(item.amount) || 0;
  }
  const totalIn = saved + income;
  const net = totalIn - spent;
  return { saved, spent, income, totalIn, net };
}

export function filterByRange<T extends { occurredOn: string }>(
  items: T[],
  range: 'week' | 'month' | 'all'
): T[] {
  if (range === 'all') return items;
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  return items.filter((item) => {
    const dt = new Date(`${item.occurredOn}T00:00:00`);
    if (range === 'week') {
      const diffDays = (now.getTime() - dt.getTime()) / (1000 * 60 * 60 * 24);
      return diffDays >= 0 && diffDays < 7;
    }
    return dt.getMonth() === now.getMonth() && dt.getFullYear() === now.getFullYear();
  });
}
