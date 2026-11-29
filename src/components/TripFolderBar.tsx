import React, { useState, useEffect } from 'react';
import { useExpenses } from '../context/ExpenseContext';
import { formatCurrency, getTodayDateString } from '../services/storageService';
import { CategoryIconRenderer } from './CategoryIconRenderer';
import { useTheme, hexToRgba } from '../context/ThemeContext';
import { TripFolder } from '../types';
import {
  Folder,
  Plus,
  X,
  Trash2,
  Edit3,
  Users,
  UserPlus,
  Share2,
  Check,
  Copy,
  RefreshCw,
  LogIn,
  Filter,
  ArrowUpDown,
  AlertTriangle,
  Download,
  CopyPlus,
  CheckCircle2,
  ChevronDown,
  Info,
} from 'lucide-react';

type PlanFilterType = 'ALL' | 'ACTIVE' | 'SHARED' | 'DONE';
type PlanSortType = 'NEWEST' | 'BUDGET' | 'SPENT';

interface TripFolderBarProps {
  type?: 'EXPENSE' | 'SAVING';
  selectedMonth?: string;
}

interface SharedExpenseItem {
  id: string;
  title: string;
  amount: number;
  currency: 'USD' | 'KHR';
  paidBy: string;
  date: string;
  createdAt: number;
}

interface SharedFolderPayload {
  code: string;
  id: string;
  name: string;
  category: string;
  budget: number;
  currency: 'USD' | 'KHR';
  startDate: string;
  endDate: string;
  members: string[];
  expenses: SharedExpenseItem[];
  updatedAt: number;
}

const formatFolderDate = (dateStr: string): string => {
  if (!dateStr || !dateStr.includes('-')) return dateStr || '';
  const [, m, d] = dateStr.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${d} ${months[m - 1]}`;
};

export const TripFolderBar: React.FC<TripFolderBarProps> = ({ type = 'EXPENSE', selectedMonth }) => {
  const isSaving = type === 'SAVING';
  const { pageColors, isDark } = useTheme();
  const {
    trips,
    selectedTripId,
    setSelectedTripId,
    setSelectedTripForEdit,
    setIsCreateExpenseFolderOpen,
    setIsCreateSavingFolderOpen,
    setIsAddExpenseOpen,
    setIsAddSavingOpen,
    addTrip,
    updateTrip,
    deleteTrip,
    addExpense,
    expenses,
    currency,
  } = useExpenses();

  const [isAddingMember, setIsAddingMember] = useState<boolean>(false);
  const [newMemberName, setNewMemberName] = useState<string>('');
  const [inviteCopied, setInviteCopied] = useState<boolean>(false);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  // Shared Folder Invite & Join States
  const [isInviteSheetOpen, setIsInviteSheetOpen] = useState<boolean>(false);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState<boolean>(false);
  const [joinCodeInput, setJoinCodeInput] = useState<string>('');
  const [joinNameInput, setJoinNameInput] = useState<string>('');
  const [joinError, setJoinError] = useState<string>('');
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Plan Filter & Sort States
  const [planFilter, setPlanFilter] = useState<PlanFilterType>('ALL');
  const [planSort] = useState<PlanSortType>('NEWEST');

  // Active Shared Folder Interactive Workspace
  const [sharedFolder, setSharedFolder] = useState<SharedFolderPayload | null>(null);
  const [currentMemberName, setCurrentMemberName] = useState<string>('Guest');
  const [sharedExpTitle, setSharedExpTitle] = useState<string>('');
  const [sharedExpAmount, setSharedExpAmount] = useState<string>('');

  // Auto-detect ?join=CODE in URL on load
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const joinCode = params.get('join');
      if (joinCode) {
        setJoinCodeInput(joinCode.toUpperCase());
        setIsJoinModalOpen(true);
      }
    } catch (e) {}
  }, []);

  const todayStr = getTodayDateString();
  const currentMonthKey = selectedMonth || todayStr.slice(0, 7);

  const accentColor = isSaving
    ? pageColors?.SAVING || '#30D158'
    : pageColors?.EXPENSES || '#4A99E9';

  const visibleTrips = trips.filter(t => {
    if (isSaving) {
      return t.type === 'SAVING' || ['vault', 'emergency', 'goal', 'gold', 'stocks', 'income', 'house', 'gadget', 'phone', 'car'].includes(t.category.toLowerCase());
    }
    return t.type !== 'SAVING' && !['vault', 'emergency', 'goal', 'house', 'gadget', 'phone'].includes(t.category.toLowerCase());
  });

  const filteredTrips = visibleTrips.filter(t => {
    const isEnded = t.status === 'Closed' || (t.endDate && t.endDate < todayStr);
    const isShared = (t.members && t.members.length > 0) || Boolean(t.inviteCode);
    if (planFilter === 'ACTIVE') return !isEnded;
    if (planFilter === 'SHARED') return isShared;
    if (planFilter === 'DONE') return isEnded;
    return true;
  });

  const activeTrip = visibleTrips.find(t => t.id === selectedTripId);

  const isExpenseInTrip = (e: any, trip: TripFolder) => {
    if (e.tripId !== undefined && e.tripId !== null && e.tripId !== '') {
      return e.tripId === trip.id;
    }
    const tripCat = trip.category.toLowerCase();
    const tripName = trip.name.toLowerCase();
    if (e.categoryName && (e.categoryName.toLowerCase() === tripName || e.categoryName.toLowerCase() === tripCat)) return true;
    if (e.categoryId && (e.categoryId.toLowerCase().includes(tripCat) || e.categoryId.toLowerCase().includes(tripName))) return true;
    if (e.title && (e.title.toLowerCase().includes(tripName) || e.title.toLowerCase().includes(tripCat))) return true;
    return false;
  };

  const monthItems = expenses.filter(e => {
    if (isSaving) {
      if (e.type !== 'SAVING' && !e.categoryId.startsWith('cat-saving')) return false;
    } else {
      if (e.type === 'SAVING' || e.categoryId.startsWith('cat-saving')) return false;
    }
    return e.date ? e.date.startsWith(currentMonthKey) : false;
  });

  const getFolderMetrics = (trip: TripFolder) => {
    const folderItems = monthItems.filter(e => isExpenseInTrip(e, trip));
    const spentUSD = folderItems.reduce((sum, e) => sum + e.amount, 0);
    const budgetUSD = trip.budget || 0;
    const remainingUSD = Math.max(0, budgetUSD - spentUSD);
    const progress = budgetUSD > 0 ? Math.min(100, Math.round((spentUSD / budgetUSD) * 100)) : 0;

    return {
      folderItems,
      itemCount: folderItems.length,
      spentUSD,
      budgetUSD,
      remainingUSD,
      progress,
    };
  };

  const sortedTrips = [...filteredTrips].sort((a, b) => {
    if (planSort === 'BUDGET') return (b.budget || 0) - (a.budget || 0);
    if (planSort === 'SPENT') {
      const aSpent = getFolderMetrics(a).spentUSD;
      const bSpent = getFolderMetrics(b).spentUSD;
      return bSpent - aSpent;
    }
    return (b.createdAt || 0) - (a.createdAt || 0);
  });

  const activeMetrics = activeTrip ? getFolderMetrics(activeTrip) : null;

  // Auto-Sync active shared plan when selected
  useEffect(() => {
    if (!activeTrip?.inviteCode) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/folders/${encodeURIComponent(activeTrip.inviteCode!)}`);
        if (!res.ok || cancelled) return;
        const data: SharedFolderPayload = await res.json();
        if (!cancelled) {
          syncSharedExpensesToLocal(data, activeTrip.id);
        }
      } catch (e) {}
    })();
    return () => {
      cancelled = true;
    };
  }, [activeTrip?.id, activeTrip?.inviteCode]);

  const handleDuplicatePlan = (trip: TripFolder) => {
    const today = getTodayDateString();
    addTrip({
      name: `${trip.name} 2`.slice(0, 50),
      category: trip.category,
      budget: trip.budget,
      currency: trip.currency,
      startDate: today,
      endDate: trip.endDate >= today ? trip.endDate : today,
      status: 'Active',
      type: trip.type || (isSaving ? 'SAVING' : 'EXPENSE'),
      members: trip.members ? [...trip.members] : undefined,
    });
  };

  const handleExportPlanCSV = (trip: TripFolder, items: any[]) => {
    const header = 'Title,Date,Category,AmountUSD,Currency,PaidBy\n';
    const rows = items.map(it => {
      const safeTitle = `"${String(it.title || '').replace(/"/g, '""')}"`;
      const safePaid = `"${String(it.paidBy || 'Owner').replace(/"/g, '""')}"`;
      return `${safeTitle},${it.date || ''},${it.categoryName || trip.category},${Number(it.amount || 0).toFixed(2)},${it.currency || 'USD'},${safePaid}`;
    }).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${trip.name.replace(/[^a-z0-9]/gi, '_')}_Plan.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleTogglePlanStatus = (trip: TripFolder) => {
    const nextStatus = trip.status === 'Closed' ? 'Active' : 'Closed';
    updateTrip(trip.id, { status: nextStatus });
  };

  const handleToggleSettleMember = (trip: TripFolder, member: string) => {
    const currentSettled = trip.settledMembers || [];
    const nextSettled = currentSettled.includes(member)
      ? currentSettled.filter(m => m !== member)
      : [...currentSettled, member];
    updateTrip(trip.id, { settledMembers: nextSettled });
  };
  const activeTripIndex = activeTrip ? visibleTrips.findIndex(t => t.id === activeTrip.id) : 0;
  const folderColors = ['#4A99E9', '#ED6C6C', '#F3A85B', '#EC668C', '#30D158', '#6C7B8A', '#8B5CF6'];
  const activeColor = folderColors[Math.max(0, activeTripIndex) % folderColors.length];

  const cardBg = isDark ? 'var(--bg-card)' : '#FFFFFF';
  const defaultBorder = isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.08)';
  const trackBg = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';

  const handleCopyOrCreateCode = async (targetTrip: TripFolder) => {
    let code = targetTrip.inviteCode;
    if (!code) {
      const metrics = getFolderMetrics(targetTrip);
      setIsSyncing(true);
      try {
        const res = await fetch('/api/folders/share', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            folder: targetTrip,
            expenses: metrics.folderItems.map((it: any) => ({
              id: it.id,
              title: it.title,
              amount: it.amount,
              currency: it.currency || 'USD',
              paidBy: it.paidBy || (targetTrip.members?.[0] || 'Owner'),
              date: it.date,
              createdAt: it.createdAt || Date.now(),
            })),
          }),
        });
        if (res.ok) {
          const data: SharedFolderPayload = await res.json();
          code = data.code;
          updateTrip(targetTrip.id, { inviteCode: data.code, members: data.members });
        }
      } catch (e) {} finally {
        setIsSyncing(false);
      }
    }
    if (code) {
      try {
        await navigator.clipboard.writeText(code);
        setCopiedCodeId(targetTrip.id);
        setTimeout(() => setCopiedCodeId(null), 1800);
      } catch (e) {}
    }
  };

  // Publish / Sync Folder to Server and Open Invite Sheet
  const handleShareAndInvite = async (targetTrip: TripFolder) => {
    const metrics = getFolderMetrics(targetTrip);
    setIsSyncing(true);
    try {
      const res = await fetch('/api/folders/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          folder: targetTrip,
          expenses: metrics.folderItems.map((it: any) => ({
            id: it.id,
            title: it.title,
            amount: it.amount,
            currency: it.currency || 'USD',
            paidBy: it.paidBy || (targetTrip.members?.[0] || 'Owner'),
            date: it.date,
            createdAt: it.createdAt || Date.now(),
          })),
        }),
      });
      if (res.ok) {
        const data: SharedFolderPayload = await res.json();
        updateTrip(targetTrip.id, { inviteCode: data.code, members: data.members });
        setCurrentMemberName(targetTrip.members?.[0] || 'Owner');
        setSharedFolder(data);
        setIsInviteSheetOpen(true);
      }
    } catch (e) {
      console.error('Failed to publish shared folder:', e);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleCopyInviteLink = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setInviteCopied(true);
      setTimeout(() => setInviteCopied(false), 2000);
    } catch (e) {}
  };

  const handleJoinSharedFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError('');
    const code = joinCodeInput.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const name = joinNameInput.trim().slice(0, 30) || 'Guest';
    if (!code) {
      setJoinError('Required');
      return;
    }
    setIsSyncing(true);
    try {
      const res = await fetch(`/api/folders/${encodeURIComponent(code)}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) {
        setJoinError('Invalid');
        return;
      }
      const data: SharedFolderPayload = await res.json();
      setCurrentMemberName(name);

      // Persist joined folder into local trips so it stays in the Plan grid
      const existing = trips.find(t => t.inviteCode === data.code || t.id === data.id);
      const targetTripId = existing ? existing.id : data.id || `trip-${Date.now()}`;
      if (existing) {
        updateTrip(existing.id, {
          members: data.members,
          inviteCode: data.code,
          budget: data.budget || existing.budget,
          name: data.name || existing.name,
        });
        setSelectedTripId(existing.id);
      } else {
        const added = addTrip({
          id: targetTripId,
          name: data.name,
          category: data.category || 'Travel',
          budget: data.budget || 300,
          currency: data.currency || 'USD',
          startDate: data.startDate || getTodayDateString(),
          endDate: data.endDate || getTodayDateString(),
          status: 'Active',
          type: isSaving ? 'SAVING' : 'EXPENSE',
          members: data.members,
          inviteCode: data.code,
        });
        if (added) {
          setSelectedTripId(added.id);
        }
      }

      syncSharedExpensesToLocal(data, targetTripId);
      setSharedFolder(data);
      setIsJoinModalOpen(false);
      setJoinCodeInput('');
      setJoinNameInput('');

      // Clean ?join= param from URL
      try {
        const url = new URL(window.location.href);
        if (url.searchParams.has('join')) {
          url.searchParams.delete('join');
          window.history.replaceState({}, '', url.pathname + url.search);
        }
      } catch (err) {}
    } catch (err) {
      setJoinError('Offline');
    } finally {
      setIsSyncing(false);
    }
  };

  const syncSharedExpensesToLocal = (data: SharedFolderPayload, explicitTripId?: string) => {
    const matchedTrip = trips.find(t => t.inviteCode === data.code || t.id === data.id);
    const targetTripId = explicitTripId || matchedTrip?.id;
    if (!targetTripId) return;

    if (matchedTrip) {
      updateTrip(matchedTrip.id, { members: data.members, inviteCode: data.code });
    }
    const categoryName = matchedTrip?.category || data.category || 'Travel';
    const categoryIcon = categoryName.toLowerCase() || 'plane';

    (data.expenses || []).forEach(sh => {
      const amountUSD = sh.currency === 'KHR' ? sh.amount / 4000 : sh.amount;
      const alreadyExists = expenses.some(
        e => e.id === sh.id || (e.tripId === targetTripId && e.title === sh.title && Math.abs(e.amount - amountUSD) < 0.001 && e.date === sh.date)
      );
      if (!alreadyExists) {
        addExpense({
          title: sh.title,
          amount: amountUSD,
          currency: sh.currency || 'USD',
          amountOriginal: sh.amount,
          type: isSaving ? 'SAVING' : 'EXPENSE',
          categoryId: isSaving ? 'cat-saving-vault' : 'cat-travel',
          categoryName,
          categoryIcon,
          categoryColor: accentColor,
          date: sh.date,
          paymentMethod: 'Cash',
          paidBy: sh.paidBy,
          tripId: targetTripId,
          notes: `Shared · ${sh.paidBy}`,
        });
      }
    });
  };

  const handleRefreshSharedFolder = async (code: string) => {
    setIsSyncing(true);
    try {
      const res = await fetch(`/api/folders/${encodeURIComponent(code)}`);
      if (res.ok) {
        const data: SharedFolderPayload = await res.json();
        setSharedFolder(data);
        syncSharedExpensesToLocal(data);
      }
    } catch (e) {} finally {
      setIsSyncing(false);
    }
  };

  const handleAddSharedExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sharedFolder) return;
    const amt = parseFloat(sharedExpAmount);
    if (!sharedExpTitle.trim() || isNaN(amt) || amt <= 0) return;

    setIsSyncing(true);
    try {
      const res = await fetch(`/api/folders/${encodeURIComponent(sharedFolder.code)}/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: sharedExpTitle.trim(),
          amount: amt,
          currency: sharedFolder.currency,
          paidBy: currentMemberName,
          date: getTodayDateString(),
        }),
      });
      if (res.ok) {
        const data: SharedFolderPayload = await res.json();
        setSharedFolder(data);
        syncSharedExpensesToLocal(data);
        setSharedExpTitle('');
        setSharedExpAmount('');
      }
    } catch (e) {} finally {
      setIsSyncing(false);
    }
  };

  const handleDeleteSharedExpense = async (expId: string) => {
    if (!sharedFolder) return;
    setIsSyncing(true);
    try {
      const res = await fetch(`/api/folders/${encodeURIComponent(sharedFolder.code)}/expenses/${encodeURIComponent(expId)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        const data: SharedFolderPayload = await res.json();
        setSharedFolder(data);
      }
    } catch (e) {} finally {
      setIsSyncing(false);
    }
  };

  const handleAddLocalMember = async () => {
    if (!activeTrip) return;
    const clean = newMemberName.trim().slice(0, 30);
    if (!clean) return;
    const existing = activeTrip.members || [];
    const nextMembers = existing.includes(clean) ? existing : [...existing, clean];
    updateTrip(activeTrip.id, { members: nextMembers });

    if (activeTrip.inviteCode) {
      try {
        await fetch(`/api/folders/${encodeURIComponent(activeTrip.inviteCode)}/join`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: clean }),
        });
      } catch (e) {}
    }

    setNewMemberName('');
    setIsAddingMember(false);
  };

  return (
    <div style={{ marginBottom: '16px' }}>
      {/* 1. iOS 18 Compact Header with Filter Drop-Select, Join & Add */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', gap: '6px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '9px',
              backgroundColor: hexToRgba(accentColor, isDark ? 0.2 : 0.12),
              color: accentColor,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Folder size={15} />
          </div>
          <h3 style={{ fontSize: '16px', fontWeight: 800, letterSpacing: '-0.2px', color: 'var(--text-primary)' }}>
            {isSaving ? 'Vault' : 'Plan'}
          </h3>
          <span
            className="tabular-nums"
            style={{
              fontSize: '11px',
              fontWeight: 700,
              padding: '2px 7px',
              borderRadius: '8px',
              backgroundColor: hexToRgba(accentColor, 0.16),
              color: accentColor,
            }}
          >
            {filteredTrips.length}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {/* Compact Filter Drop Select */}
          <div
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              padding: '0 8px',
              height: '30px',
              borderRadius: '10px',
              border: defaultBorder,
              backgroundColor: 'var(--pill-bg)',
            }}
          >
            <Filter size={11} color={accentColor} style={{ marginRight: '4px', flexShrink: 0 }} />
            <select
              value={planFilter}
              onChange={(e) => setPlanFilter(e.target.value as PlanFilterType)}
              style={{
                appearance: 'none',
                WebkitAppearance: 'none',
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: 'var(--text-primary)',
                fontSize: '11px',
                fontWeight: 700,
                paddingRight: '14px',
                cursor: 'pointer',
              }}
            >
              <option value="ALL" style={{ backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF' }}>All</option>
              <option value="ACTIVE" style={{ backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF' }}>Active</option>
              <option value="SHARED" style={{ backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF' }}>Shared</option>
              <option value="DONE" style={{ backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF' }}>Done</option>
            </select>
            <ChevronDown size={11} color="var(--text-muted)" style={{ position: 'absolute', right: '6px', pointerEvents: 'none' }} />
          </div>

          <button
            type="button"
            onClick={() => {
              setJoinError('');
              setIsJoinModalOpen(true);
            }}
            style={{
              height: '30px',
              padding: '0 10px',
              borderRadius: '10px',
              border: defaultBorder,
              backgroundColor: 'var(--pill-bg)',
              color: 'var(--text-primary)',
              fontSize: '11px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              cursor: 'pointer',
            }}
          >
            <LogIn size={12} color={accentColor} />
            <span>Join</span>
          </button>

          <button
            type="button"
            onClick={() => (isSaving ? setIsCreateSavingFolderOpen(true) : setIsCreateExpenseFolderOpen(true))}
            style={{
              height: '30px',
              padding: '0 12px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: accentColor,
              color: '#FFFFFF',
              fontSize: '11px',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              cursor: 'pointer',
            }}
          >
            <Plus size={13} />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* 2. Created Plans Horizontal Row Display (Empty when none) */}
      {sortedTrips.length === 0 ? (
        <div
          style={{
            minHeight: '104px',
            padding: '20px 18px',
            borderRadius: '20px',
            border: defaultBorder,
            backgroundColor: cardBg,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            fontSize: '13px',
            fontWeight: 700,
            color: 'var(--text-muted)',
          }}
        >
          <Folder size={20} color="var(--text-muted)" />
          <span>Empty</span>
        </div>
      ) : (
        <div
          style={{
            display: 'flex',
            alignItems: 'stretch',
            gap: '10px',
            overflowX: 'auto',
            paddingBottom: '4px',
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {sortedTrips.map((t, idx) => {
            const isSelected = selectedTripId === t.id;
            const itemColor = folderColors[idx % folderColors.length];
            const m = getFolderMetrics(t);
            const memberCount = t.members?.length || 0;
            const barCol = m.progress >= 100 ? '#ED6C6C' : m.progress >= 80 ? '#F3A85B' : itemColor;

            return (
              <div
                key={t.id}
                onClick={() => setSelectedTripId(isSelected ? null : t.id)}
                style={{
                  minWidth: '250px',
                  minHeight: '104px',
                  padding: '16px',
                  borderRadius: '20px',
                  border: isSelected ? `1.5px solid ${itemColor}` : defaultBorder,
                  backgroundColor: isSelected ? hexToRgba(itemColor, isDark ? 0.16 : 0.09) : cardBg,
                  cursor: 'pointer',
                  flexShrink: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                  transition: 'all 0.16s ease',
                }}
              >
                {/* Top Row: Icon + Name/Dates + Edit Icon */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <div
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '12px',
                        backgroundColor: hexToRgba(itemColor, isDark ? 0.22 : 0.14),
                        color: itemColor,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <CategoryIconRenderer icon={t.category.toLowerCase()} size={19} color={itemColor} />
                    </div>

                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span
                          style={{
                            fontSize: '15px',
                            fontWeight: 800,
                            color: 'var(--text-primary)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {t.name}
                        </span>
                        {(memberCount > 0 || t.inviteCode) && (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '2px',
                              fontSize: '10px',
                              fontWeight: 700,
                              color: itemColor,
                              backgroundColor: hexToRgba(itemColor, 0.14),
                              padding: '2px 6px',
                              borderRadius: '6px',
                            }}
                          >
                            <Users size={10} />
                            <span>{memberCount || 1}</span>
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', marginTop: '2px' }}>
                        {formatFolderDate(t.startDate)} – {formatFolderDate(t.endDate)}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0 }}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleShareAndInvite(t);
                      }}
                      disabled={isSyncing}
                      style={{
                        width: '30px',
                        height: '30px',
                        borderRadius: '9px',
                        border: `1px solid ${hexToRgba(itemColor, 0.35)}`,
                        backgroundColor: hexToRgba(itemColor, 0.14),
                        color: itemColor,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      title="Info"
                    >
                      <Info size={14} />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedTripForEdit(t);
                      }}
                      style={{
                        width: '30px',
                        height: '30px',
                        borderRadius: '9px',
                        border: defaultBorder,
                        backgroundColor: 'var(--pill-bg)',
                        color: 'var(--text-secondary)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      title="Edit"
                    >
                      <Edit3 size={13} />
                    </button>
                  </div>
                </div>

                {/* Bottom Row: Spent / Budget + Progress */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span className="tabular-nums" style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)' }}>
                      {formatCurrency(m.spentUSD, currency)}{' '}
                      <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>
                        / {formatCurrency(m.budgetUSD, currency)}
                      </span>
                    </span>
                    <span
                      className="tabular-nums"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px',
                        fontSize: '12px',
                        fontWeight: 800,
                        color: barCol,
                      }}
                    >
                      {m.progress >= 80 && <AlertTriangle size={11} />}
                      <span>{m.progress}%</span>
                    </span>
                  </div>

                  <div style={{ width: '100%', height: '5px', borderRadius: '3px', backgroundColor: trackBg, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${m.progress}%`, backgroundColor: barCol, borderRadius: '3px' }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 5. JOIN SHARED FOLDER MODAL */}
      {isJoinModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            zIndex: 110,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
          onClick={() => setIsJoinModalOpen(false)}
        >
          <form
            onSubmit={handleJoinSharedFolder}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '380px',
              backgroundColor: '#161618',
              borderRadius: '24px',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <LogIn size={18} color="#4A99E9" />
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#F5F5F7', margin: 0 }}>Join</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsJoinModalOpen(false)}
                style={{ background: 'none', border: 'none', color: '#8E8E93', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <input
              type="text"
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
              placeholder="Code"
              maxLength={10}
              required
              style={{
                width: '100%',
                height: '44px',
                padding: '0 14px',
                borderRadius: '12px',
                backgroundColor: '#1E1E21',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                color: '#FFFFFF',
                fontSize: '16px',
                fontWeight: 800,
                letterSpacing: '0.1em',
                textAlign: 'center',
                outline: 'none',
              }}
            />

            <input
              type="text"
              value={joinNameInput}
              onChange={(e) => setJoinNameInput(e.target.value)}
              placeholder="Name"
              maxLength={30}
              required
              style={{
                width: '100%',
                height: '44px',
                padding: '0 14px',
                borderRadius: '12px',
                backgroundColor: '#1E1E21',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                color: '#FFFFFF',
                fontSize: '14px',
                fontWeight: 600,
                outline: 'none',
              }}
            />

            {joinError && (
              <div style={{ fontSize: '12px', color: '#ED6C6C', fontWeight: 700, textAlign: 'center' }}>
                {joinError}
              </div>
            )}

            <button
              type="submit"
              disabled={isSyncing}
              style={{
                height: '46px',
                borderRadius: '12px',
                border: 'none',
                backgroundColor: '#4A99E9',
                color: '#FFFFFF',
                fontSize: '15px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Join
            </button>
          </form>
        </div>
      )}

      {/* 6. INVITE / SHARED WORKSPACE MODAL (Live Multi-User Interaction) */}
      {(isInviteSheetOpen || sharedFolder) && sharedFolder && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.72)',
            zIndex: 110,
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
          }}
          onClick={() => {
            setIsInviteSheetOpen(false);
            setSharedFolder(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '440px',
              maxHeight: '85vh',
              overflowY: 'auto',
              backgroundColor: '#161618',
              borderTopLeftRadius: '24px',
              borderTopRightRadius: '24px',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderBottom: 'none',
              padding: '16px 18px 28px 18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Users size={18} color="#4A99E9" />
                <span style={{ fontSize: '16px', fontWeight: 700, color: '#F5F5F7' }}>
                  {sharedFolder.name}
                </span>
                <span
                  className="tabular-nums"
                  style={{
                    fontSize: '11px',
                    fontWeight: 800,
                    padding: '2px 8px',
                    borderRadius: '6px',
                    backgroundColor: 'rgba(74, 153, 233, 0.16)',
                    color: '#4A99E9',
                  }}
                >
                  {sharedFolder.code}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button
                  type="button"
                  onClick={() => handleRefreshSharedFolder(sharedFolder.code)}
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '10px',
                    backgroundColor: '#1E1E21',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    color: '#4A99E9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                  title="Sync"
                >
                  <RefreshCw size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsInviteSheetOpen(false);
                    setSharedFolder(null);
                  }}
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '10px',
                    backgroundColor: '#1E1E21',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    color: '#8E8E93',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Invite Link & Code Box */}
            <div
              style={{
                backgroundColor: '#1E1E21',
                borderRadius: '14px',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                padding: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
              }}
            >
              <div>
                <div style={{ fontSize: '10px', fontWeight: 700, color: '#8E8E93', textTransform: 'uppercase' }}>
                  Code
                </div>
                <div className="tabular-nums" style={{ fontSize: '20px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '0.08em' }}>
                  {sharedFolder.code}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleCopyInviteLink(sharedFolder.code)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: inviteCopied ? '#30D158' : '#4A99E9',
                  color: '#FFFFFF',
                  fontSize: '12px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                }}
              >
                {inviteCopied ? <Check size={14} /> : <Copy size={14} />}
                <span>{inviteCopied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            {/* Members & Spending */}
            {(() => {
              const matchedLocalTrip = visibleTrips.find(t => t.inviteCode === sharedFolder.code || t.id === sharedFolder.id);
              const localItems = matchedLocalTrip ? getFolderMetrics(matchedLocalTrip).folderItems : [];
              const combinedMap = new Map<string, { id: string; title: string; amount: number; paidBy: string; date: string }>();

              localItems.forEach((it: any) => {
                combinedMap.set(it.id, {
                  id: it.id,
                  title: it.title,
                  amount: it.amount,
                  paidBy: it.paidBy || (matchedLocalTrip?.members?.[0] || 'Owner'),
                  date: it.date,
                });
              });

              (sharedFolder.expenses || []).forEach((sh) => {
                const amtUSD = sh.currency === 'KHR' ? sh.amount / 4000 : sh.amount;
                const duplicate = Array.from(combinedMap.values()).some(
                  ex => ex.id === sh.id || (ex.title === sh.title && Math.abs(ex.amount - amtUSD) < 0.001 && ex.date === sh.date)
                );
                if (!duplicate) {
                  combinedMap.set(sh.id, {
                    id: sh.id,
                    title: sh.title,
                    amount: amtUSD,
                    paidBy: sh.paidBy,
                    date: sh.date,
                  });
                }
              });

              const allDisplayExpenses = Array.from(combinedMap.values());
              const displayMembers = Array.from(new Set([
                ...(sharedFolder.members || []),
                ...(matchedLocalTrip?.members || []),
                ...allDisplayExpenses.map(e => e.paidBy).filter(Boolean),
              ]));

              return (
                <>
                  {/* Members & Member Spending */}
                  <div>
                    <div style={{ fontSize: '10px', fontWeight: 700, color: '#8E8E93', textTransform: 'uppercase', marginBottom: '6px' }}>
                      Members ({displayMembers.length})
                    </div>
                    {displayMembers.length === 0 ? (
                      <div style={{ fontSize: '12px', color: '#8E8E93', padding: '6px 0' }}>
                        Empty
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {displayMembers.map((m) => {
                          const mSum = allDisplayExpenses
                            .filter(e => e.paidBy === m)
                            .reduce((s, e) => s + e.amount, 0);
                          return (
                            <span
                              key={m}
                              style={{
                                padding: '6px 10px',
                                borderRadius: '10px',
                                backgroundColor: '#1E1E21',
                                border: '1px solid rgba(255, 255, 255, 0.08)',
                                color: '#F5F5F7',
                                fontSize: '12px',
                                fontWeight: 600,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                              }}
                            >
                              <span>{m}</span>
                              <span className="tabular-nums" style={{ color: '#4A99E9', fontWeight: 700 }}>
                                {formatCurrency(mSum, currency)}
                              </span>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Expenses Display Only */}
                  <div>
                    <div style={{ fontSize: '10px', fontWeight: 700, color: '#8E8E93', textTransform: 'uppercase', marginBottom: '6px' }}>
                      Expenses ({allDisplayExpenses.length})
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {allDisplayExpenses.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '16px', color: '#8E8E93', fontSize: '12px' }}>
                          Empty
                        </div>
                      ) : (
                        allDisplayExpenses.map((item) => (
                          <div
                            key={item.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '10px 12px',
                              borderRadius: '12px',
                              backgroundColor: '#1E1E21',
                              border: '1px solid rgba(255, 255, 255, 0.08)',
                            }}
                          >
                            <div>
                              <div style={{ fontSize: '13px', fontWeight: 600, color: '#F5F5F7' }}>
                                {item.title}
                              </div>
                              <div style={{ fontSize: '11px', color: '#8E8E93' }}>
                                {item.paidBy} • {formatFolderDate(item.date)}
                              </div>
                            </div>
                            <span className="tabular-nums" style={{ fontSize: '13px', fontWeight: 700, color: '#4A99E9' }}>
                              {formatCurrency(item.amount, currency)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
