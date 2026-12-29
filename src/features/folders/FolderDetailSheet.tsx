import React, { useState } from 'react';
import { useExpenses } from '../../context/ExpenseContext';
import { useTheme, hexToRgba } from '../../context/ThemeContext';
import { formatCurrency, getTodayDateString } from '../../services/storageService';
import { CategoryIconRenderer } from '../../components/CategoryIconRenderer';
import { TripFolder } from '../../types';
import {
  SharedFolderPayload,
  computeEndDate,
  computeFolderMetrics,
  formatShortDateCambodia,
  getFolderColor,
  getFolderType,
} from './folderUtils';
import {
  X,
  Edit3,
  Plus,
  Trash2,
  Users,
  UserPlus,
  Share2,
  RefreshCw,
  Copy,
  Check,
  Receipt,
} from 'lucide-react';

interface FolderDetailSheetProps {
  folder: TripFolder | null;
  folderIndex: number;
  initialTab?: 'ITEMS' | 'MEMBERS' | 'SHARE';
  currentMemberName?: string;
  onClose: () => void;
}

type SheetTab = 'ITEMS' | 'MEMBERS' | 'SHARE';

export const FolderDetailSheet: React.FC<FolderDetailSheetProps> = ({
  folder,
  folderIndex,
  initialTab = 'ITEMS',
  currentMemberName = 'Owner',
  onClose,
}) => {
  const { isDark } = useTheme();
  const {
    expenses,
    currency,
    updateTrip,
    deleteExpense,
    addExpense,
    setSelectedTripId,
    setSelectedTripForEdit,
    setIsAddExpenseOpen,
    setIsAddSavingOpen,
  } = useExpenses();

  const [tab, setTab] = useState<SheetTab>(initialTab);
  const [newMember, setNewMember] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareError, setShareError] = useState('');
  const [sharedTitle, setSharedTitle] = useState('');
  const [sharedAmount, setSharedAmount] = useState('');

  if (!folder) return null;

  const isSaving = getFolderType(folder) === 'SAVING';
  const color = getFolderColor(folder, folderIndex);
  const metrics = computeFolderMetrics(folder, expenses);
  const trackBg = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
  const statusColor = metrics.status === 'Over' ? '#ED6C6C' : color;

  const handleOpenAdd = () => {
    setSelectedTripId(folder.id);
    if (isSaving) {
      setIsAddSavingOpen(true);
    } else {
      setIsAddExpenseOpen(true);
    }
  };

  const handleAddMember = async () => {
    const clean = newMember.trim().slice(0, 30);
    if (!clean) return;
    const existing = folder.members || [];
    if (!existing.includes(clean)) {
      updateTrip(folder.id, { members: [...existing, clean] });
    }
    if (folder.inviteCode) {
      try {
        await fetch(`/api/folders/${encodeURIComponent(folder.inviteCode)}/join`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: clean }),
        });
      } catch {}
    }
    setNewMember('');
  };

  const handleSetPlannedDays = (days: number) => {
    const safeDays = Math.max(1, Math.min(days, 365));
    const safeStart = folder.startDate && /^\d{4}-\d{2}-\d{2}$/.test(folder.startDate)
      ? folder.startDate
      : getTodayDateString();
    updateTrip(folder.id, {
      startDate: safeStart,
      endDate: computeEndDate(safeStart, safeDays),
    });
  };

  const handleRemoveMember = (member: string) => {
    const next = (folder.members || []).filter(m => m !== member);
    updateTrip(folder.id, { members: next });
  };

  const reconcileSharedData = (data: SharedFolderPayload) => {
    updateTrip(folder.id, {
      inviteCode: data.code,
      members: data.members,
      budget: data.budget || folder.budget,
    });

    const remoteIds = new Set((data.expenses || []).map(x => x.id));
    const localIds = new Set(expenses.map(x => x.id));

    // Import missing remote items keeping exact server IDs (prevents duplicates)
    (data.expenses || []).forEach(sh => {
      if (!localIds.has(sh.id)) {
        addExpense({
          id: sh.id,
          createdAt: sh.createdAt || Date.now(),
          title: sh.title,
          amount: sh.amount,
          currency: sh.currency || 'USD',
          type: isSaving ? 'SAVING' : 'EXPENSE',
          categoryId: isSaving ? 'cat-saving-goal' : 'cat-travel',
          categoryName: folder.category || (isSaving ? 'Goal' : 'Travel'),
          categoryIcon: (folder.category || 'travel').toLowerCase(),
          categoryColor: color,
          date: sh.date,
          paymentMethod: 'Cash',
          paidBy: sh.paidBy,
          tripId: folder.id,
        });
      }
    });

    // Remove locally mirrored shared items deleted remotely
    metrics.folderItems.forEach(item => {
      if (item.id.startsWith('sh-') && !remoteIds.has(item.id)) {
        deleteExpense(item.id);
      }
    });
  };

  const handlePublishOrSync = async () => {
    setShareError('');
    setIsSyncing(true);
    try {
      if (folder.inviteCode) {
        const res = await fetch(`/api/folders/${encodeURIComponent(folder.inviteCode)}`);
        if (res.ok) {
          const data: SharedFolderPayload = await res.json();
          reconcileSharedData(data);
          return;
        }
      }

      const res = await fetch('/api/folders/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          folder: { ...folder, type: isSaving ? 'SAVING' : 'EXPENSE', color },
          expenses: metrics.folderItems.map(it => ({
            id: it.id,
            title: it.title,
            amount: it.amount,
            currency: it.currency || 'USD',
            paidBy: it.paidBy || folder.members?.[0] || currentMemberName,
            date: it.date,
            createdAt: it.createdAt || Date.now(),
          })),
        }),
      });
      if (!res.ok) {
        setShareError('Offline');
        return;
      }
      const data: SharedFolderPayload = await res.json();
      reconcileSharedData(data);
    } catch {
      setShareError('Offline');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleCopyLink = async () => {
    if (!folder.inviteCode) return;
    const link = `${window.location.origin}/?join=${folder.inviteCode}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const handleSharedQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!folder.inviteCode) return;
    const amt = parseFloat(sharedAmount);
    const title = sharedTitle.trim();
    if (!title || isNaN(amt) || amt <= 0) return;

    setShareError('');
    setIsSyncing(true);
    try {
      const res = await fetch(`/api/folders/${encodeURIComponent(folder.inviteCode)}/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          amount: amt,
          currency: folder.currency || currency,
          paidBy: currentMemberName,
          date: getTodayDateString(),
        }),
      });
      if (!res.ok) {
        setShareError('Offline');
        return;
      }
      const data: SharedFolderPayload = await res.json();
      reconcileSharedData(data);
      setSharedTitle('');
      setSharedAmount('');
    } catch {
      setShareError('Offline');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    deleteExpense(itemId);
    if (folder.inviteCode && itemId.startsWith('sh-')) {
      try {
        await fetch(
          `/api/folders/${encodeURIComponent(folder.inviteCode)}/expenses/${encodeURIComponent(itemId)}`,
          { method: 'DELETE' }
        );
      } catch {}
    }
  };

  const tabs: Array<{ id: SheetTab; label: string; icon: React.ReactNode }> = [
    { id: 'ITEMS', label: 'Items', icon: <Receipt size={13} /> },
    { id: 'MEMBERS', label: 'Members', icon: <Users size={13} /> },
    { id: 'SHARE', label: 'Share', icon: <Share2 size={13} /> },
  ];

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        zIndex: 115,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
      }}
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '460px',
          maxHeight: '86vh',
          overflowY: 'auto',
          backgroundColor: 'var(--bg-card)',
          borderTopLeftRadius: '24px',
          borderTopRightRadius: '24px',
          border: '1px solid var(--border-glass)',
          borderBottom: 'none',
          padding: '12px 18px 28px 18px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            width: '36px',
            height: '4px',
            borderRadius: '2px',
            backgroundColor: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.15)',
            margin: '0 auto 2px auto',
          }}
        />

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '12px',
                backgroundColor: hexToRgba(color, 0.16),
                color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <CategoryIconRenderer icon={(folder.category || 'travel').toLowerCase()} size={20} color={color} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <h3
                  style={{
                    fontSize: '17px',
                    fontWeight: 800,
                    color: 'var(--text-primary)',
                    margin: 0,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {folder.name}
                </h3>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 800,
                    padding: '2px 7px',
                    borderRadius: '6px',
                    backgroundColor: hexToRgba(statusColor, 0.16),
                    color: statusColor,
                    flexShrink: 0,
                  }}
                >
                  {metrics.status}
                </span>
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, marginTop: '2px' }}>
                {formatShortDateCambodia(folder.startDate)} – {formatShortDateCambodia(folder.endDate)}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => setSelectedTripForEdit(folder)}
              aria-label="Edit"
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '10px',
                border: '1px solid var(--border-glass)',
                backgroundColor: 'var(--pill-bg)',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Edit3 size={14} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '10px',
                border: '1px solid var(--border-glass)',
                backgroundColor: 'var(--pill-bg)',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Summary Bento Stats */}
        <div
          style={{
            backgroundColor: 'var(--pill-bg)',
            borderRadius: '16px',
            border: '1px solid var(--border-glass)',
            padding: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
            <div>
              <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                {isSaving ? 'Saved' : 'Spent'}
              </div>
              <div className="tabular-nums" style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', marginTop: '2px' }}>
                {formatCurrency(metrics.totalAmount, currency)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                {isSaving ? 'Target' : 'Budget'}
              </div>
              <div className="tabular-nums" style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-secondary)', marginTop: '2px' }}>
                {formatCurrency(metrics.targetAmount, currency)}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                {metrics.status === 'Over' ? 'Over' : 'Left'}
              </div>
              <div className="tabular-nums" style={{ fontSize: '15px', fontWeight: 800, color: statusColor, marginTop: '2px' }}>
                {formatCurrency(metrics.status === 'Over' ? metrics.overAmount : metrics.remainingAmount, currency)}
              </div>
            </div>
          </div>

          <div style={{ height: '6px', borderRadius: '3px', backgroundColor: trackBg, overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                width: `${metrics.progress}%`,
                backgroundColor: statusColor,
                borderRadius: '3px',
                transition: 'width 0.25s ease',
              }}
            />
          </div>

          {/* Day Plan & Auto-Split Readout */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '8px',
              paddingTop: '8px',
              borderTop: '1px solid var(--border-glass)',
            }}
          >
            <div>
              <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Days
              </div>
              <div className="tabular-nums" style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)', marginTop: '2px' }}>
                {metrics.plannedDays}d
              </div>
            </div>
            <div>
              <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Daily
              </div>
              <div className="tabular-nums" style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)', marginTop: '2px' }}>
                {formatCurrency(metrics.dailyBudget, currency)}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Split
              </div>
              <div className="tabular-nums" style={{ fontSize: '13px', fontWeight: 800, color, marginTop: '2px' }}>
                {formatCurrency(metrics.perPersonSpent > 0 ? metrics.perPersonSpent : metrics.perPersonBudget, currency)}
              </div>
            </div>
          </div>

          {/* Quick Day Plan Selector */}
          <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
            {[1, 2, 3, 5, 7, 14, 30].map(d => {
              const active = metrics.plannedDays === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleSetPlannedDays(d)}
                  className="tabular-nums"
                  style={{
                    flex: 1,
                    height: '28px',
                    borderRadius: '8px',
                    border: active ? `1px solid ${color}` : '1px solid var(--border-glass)',
                    backgroundColor: active ? color : 'var(--bg-card)',
                    color: active ? '#FFFFFF' : 'var(--text-secondary)',
                    fontSize: '11px',
                    fontWeight: active ? 800 : 600,
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  {d}d
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Pills */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '6px',
            backgroundColor: 'var(--pill-bg)',
            padding: '4px',
            borderRadius: '12px',
            border: '1px solid var(--border-glass)',
          }}
        >
          {tabs.map(t => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                style={{
                  height: '34px',
                  borderRadius: '9px',
                  border: 'none',
                  backgroundColor: active ? color : 'transparent',
                  color: active ? '#FFFFFF' : 'var(--text-secondary)',
                  fontSize: '12px',
                  fontWeight: active ? 800 : 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                  cursor: 'pointer',
                }}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* ITEMS TAB */}
        {tab === 'ITEMS' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <button
              type="button"
              onClick={handleOpenAdd}
              style={{
                height: '40px',
                borderRadius: '12px',
                border: 'none',
                backgroundColor: color,
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                cursor: 'pointer',
              }}
            >
              <Plus size={16} />
              <span>Add</span>
            </button>

            {metrics.folderItems.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '22px 12px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: 600 }}>
                Empty
              </div>
            ) : (
              metrics.folderItems.map(item => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    padding: '10px 12px',
                    borderRadius: '12px',
                    backgroundColor: 'var(--pill-bg)',
                    border: '1px solid var(--border-glass)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: '13px',
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {item.title}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>
                      {item.paidBy ? `${item.paidBy} • ` : ''}
                      {formatShortDateCambodia(item.date)}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                    <span className="tabular-nums" style={{ fontSize: '13px', fontWeight: 800, color }}>
                      {formatCurrency(item.amount, currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(item.id)}
                      aria-label="Delete"
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#ED6C6C',
                        cursor: 'pointer',
                        padding: '2px',
                        display: 'flex',
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* MEMBERS TAB */}
        {tab === 'MEMBERS' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', gap: '6px' }}>
              <input
                type="text"
                value={newMember}
                onChange={e => setNewMember(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddMember();
                  }
                }}
                placeholder="Name"
                style={{
                  flex: 1,
                  height: '40px',
                  padding: '0 12px',
                  borderRadius: '12px',
                  border: '1px solid var(--border-glass)',
                  backgroundColor: 'var(--pill-bg)',
                  color: 'var(--text-primary)',
                  fontSize: '13px',
                  outline: 'none',
                }}
              />
              <button
                type="button"
                onClick={handleAddMember}
                style={{
                  padding: '0 14px',
                  height: '40px',
                  borderRadius: '12px',
                  border: 'none',
                  backgroundColor: color,
                  color: '#FFFFFF',
                  fontSize: '12px',
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  cursor: 'pointer',
                }}
              >
                <UserPlus size={14} />
                <span>Add</span>
              </button>
            </div>

            {metrics.memberCount > 0 && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: '8px',
                  padding: '10px 12px',
                  borderRadius: '12px',
                  backgroundColor: hexToRgba(color, 0.1),
                  border: `1px solid ${hexToRgba(color, 0.25)}`,
                }}
              >
                <div>
                  <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    People
                  </div>
                  <div className="tabular-nums" style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)', marginTop: '2px' }}>
                    {metrics.peopleCount}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Share
                  </div>
                  <div className="tabular-nums" style={{ fontSize: '14px', fontWeight: 800, color, marginTop: '2px' }}>
                    {formatCurrency(metrics.perPersonSpent, currency)}
                  </div>
                </div>
              </div>
            )}

            {(!folder.members || folder.members.length === 0) ? (
              <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: 600 }}>
                Empty
              </div>
            ) : (
              folder.members.map(member => {
                const bal = metrics.memberBalances[member] || { paid: 0, share: metrics.perPersonSpent, net: -metrics.perPersonSpent };
                const netColor = bal.net > 0.01 ? '#30D158' : bal.net < -0.01 ? '#ED6C6C' : 'var(--text-muted)';
                const netLabel = bal.net > 0.01 ? 'Owed' : bal.net < -0.01 ? 'Owes' : 'Even';
                return (
                  <div
                    key={member}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 12px',
                      borderRadius: '12px',
                      backgroundColor: 'var(--pill-bg)',
                      border: '1px solid var(--border-glass)',
                      gap: '8px',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {member}
                      </div>
                      <div className="tabular-nums" style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>
                        {formatCurrency(bal.paid, currency)}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '10px', fontWeight: 700, color: netColor, textTransform: 'uppercase' }}>
                          {netLabel}
                        </div>
                        <div className="tabular-nums" style={{ fontSize: '12px', fontWeight: 800, color: netColor }}>
                          {bal.net > 0.01 ? '+' : bal.net < -0.01 ? '-' : ''}{formatCurrency(Math.abs(bal.net), currency)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(member)}
                        aria-label="Remove"
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--text-muted)',
                          cursor: 'pointer',
                          padding: '2px',
                          display: 'flex',
                        }}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* SHARE TAB */}
        {tab === 'SHARE' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {!folder.inviteCode ? (
              <button
                type="button"
                onClick={handlePublishOrSync}
                disabled={isSyncing}
                style={{
                  height: '44px',
                  borderRadius: '12px',
                  border: 'none',
                  backgroundColor: color,
                  color: '#FFFFFF',
                  fontSize: '14px',
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                }}
              >
                <Share2 size={16} />
                <span>{isSyncing ? 'Sync' : 'Share'}</span>
              </button>
            ) : (
              <>
                <div
                  style={{
                    backgroundColor: 'var(--pill-bg)',
                    borderRadius: '14px',
                    border: '1px solid var(--border-glass)',
                    padding: '12px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                      Code
                    </div>
                    <div
                      className="tabular-nums"
                      style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '0.1em' }}
                    >
                      {folder.inviteCode}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      onClick={handlePublishOrSync}
                      disabled={isSyncing}
                      aria-label="Sync"
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '10px',
                        border: '1px solid var(--border-glass)',
                        backgroundColor: 'var(--bg-card)',
                        color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                      }}
                    >
                      <RefreshCw size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      style={{
                        padding: '0 12px',
                        height: '36px',
                        borderRadius: '10px',
                        border: 'none',
                        backgroundColor: copied ? '#6C7B8A' : color,
                        color: '#FFFFFF',
                        fontSize: '12px',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                        cursor: 'pointer',
                      }}
                    >
                      {copied ? <Check size={14} /> : <Copy size={14} />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>

                {/* Quick shared add */}
                <form onSubmit={handleSharedQuickAdd} style={{ display: 'flex', gap: '6px' }}>
                  <input
                    type="text"
                    value={sharedTitle}
                    onChange={e => setSharedTitle(e.target.value)}
                    placeholder="Title"
                    required
                    style={{
                      flex: 2,
                      minWidth: 0,
                      height: '40px',
                      padding: '0 12px',
                      borderRadius: '12px',
                      border: '1px solid var(--border-glass)',
                      backgroundColor: 'var(--pill-bg)',
                      color: 'var(--text-primary)',
                      fontSize: '13px',
                      outline: 'none',
                    }}
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={sharedAmount}
                    onChange={e => setSharedAmount(e.target.value)}
                    placeholder="0.00"
                    required
                    className="tabular-nums"
                    style={{
                      flex: 1,
                      minWidth: 0,
                      height: '40px',
                      padding: '0 10px',
                      borderRadius: '12px',
                      border: '1px solid var(--border-glass)',
                      backgroundColor: 'var(--pill-bg)',
                      color: 'var(--text-primary)',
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
                      backgroundColor: color,
                      color: '#FFFFFF',
                      fontSize: '12px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    Add
                  </button>
                </form>
              </>
            )}

            {shareError && (
              <div style={{ fontSize: '12px', color: '#ED6C6C', fontWeight: 700, textAlign: 'center' }}>
                {shareError}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
