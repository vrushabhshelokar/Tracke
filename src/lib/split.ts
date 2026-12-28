import type { SplitExpenseRecord } from '../types';

export interface Settlement {
  from: 0 | 1 | 2;
  to: 0 | 1 | 2;
  amount: number;
}

/**
 * Splits `total` into 3 equal rupee amounts (rounded to 2 decimals)
 * ensuring the 3 shares always sum exactly to `total`.
 */
export function splitEqually(total: number): [number, number, number] {
  const paise = Math.round(total * 100);
  const base = Math.floor(paise / 3);
  const rem = paise - base * 3;
  return [
    (base + (rem > 0 ? 1 : 0)) / 100,
    (base + (rem > 1 ? 1 : 0)) / 100,
    base / 100,
  ];
}

/**
 * Computes each member's net balance:
 *   positive => others owe this person
 *   negative => this person owes others
 *
 * For an expense: payer paid `amount`, each person owes `shares[i]`.
 * For a settlement: payer (`from`) paid `amount` directly to the recipient
 * encoded as the single non-zero entry in `shares`.
 */
export function computeSplitBalances(records: SplitExpenseRecord[]): [number, number, number] {
  const bal: [number, number, number] = [0, 0, 0];

  for (const r of records) {
    const paidBy = r.paidBy;
    bal[paidBy] += Number(r.amount) || 0;
    bal[0] -= Number(r.shares[0]) || 0;
    bal[1] -= Number(r.shares[1]) || 0;
    bal[2] -= Number(r.shares[2]) || 0;
  }

  return [
    Math.round(bal[0] * 100) / 100,
    Math.round(bal[1] * 100) / 100,
    Math.round(bal[2] * 100) / 100,
  ];
}

/**
 * Produces the minimum simplified list of "who owes whom" transfers.
 */
export function computeSettlements(balances: [number, number, number]): Settlement[] {
  const debtors: Array<{ idx: 0 | 1 | 2; amt: number }> = [];
  const creditors: Array<{ idx: 0 | 1 | 2; amt: number }> = [];

  ([0, 1, 2] as const).forEach((idx) => {
    const b = Math.round(balances[idx] * 100) / 100;
    if (b < -0.01) debtors.push({ idx, amt: -b });
    else if (b > 0.01) creditors.push({ idx, amt: b });
  });

  debtors.sort((a, b) => b.amt - a.amt);
  creditors.sort((a, b) => b.amt - a.amt);

  const out: Settlement[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const pay = Math.round(Math.min(debtors[i].amt, creditors[j].amt) * 100) / 100;
    if (pay > 0.01) {
      out.push({ from: debtors[i].idx, to: creditors[j].idx, amount: pay });
    }
    debtors[i].amt = Math.round((debtors[i].amt - pay) * 100) / 100;
    creditors[j].amt = Math.round((creditors[j].amt - pay) * 100) / 100;
    if (debtors[i].amt <= 0.01) i++;
    if (creditors[j].amt <= 0.01) j++;
  }

  return out;
}
