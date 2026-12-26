export type TransactionType = 'saved' | 'spent' | 'income';

export interface TransactionRecord {
  id: string;
  userId?: string;
  type: TransactionType;
  amount: number;
  note: string;
  category: string;
  occurredOn: string; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
  synced: number; // 0 = pending sync, 1 = synced
}

export interface BudgetRecord {
  id: string;
  userId?: string;
  category: string;
  monthlyLimit: number;
  updatedAt: string;
  synced: number;
}

export interface UserSettings {
  id: 'default';
  goalName: string;
  goalTarget: number;
  theme: 'dark' | 'light';
  pinHash: string | null;
  updatedAt: string;
}

export type SyncAction =
  | 'upsert_tx'
  | 'delete_tx'
  | 'upsert_budget'
  | 'delete_budget'
  | 'upsert_settings';

export interface SyncQueueItem {
  id?: number;
  action: SyncAction;
  payload: Record<string, unknown>;
  createdAt: string;
}

export type AppTab = 'home' | 'history' | 'reports' | 'budgets' | 'settings';

export const CATEGORIES: Record<TransactionType, string[]> = {
  saved: ['MacBook Fund', 'Skipped Spend', 'Cash Aside', 'Spare Change'],
  spent: ['Food & Chai', 'Travel', 'Recharge', 'College / Study', 'Fun', 'Other'],
  income: ['Salary (Manual)', 'Pocket Money', 'Freelance / Gig', 'Gift', 'Refund'],
};

export const DEFAULT_SETTINGS: UserSettings = {
  id: 'default',
  goalName: 'MacBook',
  goalTarget: 100000,
  theme: 'dark',
  pinHash: null,
  updatedAt: new Date().toISOString(),
};
