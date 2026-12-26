import { db } from './db';
import { supabase } from './supabase';
import type { BudgetRecord, SyncAction, TransactionRecord, UserSettings } from '../types';
import { DEFAULT_SETTINGS } from '../types';

export async function enqueueSync(action: SyncAction, payload: Record<string, unknown>) {
  await db.syncQueue.add({
    action,
    payload,
    createdAt: new Date().toISOString(),
  });
}

export async function flushSyncQueue(userId: string): Promise<{ pushed: number; remaining: number }> {
  if (!supabase || !navigator.onLine) {
    const remaining = await db.syncQueue.count();
    return { pushed: 0, remaining };
  }

  const items = await db.syncQueue.orderBy('id').toArray();
  let pushed = 0;

  for (const item of items) {
    try {
      if (item.action === 'upsert_tx') {
        const tx = item.payload as unknown as TransactionRecord;
        const { error } = await supabase.from('transactions').upsert({
          id: tx.id,
          user_id: userId,
          type: tx.type,
          amount: tx.amount,
          note: tx.note,
          category: tx.category,
          occurred_on: tx.occurredOn,
          created_at: tx.createdAt,
          updated_at: tx.updatedAt,
        });
        if (error) throw error;
        await db.transactions.update(tx.id, { synced: 1, userId });
      } else if (item.action === 'delete_tx') {
        const { id } = item.payload as { id: string };
        const { error } = await supabase
          .from('transactions')
          .delete()
          .eq('id', id)
          .eq('user_id', userId);
        if (error) throw error;
      } else if (item.action === 'upsert_budget') {
        const b = item.payload as unknown as BudgetRecord;
        const { error } = await supabase.from('budgets').upsert(
          {
            id: b.id,
            user_id: userId,
            category: b.category,
            monthly_limit: b.monthlyLimit,
            updated_at: b.updatedAt,
          },
          { onConflict: 'user_id,category' }
        );
        if (error) throw error;
        await db.budgets.update(b.id, { synced: 1, userId });
      } else if (item.action === 'delete_budget') {
        const { id } = item.payload as { id: string };
        const { error } = await supabase
          .from('budgets')
          .delete()
          .eq('id', id)
          .eq('user_id', userId);
        if (error) throw error;
      } else if (item.action === 'upsert_settings') {
        const s = item.payload as unknown as UserSettings;
        const { error } = await supabase.from('user_settings').upsert({
          user_id: userId,
          goal_name: s.goalName,
          goal_target: s.goalTarget,
          theme: s.theme,
          updated_at: s.updatedAt,
        });
        if (error) throw error;
      }

      if (item.id !== undefined) {
        await db.syncQueue.delete(item.id);
      }
      pushed++;
    } catch {
      // Stop on first failure (offline or transient error) so order is preserved
      break;
    }
  }

  const remaining = await db.syncQueue.count();
  return { pushed, remaining };
}

export async function pullFromSupabase(userId: string): Promise<void> {
  if (!supabase || !navigator.onLine) return;

  // Flush local pending changes first so we don't overwrite them
  await flushSyncQueue(userId);

  const [txRes, budgetRes, settingsRes] = await Promise.all([
    supabase
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .order('occurred_on', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase.from('budgets').select('*').eq('user_id', userId),
    supabase.from('user_settings').select('*').eq('user_id', userId).maybeSingle(),
  ]);

  if (!txRes.error && txRes.data) {
    const mapped: TransactionRecord[] = txRes.data.map((row) => ({
      id: row.id as string,
      userId: row.user_id as string,
      type: row.type as 'saved' | 'spent' | 'income',
      amount: Number(row.amount),
      note: (row.note as string) || '',
      category: (row.category as string) || 'General',
      occurredOn: row.occurred_on as string,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string,
      synced: 1,
    }));
    await db.transactions.bulkPut(mapped);
  }

  if (!budgetRes.error && budgetRes.data) {
    const mapped: BudgetRecord[] = budgetRes.data.map((row) => ({
      id: row.id as string,
      userId: row.user_id as string,
      category: row.category as string,
      monthlyLimit: Number(row.monthly_limit),
      updatedAt: row.updated_at as string,
      synced: 1,
    }));
    await db.budgets.bulkPut(mapped);
  }

  if (!settingsRes.error && settingsRes.data) {
    const local = (await db.settings.get('default')) ?? DEFAULT_SETTINGS;
    await db.settings.put({
      ...local,
      id: 'default',
      goalName: (settingsRes.data.goal_name as string) || 'MacBook',
      goalTarget: Number(settingsRes.data.goal_target) || 100000,
      theme: (settingsRes.data.theme as 'dark' | 'light') || 'dark',
      updatedAt: settingsRes.data.updated_at as string,
    });
  }
}

export async function getLocalSettings(): Promise<UserSettings> {
  const existing = await db.settings.get('default');
  if (existing) return existing;
  await db.settings.put(DEFAULT_SETTINGS);
  return DEFAULT_SETTINGS;
}
