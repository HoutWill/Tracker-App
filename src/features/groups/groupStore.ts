import { useState, useEffect, useCallback } from 'react';
import { CurrencyCode } from '../../types';
import { getTodayDateString } from '../../services/storageService';
import { daysBetween } from '../folders/folderUtils';

export interface GroupRecord {
  id: string;
  name: string;
  category: string;
  budget: number;
  currency: CurrencyCode;
  startDate: string;
  endDate: string;
  color: string;
  members: string[];
  inviteCode?: string;
  status: 'Active' | 'Archived' | 'Closed';
  createdAt: number;
}

export const isGroupArchivedOrExpired = (group: GroupRecord, todayStr: string = getTodayDateString()): boolean => {
  if (group.status === 'Archived' || group.status === 'Closed') return true;
  return Boolean(group.endDate) && /^\d{4}-\d{2}-\d{2}$/.test(group.endDate) && group.endDate < todayStr;
};

export interface GroupExpenseRecord {
  id: string;
  groupId: string;
  title: string;
  amount: number;
  currency: CurrencyCode;
  category: string;
  paidBy?: string;
  date: string;
  notes?: string;
  createdAt: number;
}

const GROUPS_KEY = 'pitrack_groups_v1';
const GROUP_EXPENSES_KEY = 'pitrack_group_expenses_v1';
const GROUP_MEMBER_KEY = 'pitrack_group_member_v1';

export const canEditGroupExpense = (
  expense: GroupExpenseRecord,
  group: GroupRecord | null | undefined,
  currentMember?: string | null
): boolean => {
  if (!group || !group.members || group.members.length === 0) return true;
  if (!expense.paidBy) return true;
  if (!currentMember) return false;
  return expense.paidBy.trim().toLowerCase() === currentMember.trim().toLowerCase();
};

const readJson = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
};

const writeJson = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
};

export const computeGroupMetrics = (group: GroupRecord, allExpenses: GroupExpenseRecord[]) => {
  const items = allExpenses
    .filter(e => e.groupId === group.id)
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.createdAt - a.createdAt);

  const totalSpent = items.reduce((sum, e) => sum + e.amount, 0);
  const budget = group.budget || 0;
  const remaining = Math.max(0, budget - totalSpent);
  const over = Math.max(0, totalSpent - budget);
  const progress = budget > 0 ? Math.min(100, Math.round((totalSpent / budget) * 100)) : 0;
  const status: 'Active' | 'Over' = budget > 0 && totalSpent > budget ? 'Over' : 'Active';

  const plannedDays = daysBetween(group.startDate, group.endDate);
  const dailyBudget = budget / plannedDays;
  const memberCount = (group.members || []).length;
  const peopleCount = Math.max(1, memberCount);
  const perPersonSpent = totalSpent / peopleCount;
  const perPersonBudget = budget / peopleCount;

  const memberBalances: Record<string, { paid: number; share: number; net: number }> = {};
  (group.members || []).forEach(m => {
    memberBalances[m] = { paid: 0, share: perPersonSpent, net: -perPersonSpent };
  });
  items.forEach(item => {
    if (item.paidBy) {
      if (!memberBalances[item.paidBy]) {
        memberBalances[item.paidBy] = { paid: 0, share: perPersonSpent, net: -perPersonSpent };
      }
      memberBalances[item.paidBy].paid += item.amount;
      memberBalances[item.paidBy].net = memberBalances[item.paidBy].paid - perPersonSpent;
    }
  });

  return {
    items,
    itemCount: items.length,
    totalSpent,
    budget,
    remaining,
    over,
    progress,
    status,
    plannedDays,
    dailyBudget,
    memberCount,
    peopleCount,
    perPersonSpent,
    perPersonBudget,
    memberBalances,
  };
};

export const useGroupStore = () => {
  const [groups, setGroups] = useState<GroupRecord[]>(() =>
    readJson<GroupRecord[]>(GROUPS_KEY, []).filter(g => !g.id.startsWith('mock-'))
  );
  const [groupExpenses, setGroupExpenses] = useState<GroupExpenseRecord[]>(() =>
    readJson<GroupExpenseRecord[]>(GROUP_EXPENSES_KEY, []).filter(
      e => !e.id.startsWith('mock-') && !e.groupId.startsWith('mock-')
    )
  );

  const [currentMember, setCurrentMemberState] = useState<string>(() => {
    try {
      return localStorage.getItem(GROUP_MEMBER_KEY) || '';
    } catch {
      return '';
    }
  });

  const setCurrentMember = useCallback((name: string) => {
    const clean = name.trim().slice(0, 30);
    setCurrentMemberState(clean);
    try {
      localStorage.setItem(GROUP_MEMBER_KEY, clean);
    } catch {}
  }, []);

  useEffect(() => {
    writeJson(GROUPS_KEY, groups);
  }, [groups]);

  useEffect(() => {
    writeJson(GROUP_EXPENSES_KEY, groupExpenses);
  }, [groupExpenses]);

  const createGroup = useCallback(
    (input: Omit<GroupRecord, 'id' | 'createdAt' | 'status'> & { id?: string; createdAt?: number }): GroupRecord => {
      const next: GroupRecord = {
        ...input,
        id: input.id || `grp-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        name: input.name.trim().slice(0, 50),
        members: Array.isArray(input.members) ? input.members : [],
        status: 'Active',
        createdAt: input.createdAt || Date.now(),
      };
      setGroups(prev => [next, ...prev.filter(g => g.id !== next.id)]);
      return next;
    },
    []
  );

  const updateGroup = useCallback((id: string, patch: Partial<GroupRecord>) => {
    setGroups(prev => prev.map(g => (g.id === id ? { ...g, ...patch } : g)));
  }, []);

  const deleteGroup = useCallback((id: string) => {
    setGroups(prev => prev.filter(g => g.id !== id));
    setGroupExpenses(prev => prev.filter(e => e.groupId !== id));
  }, []);

  const addGroupExpense = useCallback(
    (
      input: Omit<GroupExpenseRecord, 'id' | 'createdAt'> & { id?: string; createdAt?: number }
    ): GroupExpenseRecord | null => {
      const amt = typeof input.amount === 'number' ? input.amount : parseFloat(String(input.amount));
      const cleanTitle = (input.title || '').trim();
      if (!input.groupId || !cleanTitle || isNaN(amt) || !isFinite(amt) || amt <= 0) return null;

      const record: GroupExpenseRecord = {
        ...input,
        id: input.id || `gexp-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        title: cleanTitle.slice(0, 120),
        amount: amt,
        date: input.date || getTodayDateString(),
        createdAt: input.createdAt || Date.now(),
      };
      setGroupExpenses(prev => [record, ...prev.filter(e => e.id !== record.id)]);
      return record;
    },
    []
  );

  const deleteGroupExpense = useCallback(
    (id: string, actorMember?: string) => {
      setGroupExpenses(prev =>
        prev.filter(e => {
          if (e.id !== id) return true;
          const grp = groups.find(g => g.id === e.groupId);
          if (!canEditGroupExpense(e, grp, actorMember ?? currentMember)) {
            return true;
          }
          return false;
        })
      );
    },
    [groups, currentMember]
  );

  const updateGroupExpense = useCallback(
    (id: string, patch: Partial<GroupExpenseRecord>, actorMember?: string) => {
      setGroupExpenses(prev =>
        prev.map(e => {
          if (e.id !== id) return e;
          const grp = groups.find(g => g.id === e.groupId);
          if (!canEditGroupExpense(e, grp, actorMember ?? currentMember)) {
            return e;
          }
          const nextAmt =
            patch.amount !== undefined
              ? typeof patch.amount === 'number'
                ? patch.amount
                : parseFloat(String(patch.amount))
              : e.amount;
          if (isNaN(nextAmt) || !isFinite(nextAmt) || nextAmt <= 0) return e;
          return {
            ...e,
            ...patch,
            paidBy: e.paidBy, // preserve original owner on edit
            title: patch.title !== undefined ? patch.title.trim().slice(0, 120) || e.title : e.title,
            amount: nextAmt,
          };
        })
      );
    },
    [groups, currentMember]
  );

  const archiveGroup = useCallback((id: string) => {
    setGroups(prev => prev.map(g => (g.id === id ? { ...g, status: 'Archived' } : g)));
  }, []);

  const restoreGroup = useCallback((id: string) => {
    setGroups(prev => prev.map(g => (g.id === id ? { ...g, status: 'Active' } : g)));
  }, []);

  return {
    groups,
    groupExpenses,
    currentMember,
    setCurrentMember,
    createGroup,
    updateGroup,
    deleteGroup,
    archiveGroup,
    restoreGroup,
    addGroupExpense,
    updateGroupExpense,
    deleteGroupExpense,
  };
};
