import Dexie, { type Table } from 'dexie';
import type { BudgetRecord, SyncQueueItem, TransactionRecord, UserSettings } from '../types';

class TrackeDB extends Dexie {
  transactions!: Table<TransactionRecord, string>;
  budgets!: Table<BudgetRecord, string>;
  settings!: Table<UserSettings, string>;
  syncQueue!: Table<SyncQueueItem, number>;

  constructor() {
    super('tracke_offline_db');
    this.version(1).stores({
      transactions: 'id, type, occurredOn, category, synced, createdAt',
      budgets: 'id, category, synced',
      settings: 'id',
      syncQueue: '++id, action, createdAt',
    });
  }
}

export const db = new TrackeDB();
