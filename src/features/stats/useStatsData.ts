import { useMemo } from 'react';
import { CurrencyCode, ExpenseItem } from '../../types';
import { formatCurrency, getTodayDateString, SHORT_MONTH_NAMES } from '../../services/storageService';

export type StatsTab = 'EXPENSE' | 'SAVING' | 'ALL';
export type StatsScope = 'MONTH' | 'ALL';

export const FULL_MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const CATEGORY_PASTEL_PALETTE = [
  '#4A99E9', // Today Sky Blue
  '#F3A85B', // Flagged Peach Gold
  '#EC668C', // Urgent Rose Pink
  '#6C7B8A', // Completed Steel Grey
  '#ED6C6C', // Scheduled Salmon Coral
  '#48484A', // All Charcoal
];

export interface MonthBucket {
  name: string;
  fullName: string;
  monthOnly: string;
  prefix: string;
  yr: number;
  mo: number;
  daysInMonth: number;
  expSum: number;
  savSum: number;
  idx: number;
}

export interface CategoryStatGroup {
  id: string;
  name: string;
  icon: string;
  sum: number;
  count: number;
  pct: number;
  color: string;
  items: ExpenseItem[];
}

/**
 * Leak-proof balance masking formatter used across all Stats tiles, charts, and breakdowns.
 */
export function formatStatAmount(
  amountUSD: number,
  currency: CurrencyCode,
  hideBalances: boolean
): string {
  if (hideBalances) return '••••';
  return formatCurrency(amountUSD, currency);
}

interface UseStatsDataParams {
  expenses: ExpenseItem[];
  activeTab: StatsTab;
  scope: StatsScope;
  windowOffset: number;
  selectedMonthIdx: number;
  filterQuery: string;
}

export function useStatsData({
  expenses,
  activeTab,
  scope,
  windowOffset,
  selectedMonthIdx,
  filterQuery,
}: UseStatsDataParams) {
  const todayStr = getTodayDateString();
  const currentMonthStr = todayStr.slice(0, 7);
  const [tY, tM, tD] = todayStr.split('-').map(Number);

  const allExpenseItems = useMemo(
    () => expenses.filter(e => e.type === 'EXPENSE' || (!e.type && !e.categoryId.startsWith('cat-saving') && e.categoryId !== 'cat-income')),
    [expenses]
  );

  const allSavingItems = useMemo(
    () => expenses.filter(e => e.type === 'SAVING' || e.categoryId.startsWith('cat-saving')),
    [expenses]
  );

  // 6-month rolling window bucketed strictly by ICT YYYY-MM prefix
  const barChartData: MonthBucket[] = useMemo(() => {
    const targetEnd = new Date(tY, tM - 1 + windowOffset * 6, 1);

    return Array.from({ length: 6 }).map((_, i) => {
      const d = new Date(targetEnd.getFullYear(), targetEnd.getMonth() - (5 - i), 1);
      const yr = d.getFullYear();
      const mo = d.getMonth();
      const moStr = (mo + 1).toString().padStart(2, '0');
      const prefix = `${yr}-${moStr}`;
      const daysInMonth = new Date(yr, mo + 1, 0).getDate();

      const expSum = allExpenseItems
        .filter(e => e.date.slice(0, 7) === prefix)
        .reduce((sum, e) => sum + e.amount, 0);
      const savSum = allSavingItems
        .filter(e => e.date.slice(0, 7) === prefix)
        .reduce((sum, e) => sum + e.amount, 0);

      return {
        name: SHORT_MONTH_NAMES[mo],
        fullName: `${FULL_MONTH_NAMES[mo]} ${yr}`,
        monthOnly: FULL_MONTH_NAMES[mo],
        prefix,
        yr,
        mo,
        daysInMonth,
        expSum,
        savSum,
        idx: i,
      };
    });
  }, [allExpenseItems, allSavingItems, windowOffset, tY, tM]);

  const activeMonthData = barChartData[selectedMonthIdx] || barChartData[5];
  const prevMonthData = selectedMonthIdx > 0 ? barChartData[selectedMonthIdx - 1] : null;

  const scopedExpenseItems = useMemo(
    () => (scope === 'MONTH' ? allExpenseItems.filter(e => e.date.slice(0, 7) === activeMonthData.prefix) : allExpenseItems),
    [allExpenseItems, scope, activeMonthData.prefix]
  );

  const scopedSavingItems = useMemo(
    () => (scope === 'MONTH' ? allSavingItems.filter(e => e.date.slice(0, 7) === activeMonthData.prefix) : allSavingItems),
    [allSavingItems, scope, activeMonthData.prefix]
  );

  const totalExpenseUSD = useMemo(
    () => scopedExpenseItems.reduce((sum, e) => sum + e.amount, 0),
    [scopedExpenseItems]
  );

  const totalSavingUSD = useMemo(
    () => scopedSavingItems.reduce((sum, e) => sum + e.amount, 0),
    [scopedSavingItems]
  );

  const netBalanceUSD = totalSavingUSD - totalExpenseUSD;

  // Hero Total & Delta %
  const heroTotalUSD =
    activeTab === 'EXPENSE' ? totalExpenseUSD : activeTab === 'SAVING' ? totalSavingUSD : netBalanceUSD;

  const monthDeltaPct = useMemo(() => {
    if (scope !== 'MONTH' || !prevMonthData) return null;
    const currVal = activeTab === 'SAVING' ? activeMonthData.savSum : activeMonthData.expSum;
    const prevVal = activeTab === 'SAVING' ? prevMonthData.savSum : prevMonthData.expSum;
    if (prevVal <= 0) return currVal > 0 ? 100 : 0;
    return Math.round(((currVal - prevVal) / prevVal) * 100);
  }, [scope, prevMonthData, activeMonthData, activeTab]);

  // Daily Average (strictly using ICT YYYY-MM day count)
  const dailyAverageUSD = useMemo(() => {
    const targetSum = activeTab === 'SAVING' ? totalSavingUSD : totalExpenseUSD;
    if (targetSum === 0) return 0;

    if (scope === 'MONTH') {
      const isCurrentMonth = activeMonthData.prefix === currentMonthStr;
      const days = isCurrentMonth ? Math.max(1, tD) : activeMonthData.daysInMonth;
      return targetSum / days;
    }

    const sourceItems = activeTab === 'SAVING' ? allSavingItems : allExpenseItems;
    if (sourceItems.length === 0) return 0;
    const timestamps = sourceItems
      .map(e => {
        const [y, m, d] = e.date.slice(0, 10).split('-').map(Number);
        return y && m && d ? Date.UTC(y, m - 1, d) : NaN;
      })
      .filter(t => !isNaN(t));
    if (timestamps.length === 0) return targetSum / 30;
    const minTime = Math.min(...timestamps);
    const maxTime = Math.max(...timestamps, Date.UTC(tY, tM - 1, tD));
    const daysPassed = Math.max(30, Math.ceil((maxTime - minTime) / 86400000));
    return targetSum / daysPassed;
  }, [activeTab, totalExpenseUSD, totalSavingUSD, scope, activeMonthData, currentMonthStr, tY, tM, tD, allExpenseItems, allSavingItems]);

  // Peak single entry in scope
  const peakAmountUSD = useMemo(() => {
    const items =
      activeTab === 'EXPENSE'
        ? scopedExpenseItems
        : activeTab === 'SAVING'
          ? scopedSavingItems
          : [...scopedExpenseItems, ...scopedSavingItems];
    if (items.length === 0) return 0;
    return items.reduce((max, e) => (e.amount > max ? e.amount : max), 0);
  }, [activeTab, scopedExpenseItems, scopedSavingItems]);

  const entryCount =
    activeTab === 'EXPENSE'
      ? scopedExpenseItems.length
      : activeTab === 'SAVING'
        ? scopedSavingItems.length
        : scopedExpenseItems.length + scopedSavingItems.length;

  // 6-month average for Trend reference line
  const sixMonthAvgUSD = useMemo(() => {
    const sum = barChartData.reduce(
      (acc, b) => acc + (activeTab === 'SAVING' ? b.savSum : activeTab === 'ALL' ? Math.max(b.expSum, b.savSum) : b.expSum),
      0
    );
    return sum / 6;
  }, [barChartData, activeTab]);

  // Ranked Category Breakdowns with fixed iOS 18 muted pastel tokens
  const buildBreakdown = (items: ExpenseItem[], total: number, fallbackLabel: string, fallbackIcon: string): CategoryStatGroup[] => {
    const map = new Map<string, { id: string; name: string; icon: string; sum: number; count: number; items: ExpenseItem[] }>();
    items.forEach(item => {
      const key = item.categoryName || item.title || fallbackLabel;
      const icon = item.categoryIcon || fallbackIcon;
      const existing = map.get(key);
      if (existing) {
        existing.sum += item.amount;
        existing.count += 1;
        existing.items.push(item);
      } else {
        map.set(key, {
          id: item.categoryId || key,
          name: key,
          icon,
          sum: item.amount,
          count: 1,
          items: [item],
        });
      }
    });

    return Array.from(map.values())
      .sort((a, b) => b.sum - a.sum)
      .map((group, idx) => ({
        ...group,
        pct: total > 0 ? Math.round((group.sum / total) * 100) : 0,
        color: CATEGORY_PASTEL_PALETTE[idx % CATEGORY_PASTEL_PALETTE.length],
      }));
  };

  const expenseBreakdown = useMemo(
    () => buildBreakdown(scopedExpenseItems, totalExpenseUSD, 'General', 'receipt-outline'),
    [scopedExpenseItems, totalExpenseUSD]
  );

  const savingBreakdown = useMemo(
    () => buildBreakdown(scopedSavingItems, totalSavingUSD, 'Vault', 'piggy-bank'),
    [scopedSavingItems, totalSavingUSD]
  );

  const filteredExpenseBreakdown = useMemo(() => {
    if (!filterQuery.trim()) return expenseBreakdown;
    const q = filterQuery.toLowerCase();
    return expenseBreakdown.filter(cat => cat.name.toLowerCase().includes(q));
  }, [expenseBreakdown, filterQuery]);

  const filteredSavingBreakdown = useMemo(() => {
    if (!filterQuery.trim()) return savingBreakdown;
    const q = filterQuery.toLowerCase();
    return savingBreakdown.filter(cat => cat.name.toLowerCase().includes(q));
  }, [savingBreakdown, filterQuery]);

  return {
    barChartData,
    activeMonthData,
    heroTotalUSD,
    monthDeltaPct,
    dailyAverageUSD,
    peakAmountUSD,
    entryCount,
    sixMonthAvgUSD,
    filteredExpenseBreakdown,
    filteredSavingBreakdown,
  };
}
