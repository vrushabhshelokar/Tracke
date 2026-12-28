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
  | 'upsert_settings'
  | 'upsert_split'
  | 'delete_split'
  | 'upsert_split_settings';

export interface SyncQueueItem {
  id?: number;
  action: SyncAction;
  payload: Record<string, unknown>;
  createdAt: string;
}

export type AppTab = 'home' | 'history' | 'split' | 'reports' | 'budgets' | 'settings';

export type SplitKind = 'expense' | 'settlement';
export type SplitMode = 'equal' | 'custom';
export type SplitMembers = [string, string, string];
export type SplitMemberEmails = [string, string, string];

export interface SplitSettingsRecord {
  id: 'default';
  groupId?: string;
  ownerId?: string;
  members: SplitMembers;
  memberEmails: SplitMemberEmails;
  updatedAt: string;
}

export interface SplitExpenseRecord {
  id: string;
  groupId?: string;
  userId?: string;
  kind: SplitKind;
  title: string;
  amount: number;
  paidBy: 0 | 1 | 2;
  splitMode: SplitMode;
  shares: [number, number, number];
  occurredOn: string;
  createdAt: string;
  updatedAt: string;
  synced: number;
}

export const DEFAULT_SPLIT_SETTINGS: SplitSettingsRecord = {
  id: 'default',
  members: ['You', 'Friend 1', 'Friend 2'],
  memberEmails: ['', '', ''],
  updatedAt: new Date().toISOString(),
};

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
