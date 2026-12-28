import Dexie, { type Table } from 'dexie';
import type {
  BudgetRecord,
  SplitExpenseRecord,
  SplitSettingsRecord,
  SyncQueueItem,
  TransactionRecord,
  UserSettings,
} from '../types';

class TrackeDB extends Dexie {
  transactions!: Table<TransactionRecord, string>;
  budgets!: Table<BudgetRecord, string>;
  settings!: Table<UserSettings, string>;
  syncQueue!: Table<SyncQueueItem, number>;
  splitExpenses!: Table<SplitExpenseRecord, string>;
  splitSettings!: Table<SplitSettingsRecord, string>;

  constructor() {
    super('tracke_offline_db');
    this.version(1).stores({
      transactions: 'id, type, occurredOn, category, synced, createdAt',
      budgets: 'id, category, synced',
      settings: 'id',
      syncQueue: '++id, action, createdAt',
    });
    this.version(2).stores({
      transactions: 'id, type, occurredOn, category, synced, createdAt',
      budgets: 'id, category, synced',
      settings: 'id',
      syncQueue: '++id, action, createdAt',
      splitExpenses: 'id, kind, occurredOn, synced, createdAt',
      splitSettings: 'id',
    });
  }
}

export const db = new TrackeDB();
