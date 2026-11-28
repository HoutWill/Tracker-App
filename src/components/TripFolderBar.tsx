import React, { useState, useEffect } from 'react';
import { useExpenses } from '../context/ExpenseContext';
import { formatCurrency, getTodayDateString } from '../services/storageService';
import { CategoryIconRenderer } from './CategoryIconRenderer';
import { useTheme, hexToRgba } from '../context/ThemeContext';
import { TripFolder } from '../types';
import {
  Folder,
  Wallet,
  Plus,
  X,
  Trash2,
  Edit3,
  Sparkles,
  Users,
  UserPlus,
  Share2,
  Check,
  Copy,
  RefreshCw,
  LogIn,
} from 'lucide-react';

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
    updateTrip,
    deleteTrip,
    addExpense,
    expenses,
    currency,
  } = useExpenses();

  const [isAddingMember, setIsAddingMember] = useState<boolean>(false);
  const [newMemberName, setNewMemberName] = useState<string>('');
  const [inviteCopied, setInviteCopied] = useState<boolean>(false);

  // Shared Folder Invite & Join States
  const [isInviteSheetOpen, setIsInviteSheetOpen] = useState<boolean>(false);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState<boolean>(false);
  const [joinCodeInput, setJoinCodeInput] = useState<string>('');
  const [joinNameInput, setJoinNameInput] = useState<string>('');
  const [joinError, setJoinError] = useState<string>('');
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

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

  const currentMonthKey = selectedMonth || getTodayDateString().slice(0, 7);

  const accentColor = isSaving
    ? pageColors?.SAVING || '#30D158'
    : pageColors?.EXPENSES || '#4A99E9';

  const visibleTrips = trips.filter(t => {
    if (isSaving) {
      return t.type === 'SAVING' || ['vault', 'emergency', 'goal', 'gold', 'stocks', 'income', 'house', 'gadget', 'phone', 'car'].includes(t.category.toLowerCase());
    }
    return t.type !== 'SAVING' && !['vault', 'emergency', 'goal', 'house', 'gadget', 'phone'].includes(t.category.toLowerCase());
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

  const isExpenseInAnyVisibleTrip = (e: any) => visibleTrips.some(t => isExpenseInTrip(e, t));

  const monthItems = expenses.filter(e => {
    if (isSaving) {
      if (e.type !== 'SAVING' && !e.categoryId.startsWith('cat-saving')) return false;
    } else {
      if (e.type === 'SAVING' || e.categoryId.startsWith('cat-saving')) return false;
    }
    return e.date ? e.date.startsWith(currentMonthKey) : false;
  });

  const generalMonthItems = monthItems.filter(e => !isExpenseInAnyVisibleTrip(e));
  const generalMonthUSD = generalMonthItems.reduce((sum, e) => sum + e.amount, 0);
  const generalMonthCount = generalMonthItems.length;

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

  const activeMetrics = activeTrip ? getFolderMetrics(activeTrip) : null;
  const activeTripIndex = activeTrip ? visibleTrips.findIndex(t => t.id === activeTrip.id) : 0;
  const folderColors = ['#4A99E9', '#ED6C6C', '#F3A85B', '#EC668C', '#30D158', '#6C7B8A', '#8B5CF6'];
  const activeColor = folderColors[Math.max(0, activeTripIndex) % folderColors.length];

  const cardBg = isDark ? 'var(--bg-card)' : '#FFFFFF';
  const defaultBorder = isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.08)';
  const trackBg = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';

  // Publish / Sync Folder to Server and Open Invite Sheet
  const handleShareAndInvite = async () => {
    if (!activeTrip || !activeMetrics) return;
    setIsSyncing(true);
    try {
      const res = await fetch('/api/folders/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          folder: activeTrip,
          expenses: activeMetrics.folderItems.map((it: any) => ({
            id: it.id,
            title: it.title,
            amount: it.amount,
            currency: it.currency || 'USD',
            paidBy: it.paidBy || (activeTrip.members?.[0] || 'Owner'),
            date: it.date,
            createdAt: it.createdAt || Date.now(),
          })),
        }),
      });
      if (res.ok) {
        const data: SharedFolderPayload = await res.json();
        updateTrip(activeTrip.id, { inviteCode: data.code, members: data.members });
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
    const link = `${window.location.origin}/?join=${code}`;
    try {
      await navigator.clipboard.writeText(link);
      setInviteCopied(true);
      setTimeout(() => setInviteCopied(false), 2000);
    } catch (e) {}
  };

  const handleJoinSharedFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError('');
    const code = joinCodeInput.trim().toUpperCase();
    const name = joinNameInput.trim() || 'Guest';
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
      setSharedFolder(data);
      setIsJoinModalOpen(false);
    } catch (err) {
      setJoinError('Offline');
    } finally {
      setIsSyncing(false);
    }
  };

  const syncSharedExpensesToLocal = (data: SharedFolderPayload) => {
    const matchedTrip = trips.find(t => t.inviteCode === data.code || t.id === data.id);
    if (!matchedTrip) return;

    updateTrip(matchedTrip.id, { members: data.members, inviteCode: data.code });
    (data.expenses || []).forEach(sh => {
      const alreadyExists = expenses.some(
        e => e.id === sh.id || (e.tripId === matchedTrip.id && e.title === sh.title && Math.abs(e.amount - sh.amount) < 0.001 && e.date === sh.date)
      );
      if (!alreadyExists) {
        addExpense({
          title: sh.title,
          amount: sh.amount,
          currency: sh.currency || 'USD',
          type: 'EXPENSE',
          categoryId: 'cat-travel',
          categoryName: matchedTrip.category || 'Travel',
          categoryIcon: matchedTrip.category?.toLowerCase() || 'plane',
          categoryColor: '#4A99E9',
          date: sh.date,
          paymentMethod: 'Cash',
          paidBy: sh.paidBy,
          tripId: matchedTrip.id,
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
      {/* 1. iOS 18 Section Header with Join & Add */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Folder size={18} color={accentColor} />
          <h3 style={{ fontSize: '16px', fontWeight: 800, letterSpacing: '-0.2px', color: 'var(--text-primary)' }}>
            {isSaving ? 'Vaults' : 'Folders'}
          </h3>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: '6px',
              backgroundColor: hexToRgba(accentColor, 0.18),
              color: accentColor,
            }}
          >
            {visibleTrips.length}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            type="button"
            onClick={() => {
              setJoinError('');
              setIsJoinModalOpen(true);
            }}
            style={{
              padding: '6px 12px',
              borderRadius: '10px',
              border: defaultBorder,
              backgroundColor: 'var(--pill-bg)',
              color: 'var(--text-primary)',
              fontSize: '12px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              cursor: 'pointer',
            }}
          >
            <LogIn size={13} color={accentColor} />
            <span>Join</span>
          </button>

          <button
            type="button"
            onClick={() => (isSaving ? setIsCreateSavingFolderOpen(true) : setIsCreateExpenseFolderOpen(true))}
            style={{
              padding: '6px 14px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: accentColor,
              color: '#FFFFFF',
              fontSize: '12px',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              cursor: 'pointer',
            }}
          >
            <Plus size={14} />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* 2. iOS 18 Bento Horizontal Carousel */}
      <div
        style={{
          display: 'flex',
          gap: '10px',
          overflowX: 'auto',
          paddingBottom: '4px',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        {/* Card 1: General Envelope */}
        <div
          onClick={() => setSelectedTripId(selectedTripId === 'GENERAL' ? null : 'GENERAL')}
          style={{
            width: '136px',
            minWidth: '136px',
            padding: '12px 14px',
            borderRadius: '20px',
            border: (selectedTripId === 'GENERAL' || selectedTripId === null) ? `1.5px solid ${accentColor}` : defaultBorder,
            backgroundColor: (selectedTripId === 'GENERAL' || selectedTripId === null)
              ? hexToRgba(accentColor, isDark ? 0.14 : 0.08)
              : cardBg,
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            transition: 'all 0.16s cubic-bezier(0.4, 0, 0.2, 1)',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '10px',
                backgroundColor: hexToRgba(accentColor, isDark ? 0.2 : 0.12),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: accentColor,
              }}
            >
              <Wallet size={16} />
            </div>
          </div>

          <div style={{ marginTop: '10px' }}>
            <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.2px' }}>
              General
            </div>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px', fontWeight: 600 }}>
              {generalMonthCount} Items
            </div>
            <div
              className="tabular-nums"
              style={{
                fontSize: '13px',
                fontWeight: 800,
                color: (selectedTripId === 'GENERAL' || selectedTripId === null) ? accentColor : 'var(--text-secondary)',
                marginTop: '6px',
              }}
            >
              {formatCurrency(generalMonthUSD, currency)}
            </div>
          </div>
        </div>

        {/* Dynamic Trip / Shared Folder Bento Cards */}
        {visibleTrips.map((t, idx) => {
          const isSelected = selectedTripId === t.id;
          const cardColor = folderColors[idx % folderColors.length];
          const metrics = getFolderMetrics(t);
          const memberCount = t.members?.length || 0;

          return (
            <div
              key={t.id}
              onClick={() => setSelectedTripId(isSelected ? null : t.id)}
              style={{
                width: '154px',
                minWidth: '154px',
                padding: '12px 14px',
                borderRadius: '20px',
                border: isSelected ? `1.5px solid ${cardColor}` : defaultBorder,
                backgroundColor: isSelected
                  ? hexToRgba(cardColor, isDark ? 0.14 : 0.08)
                  : cardBg,
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                transition: 'all 0.16s cubic-bezier(0.4, 0, 0.2, 1)',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '10px',
                    backgroundColor: hexToRgba(cardColor, isDark ? 0.2 : 0.12),
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: cardColor,
                  }}
                >
                  <CategoryIconRenderer icon={t.category.toLowerCase()} size={16} color={cardColor} />
                </div>

                {(memberCount > 0 || t.inviteCode) && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '3px',
                      fontSize: '10px',
                      fontWeight: 700,
                      color: cardColor,
                      backgroundColor: hexToRgba(cardColor, 0.14),
                      padding: '2px 6px',
                      borderRadius: '6px',
                    }}
                  >
                    <Users size={10} />
                    <span>{memberCount || 1}</span>
                  </span>
                )}
              </div>

              <div style={{ marginTop: '10px' }}>
                <div
                  style={{
                    fontSize: '14px',
                    fontWeight: 800,
                    color: 'var(--text-primary)',
                    letterSpacing: '-0.2px',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {t.name}
                </div>

                <div
                  className="tabular-nums"
                  style={{
                    fontSize: '10px',
                    color: 'var(--text-secondary)',
                    marginTop: '2px',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {formatCurrency(metrics.spentUSD, currency)} / {formatCurrency(metrics.budgetUSD, currency)}
                </div>

                <div
                  style={{
                    height: '4px',
                    borderRadius: '2px',
                    backgroundColor: trackBg,
                    overflow: 'hidden',
                    marginTop: '8px',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${metrics.progress}%`,
                      backgroundColor: metrics.progress >= 100 ? '#ED6C6C' : cardColor,
                      borderRadius: '2px',
                      transition: 'width 0.25s ease',
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}

        {/* Card N+1: + New Dashed Bento Card */}
        <div
          onClick={() => (isSaving ? setIsCreateSavingFolderOpen(true) : setIsCreateExpenseFolderOpen(true))}
          style={{
            width: '96px',
            minWidth: '96px',
            padding: '12px 14px',
            borderRadius: '20px',
            border: `1.5px dashed ${isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.16)'}`,
            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.02)',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            flexShrink: 0,
          }}
          title="Create"
        >
          <div
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '10px',
              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.04)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-secondary)',
            }}
          >
            <Plus size={16} />
          </div>
          <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)' }}>
            New
          </span>
        </div>
      </div>

      {/* 3. Quick Starter Templates (shown when 0 folders exist) */}
      {visibleTrips.length === 0 && (
        <div
          style={{
            marginTop: '8px',
            padding: '10px 14px',
            borderRadius: '14px',
            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.02)',
            border: `1px dashed ${isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.12)'}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={14} color={accentColor} />
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>
              {isSaving ? 'Vaults' : 'Envelopes'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {(isSaving ? ['Emergency', 'Car', 'House'] : ['Travel', 'Party', 'Team']).map(template => (
              <button
                key={template}
                type="button"
                onClick={() => (isSaving ? setIsCreateSavingFolderOpen(true) : setIsCreateExpenseFolderOpen(true))}
                style={{
                  padding: '3px 8px',
                  borderRadius: '6px',
                  border: defaultBorder,
                  backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.04)',
                  color: 'var(--text-secondary)',
                  fontSize: '10px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {template}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 4. Active Folder Capsule & Collaboration Controls */}
      {activeTrip && activeMetrics && (
        <div
          style={{
            marginTop: '12px',
            padding: '14px 16px',
            borderRadius: '20px',
            border: `1px solid ${hexToRgba(activeColor, isDark ? 0.35 : 0.25)}`,
            backgroundColor: cardBg,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  backgroundColor: hexToRgba(activeColor, isDark ? 0.2 : 0.12),
                  color: activeColor,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <CategoryIconRenderer icon={activeTrip.category.toLowerCase()} size={18} color={activeColor} />
              </div>

              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span
                    style={{
                      fontSize: '14px',
                      fontWeight: 800,
                      color: 'var(--text-primary)',
                      letterSpacing: '-0.2px',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {activeTrip.name}
                  </span>
                  <span
                    className="tabular-nums"
                    style={{
                      fontSize: '10px',
                      fontWeight: 800,
                      padding: '2px 7px',
                      borderRadius: '6px',
                      backgroundColor: hexToRgba(activeColor, isDark ? 0.25 : 0.14),
                      color: activeColor,
                      flexShrink: 0,
                    }}
                  >
                    {formatCurrency(activeMetrics.remainingUSD, currency)} Left
                  </span>
                </div>

                <div
                  style={{
                    fontSize: '11px',
                    color: 'var(--text-muted)',
                    fontWeight: 600,
                    marginTop: '2px',
                  }}
                >
                  {formatFolderDate(activeTrip.startDate)} – {formatFolderDate(activeTrip.endDate)} • Budget {formatCurrency(activeMetrics.budgetUSD, currency)}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
              <button
                type="button"
                onClick={() => (isSaving ? setIsAddSavingOpen(true) : setIsAddExpenseOpen(true))}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '6px 12px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: activeColor,
                  color: '#FFFFFF',
                  fontSize: '11px',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                <Plus size={13} />
                <span>Add</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedTripForEdit(activeTrip)}
                style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '10px',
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

              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`Delete "${activeTrip.name}"?`)) {
                    deleteTrip(activeTrip.id);
                  }
                }}
                style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '10px',
                  border: '1px solid rgba(237, 108, 108, 0.25)',
                  backgroundColor: 'rgba(237, 108, 108, 0.12)',
                  color: '#ED6C6C',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                title="Delete"
              >
                <Trash2 size={13} />
              </button>

              <button
                type="button"
                onClick={() => setSelectedTripId(null)}
                style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '10px',
                  border: defaultBorder,
                  backgroundColor: 'var(--pill-bg)',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                title="Close"
              >
                <X size={13} />
              </button>
            </div>
          </div>

          <div
            style={{
              height: '4px',
              borderRadius: '2px',
              backgroundColor: trackBg,
              overflow: 'hidden',
              marginTop: '10px',
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${activeMetrics.progress}%`,
                backgroundColor: activeMetrics.progress >= 100 ? '#ED6C6C' : activeColor,
                borderRadius: '2px',
                transition: 'width 0.25s ease',
              }}
            />
          </div>

          {/* Members & Real Invite/Sync Row */}
          <div
            style={{
              marginTop: '12px',
              paddingTop: '10px',
              borderTop: defaultBorder,
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Users size={13} color={activeColor} />
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                  Members
                </span>
                {activeTrip.inviteCode && (
                  <span
                    className="tabular-nums"
                    style={{
                      fontSize: '10px',
                      fontWeight: 800,
                      padding: '2px 6px',
                      borderRadius: '6px',
                      backgroundColor: hexToRgba(activeColor, 0.16),
                      color: activeColor,
                    }}
                  >
                    {activeTrip.inviteCode}
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button
                  type="button"
                  onClick={handleShareAndInvite}
                  disabled={isSyncing}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '8px',
                    border: `1px solid ${hexToRgba(activeColor, 0.4)}`,
                    backgroundColor: hexToRgba(activeColor, 0.14),
                    color: activeColor,
                    fontSize: '11px',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer',
                  }}
                >
                  <Share2 size={11} />
                  <span>Invite</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsAddingMember(prev => !prev)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '8px',
                    border: defaultBorder,
                    backgroundColor: 'var(--pill-bg)',
                    color: 'var(--text-primary)',
                    fontSize: '11px',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer',
                  }}
                >
                  <UserPlus size={11} />
                  <span>Add</span>
                </button>
              </div>
            </div>

            {isAddingMember && (
              <div style={{ display: 'flex', gap: '6px' }}>
                <input
                  type="text"
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddLocalMember();
                    }
                  }}
                  placeholder="Name"
                  style={{
                    flex: 1,
                    padding: '6px 10px',
                    borderRadius: '10px',
                    border: defaultBorder,
                    backgroundColor: 'var(--pill-bg)',
                    color: 'var(--text-primary)',
                    fontSize: '12px',
                    outline: 'none',
                  }}
                />
                <button
                  type="button"
                  onClick={handleAddLocalMember}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: activeColor,
                    color: '#FFFFFF',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Save
                </button>
              </div>
            )}

            {activeTrip.members && activeTrip.members.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {activeTrip.members.map((member) => {
                  const memberSpentUSD = activeMetrics.folderItems
                    .filter((item: any) => item.paidBy === member)
                    .reduce((sum: number, item: any) => sum + item.amount, 0);

                  return (
                    <div
                      key={member}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '4px 8px',
                        borderRadius: '10px',
                        backgroundColor: 'var(--pill-bg)',
                        border: defaultBorder,
                        fontSize: '11px',
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                      }}
                    >
                      <span>{member}</span>
                      <span className="tabular-nums" style={{ color: activeColor }}>
                        {formatCurrency(memberSpentUSD, currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const next = (activeTrip.members || []).filter(m => m !== member);
                          updateTrip(activeTrip.id, { members: next });
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--text-muted)',
                          cursor: 'pointer',
                          padding: 0,
                          display: 'flex',
                          alignItems: 'center',
                        }}
                        title="Remove"
                      >
                        <X size={11} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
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

            {/* Members Chips */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {(sharedFolder.members || []).map((m) => {
                const mSum = (sharedFolder.expenses || [])
                  .filter(e => e.paidBy === m)
                  .reduce((s, e) => s + e.amount, 0);
                return (
                  <span
                    key={m}
                    style={{
                      padding: '4px 10px',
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

            {/* Interactive Shared Expense Quick Add (For Invited People & Owner) */}
            <form
              onSubmit={handleAddSharedExpense}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', width: '100%', boxSizing: 'border-box' }}
            >
              <input
                type="text"
                value={sharedExpTitle}
                onChange={(e) => setSharedExpTitle(e.target.value)}
                placeholder="Item"
                required
                style={{
                  flex: 2,
                  minWidth: 0,
                  width: '100%',
                  boxSizing: 'border-box',
                  height: '40px',
                  padding: '0 12px',
                  borderRadius: '12px',
                  backgroundColor: '#1E1E21',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  outline: 'none',
                }}
              />
              <input
                type="number"
                step="0.01"
                value={sharedExpAmount}
                onChange={(e) => setSharedExpAmount(e.target.value)}
                placeholder="0.00"
                required
                style={{
                  flex: 1,
                  minWidth: 0,
                  width: '100%',
                  boxSizing: 'border-box',
                  height: '40px',
                  padding: '0 10px',
                  borderRadius: '12px',
                  backgroundColor: '#1E1E21',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: 700,
                  outline: 'none',
                }}
              />
              <button
                type="submit"
                disabled={isSyncing}
                style={{
                  padding: '0 14px',
                  height: '40px',
                  borderRadius: '12px',
                  border: 'none',
                  backgroundColor: '#4A99E9',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                Add
              </button>
            </form>

            {/* Shared Expenses Feed */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {(sharedFolder.expenses || []).length === 0 ? (
                <div style={{ textAlign: 'center', padding: '16px', color: '#8E8E93', fontSize: '12px' }}>
                  Empty
                </div>
              ) : (
                sharedFolder.expenses.map((item) => (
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className="tabular-nums" style={{ fontSize: '13px', fontWeight: 700, color: '#4A99E9' }}>
                        {formatCurrency(item.amount, currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteSharedExpense(item.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#ED6C6C',
                          cursor: 'pointer',
                          padding: '2px',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
