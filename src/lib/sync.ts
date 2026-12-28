import { db } from './db';
import { supabase } from './supabase';
import type {
  BudgetRecord,
  SplitExpenseRecord,
  SplitMemberEmails,
  SplitMembers,
  SplitSettingsRecord,
  SyncAction,
  TransactionRecord,
  UserSettings,
} from '../types';
import { DEFAULT_SETTINGS, DEFAULT_SPLIT_SETTINGS } from '../types';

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
      } else if (item.action === 'upsert_split') {
        const sp = item.payload as unknown as SplitExpenseRecord;
        const { error } = await supabase.from('split_expenses').upsert({
          id: sp.id,
          group_id: sp.groupId ?? null,
          user_id: userId,
          kind: sp.kind,
          title: sp.title,
          amount: sp.amount,
          paid_by: sp.paidBy,
          split_mode: sp.splitMode,
          shares: sp.shares,
          occurred_on: sp.occurredOn,
          created_at: sp.createdAt,
          updated_at: sp.updatedAt,
        });
        if (error) throw error;
        await db.splitExpenses.update(sp.id, { synced: 1, userId });
      } else if (item.action === 'delete_split') {
        const { id } = item.payload as { id: string };
        const { error } = await supabase
          .from('split_expenses')
          .delete()
          .eq('id', id);
        if (error) throw error;
      } else if (item.action === 'upsert_split_settings') {
        const ss = item.payload as unknown as SplitSettingsRecord;
        if (ss.groupId) {
          const cleanEmails = ss.memberEmails.map((e) => e.trim().toLowerCase());
          const { error } = await supabase.from('split_groups').upsert({
            id: ss.groupId,
            owner_id: ss.ownerId ?? userId,
            members: ss.members,
            member_emails: cleanEmails,
            updated_at: ss.updatedAt,
          });
          if (error) throw error;
        } else {
          const { error } = await supabase.from('split_settings').upsert({
            user_id: userId,
            members: ss.members,
            updated_at: ss.updatedAt,
          });
          if (error) throw error;
        }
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

  const [txRes, budgetRes, settingsRes, groupsRes] = await Promise.all([
    supabase
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .order('occurred_on', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase.from('budgets').select('*').eq('user_id', userId),
    supabase.from('user_settings').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('split_groups').select('*').order('updated_at', { ascending: false }),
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

  // Resolve active shared split group (RLS already filters to groups user owns or is invited to by email)
  let activeGroupId: string | undefined;
  if (!groupsRes.error && groupsRes.data && groupsRes.data.length > 0) {
    // Prefer a group the user was invited into with emails, else the latest group they own
    const g =
      groupsRes.data.find((row) => row.owner_id !== userId) ??
      groupsRes.data[0];
    activeGroupId = g.id as string;
    const rawMembers = Array.isArray(g.members) ? (g.members as string[]) : [];
    const rawEmails = Array.isArray(g.member_emails) ? (g.member_emails as string[]) : [];
    const members: SplitMembers = [
      rawMembers[0] || 'You',
      rawMembers[1] || 'Friend 1',
      rawMembers[2] || 'Friend 2',
    ];
    const memberEmails: SplitMemberEmails = [
      rawEmails[0] || '',
      rawEmails[1] || '',
      rawEmails[2] || '',
    ];
    await db.splitSettings.put({
      id: 'default',
      groupId: activeGroupId,
      ownerId: g.owner_id as string,
      members,
      memberEmails,
      updatedAt: g.updated_at as string,
    });
  }

  // Fetch split expenses for the shared group (RLS returns all 3 members' rows!)
  const splitQuery = activeGroupId
    ? supabase
        .from('split_expenses')
        .select('*')
        .eq('group_id', activeGroupId)
        .order('occurred_on', { ascending: false })
        .order('created_at', { ascending: false })
    : supabase
        .from('split_expenses')
        .select('*')
        .eq('user_id', userId)
        .order('occurred_on', { ascending: false })
        .order('created_at', { ascending: false });

  const splitRes = await splitQuery;
  if (!splitRes.error && splitRes.data) {
    const mapped: SplitExpenseRecord[] = splitRes.data.map((row) => {
      const rawShares = Array.isArray(row.shares) ? row.shares : [0, 0, 0];
      return {
        id: row.id as string,
        groupId: (row.group_id as string) || undefined,
        userId: row.user_id as string,
        kind: (row.kind as 'expense' | 'settlement') || 'expense',
        title: (row.title as string) || '',
        amount: Number(row.amount),
        paidBy: (Number(row.paid_by) as 0 | 1 | 2) || 0,
        splitMode: (row.split_mode as 'equal' | 'custom') || 'equal',
        shares: [Number(rawShares[0]) || 0, Number(rawShares[1]) || 0, Number(rawShares[2]) || 0],
        occurredOn: row.occurred_on as string,
        createdAt: row.created_at as string,
        updatedAt: row.updated_at as string,
        synced: 1,
      };
    });
    // Replace synced cache for the active group cleanly so remote deletions propagate
    const remoteIds = new Set(mapped.map((r) => r.id));
    const localRows = await db.splitExpenses.toArray();
    for (const local of localRows) {
      if (local.synced === 1 && !remoteIds.has(local.id)) {
        await db.splitExpenses.delete(local.id);
      }
    }
    await db.splitExpenses.bulkPut(mapped);
  }
}

export async function getLocalSettings(): Promise<UserSettings> {
  const existing = await db.settings.get('default');
  if (existing) return existing;
  await db.settings.put(DEFAULT_SETTINGS);
  return DEFAULT_SETTINGS;
}

export async function getLocalSplitSettings(): Promise<SplitSettingsRecord> {
  const existing = await db.splitSettings.get('default');
  if (existing) {
    return {
      ...DEFAULT_SPLIT_SETTINGS,
      ...existing,
      memberEmails: existing.memberEmails ?? ['', '', ''],
    };
  }
  await db.splitSettings.put(DEFAULT_SPLIT_SETTINGS);
  return DEFAULT_SPLIT_SETTINGS;
}
