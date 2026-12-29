import { ExpenseItem, TripFolder } from '../../types';

export const PASTEL_PALETTE = [
  { id: 'sky', label: 'Sky', hex: '#4A99E9' },
  { id: 'coral', label: 'Coral', hex: '#ED6C6C' },
  { id: 'peach', label: 'Peach', hex: '#F3A85B' },
  { id: 'rose', label: 'Rose', hex: '#EC668C' },
  { id: 'steel', label: 'Steel', hex: '#6C7B8A' },
  { id: 'charcoal', label: 'Slate', hex: '#48484A' },
] as const;

export const SAVING_CATEGORIES = ['vault', 'emergency', 'goal', 'gold', 'stocks', 'income', 'house', 'gadget', 'phone', 'car'];

export interface FolderTemplate {
  label: string;
  category: string;
  defaultBudget: number;
  days: number;
  color: string;
}

export const EXPENSE_TEMPLATES: FolderTemplate[] = [
  { label: 'Travel', category: 'Travel', defaultBudget: 300, days: 3, color: '#4A99E9' },
  { label: 'Team', category: 'Team', defaultBudget: 150, days: 2, color: '#F3A85B' },
  { label: 'Party', category: 'Party', defaultBudget: 100, days: 1, color: '#EC668C' },
  { label: 'Food', category: 'Food', defaultBudget: 120, days: 7, color: '#ED6C6C' },
  { label: 'Home', category: 'Home', defaultBudget: 250, days: 30, color: '#6C7B8A' },
  { label: 'Work', category: 'Work', defaultBudget: 200, days: 14, color: '#48484A' },
];

export const SAVING_TEMPLATES: FolderTemplate[] = [
  { label: 'House', category: 'House', defaultBudget: 2000, days: 30, color: '#4A99E9' },
  { label: 'Gadget', category: 'Gadget', defaultBudget: 800, days: 30, color: '#6C7B8A' },
  { label: 'Phone', category: 'Phone', defaultBudget: 600, days: 30, color: '#EC668C' },
  { label: 'Car', category: 'Car', defaultBudget: 3000, days: 30, color: '#F3A85B' },
  { label: 'Vault', category: 'Vault', defaultBudget: 500, days: 30, color: '#48484A' },
  { label: 'Emergency', category: 'Emergency', defaultBudget: 1000, days: 60, color: '#ED6C6C' },
];

export interface SharedExpenseItem {
  id: string;
  title: string;
  amount: number;
  currency: 'USD' | 'KHR';
  paidBy: string;
  date: string;
  createdAt: number;
}

export interface SharedFolderPayload {
  code: string;
  id: string;
  name: string;
  category: string;
  budget: number;
  currency: 'USD' | 'KHR';
  type?: 'EXPENSE' | 'SAVING';
  color?: string;
  startDate: string;
  endDate: string;
  members: string[];
  expenses: SharedExpenseItem[];
  updatedAt: number;
}

export const getFolderType = (trip: TripFolder): 'EXPENSE' | 'SAVING' => {
  if (trip.type === 'SAVING') return 'SAVING';
  if (trip.type === 'EXPENSE') return 'EXPENSE';
  return SAVING_CATEGORIES.includes((trip.category || '').toLowerCase()) ? 'SAVING' : 'EXPENSE';
};

export const getFolderColor = (trip: TripFolder, index = 0): string => {
  if (trip.color && /^#[0-9a-fA-F]{6}$/.test(trip.color)) {
    return trip.color;
  }
  return PASTEL_PALETTE[Math.max(0, index) % PASTEL_PALETTE.length].hex;
};

/**
 * Strict folder membership check (tripId match only — zero fuzzy matching).
 */
export const isExpenseInFolder = (expense: ExpenseItem, folder: TripFolder): boolean => {
  return Boolean(expense.tripId) && expense.tripId === folder.id;
};

export const computeFolderMetrics = (folder: TripFolder, expenses: ExpenseItem[]) => {
  const folderItems = expenses
    .filter(e => isExpenseInFolder(e, folder))
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.createdAt - a.createdAt);

  const totalAmount = folderItems.reduce((sum, e) => sum + e.amount, 0);
  const targetAmount = folder.budget || 0;
  const remainingAmount = Math.max(0, targetAmount - totalAmount);
  const overAmount = Math.max(0, totalAmount - targetAmount);
  const progress = targetAmount > 0 ? Math.min(100, Math.round((totalAmount / targetAmount) * 100)) : 0;

  const isSaving = getFolderType(folder) === 'SAVING';
  let status: 'Active' | 'Over' | 'Done' = 'Active';
  if (!isSaving && targetAmount > 0 && totalAmount > targetAmount) {
    status = 'Over';
  } else if (isSaving && targetAmount > 0 && totalAmount >= targetAmount) {
    status = 'Done';
  }

  const memberTotals: Record<string, number> = {};
  (folder.members || []).forEach(m => {
    memberTotals[m] = 0;
  });
  folderItems.forEach(item => {
    if (item.paidBy) {
      memberTotals[item.paidBy] = (memberTotals[item.paidBy] || 0) + item.amount;
    }
  });

  const plannedDays = daysBetween(folder.startDate, folder.endDate);
  const memberCount = (folder.members || []).length;
  const peopleCount = Math.max(1, memberCount);
  const dailyBudget = targetAmount / plannedDays;
  const dailySpent = totalAmount / plannedDays;
  const perPersonBudget = targetAmount / peopleCount;
  const perPersonSpent = totalAmount / peopleCount;

  const memberBalances: Record<string, { paid: number; share: number; net: number }> = {};
  Object.keys(memberTotals).forEach(name => {
    const paid = memberTotals[name] || 0;
    const share = perPersonSpent;
    memberBalances[name] = { paid, share, net: paid - share };
  });

  return {
    folderItems,
    itemCount: folderItems.length,
    totalAmount,
    targetAmount,
    remainingAmount,
    overAmount,
    progress,
    status,
    memberTotals,
    plannedDays,
    memberCount,
    peopleCount,
    dailyBudget,
    dailySpent,
    perPersonBudget,
    perPersonSpent,
    memberBalances,
  };
};

export const formatShortDateCambodia = (dateStr: string): string => {
  if (!dateStr || !dateStr.includes('-')) return dateStr || '';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return dateStr;
  const [, m, d] = parts;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${d} ${months[m - 1] || ''}`.trim();
};

export const computeEndDate = (startStr: string, days: number): string => {
  const [y, m, d] = startStr.split('-').map(Number);
  const safeDays = Math.max(1, Math.min(days, 365));
  const dateObj = new Date(Date.UTC(y, m - 1, d + (safeDays - 1), 12, 0, 0));
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Phnom_Penh' }).format(dateObj);
};

export const daysBetween = (startStr: string, endStr: string): number => {
  if (!startStr || !endStr) return 1;
  const [sy, sm, sd] = startStr.split('-').map(Number);
  const [ey, em, ed] = endStr.split('-').map(Number);
  const startMs = Date.UTC(sy, sm - 1, sd);
  const endMs = Date.UTC(ey, em - 1, ed);
  return Math.max(1, Math.round((endMs - startMs) / 86400000) + 1);
};
