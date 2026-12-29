import React, { useState } from 'react';
import { useTheme, hexToRgba } from '../context/ThemeContext';
import { useExpenses } from '../context/ExpenseContext';
import { formatCurrency, getTodayDateString } from '../services/storageService';
import { CategoryIconRenderer } from '../components/CategoryIconRenderer';
import { WalletBentoSwitch, WalletModeTab } from '../components/WalletBentoSwitch';
import {
  computeEndDate,
  formatShortDateCambodia,
} from '../features/folders/folderUtils';

const GROUP_EXPENSE_SHORTCUTS = [
  { label: 'Food', category: 'Food', icon: 'utensils', color: '#F3A85B' },
  { label: 'Drink', category: 'Drink', icon: 'coffee', color: '#EC668C' },
  { label: 'Fuel', category: 'Transport', icon: 'car', color: '#4A99E9' },
  { label: 'Hotel', category: 'Travel', icon: 'home', color: '#6C7B8A' },
  { label: 'Ticket', category: 'Travel', icon: 'plane', color: '#4A99E9' },
  { label: 'Party', category: 'Party', icon: 'party-popper', color: '#ED6C6C' },
  { label: 'Bills', category: 'Bills', icon: 'receipt', color: '#ED6C6C' },
  { label: 'Shop', category: 'Shopping', icon: 'shopping-bag', color: '#EC668C' },
];
import {
  GroupExpenseRecord,
  GroupRecord,
  canEditGroupExpense,
  computeGroupMetrics,
  isGroupArchivedOrExpired,
  useGroupStore,
} from '../features/groups/groupStore';
import { GroupFormModal } from '../features/groups/GroupFormModal';
import { AddGroupExpenseModal } from '../features/groups/AddGroupExpenseModal';
import {
  Layers,
  Plus,
  Users,
  Trash2,
  Edit3,
  Zap,
  UserPlus,
  Archive,
  RotateCcw,
  Lock,
  User,
  X,
} from 'lucide-react';

interface GroupsScreenProps {
  onSwitchTab?: (tab: WalletModeTab) => void;
}

export const GroupsScreen: React.FC<GroupsScreenProps> = ({ onSwitchTab }) => {
  const { isDark } = useTheme();
  const { currency } = useExpenses();
  const {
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
  } = useGroupStore();

  const [scope, setScope] = useState<'ACTIVE' | 'ARCHIVE'>('ACTIVE');
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [archiveViewGroupId, setArchiveViewGroupId] = useState<string | null>(null);
  const [viewTab, setViewTab] = useState<'ITEMS' | 'MEMBERS'>('ITEMS');
  const [isGroupFormOpen, setIsGroupFormOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<GroupRecord | null>(null);
  const [isAddGroupExpOpen, setIsAddGroupExpOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<GroupExpenseRecord | null>(null);
  const [expPresetTitle, setExpPresetTitle] = useState('');
  const [expPresetCategory, setExpPresetCategory] = useState('Food');
  const [newMember, setNewMember] = useState('');

  const cardBg = isDark ? 'var(--bg-card)' : '#FFFFFF';
  const defaultBorder = isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.08)';
  const trackBg = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';

  const todayStr = getTodayDateString();
  const activeGroups = groups.filter(g => !isGroupArchivedOrExpired(g, todayStr));
  const archivedGroups = groups.filter(g => isGroupArchivedOrExpired(g, todayStr));
  const visibleGroups = scope === 'ACTIVE' ? activeGroups : archivedGroups;

  const activeGroup =
    scope === 'ACTIVE'
      ? (activeGroupId && activeGroups.find(g => g.id === activeGroupId)) || activeGroups[0] || null
      : null;
  const archiveViewGroup = archiveViewGroupId
    ? archivedGroups.find(g => g.id === archiveViewGroupId) || null
    : null;
  const archiveViewMetrics = archiveViewGroup ? computeGroupMetrics(archiveViewGroup, groupExpenses) : null;
  const isActiveArchived = false;
  const accent = activeGroup?.color || '#4A99E9';
  const metrics = activeGroup ? computeGroupMetrics(activeGroup, groupExpenses) : null;

  const resolveActiveMember = (grp: GroupRecord | null): string => {
    if (!grp || grp.members.length === 0) return '';
    if (currentMember && grp.members.includes(currentMember)) return currentMember;
    return grp.members[0];
  };

  const activeMe = resolveActiveMember(activeGroup);
  const archiveMe = resolveActiveMember(archiveViewGroup);

  const handleExpenseShortcutTap = (label: string, category: string) => {
    setExpPresetTitle(label);
    setExpPresetCategory(category);
    setIsAddGroupExpOpen(true);
  };

  const handleSetPlannedDays = (days: number) => {
    if (!activeGroup) return;
    const safeStart = activeGroup.startDate || getTodayDateString();
    updateGroup(activeGroup.id, {
      startDate: safeStart,
      endDate: computeEndDate(safeStart, Math.max(1, Math.min(days, 365))),
    });
  };

  const handleAddMember = () => {
    if (!activeGroup) return;
    const clean = newMember.trim().slice(0, 30);
    if (!clean) return;
    if (!activeGroup.members.includes(clean)) {
      updateGroup(activeGroup.id, { members: [...activeGroup.members, clean] });
    }
    setNewMember('');
  };

  const handleRemoveMember = (name: string) => {
    if (!activeGroup) return;
    updateGroup(activeGroup.id, { members: activeGroup.members.filter(m => m !== name) });
  };

  return (
    <div style={{ paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Shared Wallet 3-Segment Switcher */}
      <WalletBentoSwitch
        activeTab="GROUPS"
        onSwitchTab={onSwitchTab}
        groupsCount={groups.length}
      />

      {/* Active | Archive Scope Switch */}
      {groups.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '6px',
            padding: '4px',
            borderRadius: '14px',
            backgroundColor: cardBg,
            border: defaultBorder,
          }}
        >
          {([
            { id: 'ACTIVE' as const, label: 'Active', count: activeGroups.length },
            { id: 'ARCHIVE' as const, label: 'Archive', count: archivedGroups.length },
          ]).map(item => {
            const selected = scope === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setScope(item.id);
                  setActiveGroupId(null);
                }}
                style={{
                  height: '34px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: selected ? (item.id === 'ARCHIVE' ? '#6C7B8A' : '#4A99E9') : 'transparent',
                  color: selected ? '#FFFFFF' : 'var(--text-secondary)',
                  fontSize: '12px',
                  fontWeight: selected ? 800 : 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                }}
              >
                <span>{item.label}</span>
                <span className="tabular-nums" style={{ opacity: selected ? 0.9 : 0.65 }}>
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Easy Group Selector Strip (Active scope only) */}
      {scope === 'ACTIVE' && visibleGroups.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflowX: 'auto', paddingBottom: '2px', scrollbarWidth: 'none' }}>
        {visibleGroups.map(g => {
          const isSelected = activeGroup?.id === g.id;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => setActiveGroupId(g.id)}
              style={{
                flex: '0 0 auto',
                height: '36px',
                padding: '0 12px',
                borderRadius: '12px',
                border: isSelected ? `1.5px solid ${g.color}` : defaultBorder,
                backgroundColor: isSelected ? hexToRgba(g.color, 0.16) : cardBg,
                color: isSelected ? g.color : 'var(--text-primary)',
                fontSize: '12px',
                fontWeight: isSelected ? 800 : 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              <CategoryIconRenderer icon={(g.category || 'travel').toLowerCase()} size={13} color={isSelected ? g.color : undefined} />
              <span>{g.name}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => {
            setEditingGroup(null);
            setIsGroupFormOpen(true);
          }}
          style={{
            flex: '0 0 auto',
            height: '36px',
            padding: '0 12px',
            borderRadius: '12px',
            border: '1.5px dashed var(--border-glass)',
            backgroundColor: 'transparent',
            color: 'var(--text-secondary)',
            fontSize: '12px',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          <Plus size={14} />
          <span>New</span>
        </button>
        </div>
      )}

      {/* Archive Scope: Compact Folder Grid (read-only view on tap) */}
      {scope === 'ARCHIVE' ? (
        archivedGroups.length === 0 ? (
          <div
            style={{
              padding: '28px 16px',
              borderRadius: '20px',
              backgroundColor: cardBg,
              border: defaultBorder,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '10px',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                backgroundColor: 'var(--pill-bg)',
                color: 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Archive size={20} />
            </div>
            <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)' }}>
              Archive
            </div>
          </div>
        ) : (
          <div className="groups-bento-grid">
            {archivedGroups.map(g => {
              const gm = computeGroupMetrics(g, groupExpenses);
              const gColor = g.color || '#6C7B8A';
              const barColor = gm.status === 'Over' ? '#ED6C6C' : '#6C7B8A';
              return (
                <div
                  key={g.id}
                  role="button"
                  tabIndex={0}
                  className="bento-tile"
                  onClick={() => setArchiveViewGroupId(g.id)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setArchiveViewGroupId(g.id);
                    }
                  }}
                  style={{
                    padding: '12px',
                    borderRadius: '20px',
                    border: defaultBorder,
                    backgroundColor: cardBg,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    minHeight: '112px',
                    boxSizing: 'border-box',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '10px',
                        backgroundColor: hexToRgba(gColor, 0.16),
                        color: gColor,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <CategoryIconRenderer icon={(g.category || 'travel').toLowerCase()} size={15} color={gColor} />
                    </div>
                    {gm.memberCount > 0 && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          fontSize: '10px',
                          fontWeight: 700,
                          color: '#6C7B8A',
                          backgroundColor: 'var(--pill-bg)',
                          padding: '2px 6px',
                          borderRadius: '6px',
                        }}
                      >
                        <Users size={10} />
                        <span>{gm.memberCount}</span>
                      </span>
                    )}
                  </div>

                  <div style={{ marginTop: '10px' }}>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {g.name}
                    </div>
                    <div style={{ fontSize: '10px', fontWeight: 600, color: 'var(--text-muted)', marginTop: '1px' }}>
                      {formatShortDateCambodia(g.startDate)} – {formatShortDateCambodia(g.endDate)}
                    </div>
                    <div className="tabular-nums" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: '6px' }}>
                      <span style={{ fontSize: '12px', fontWeight: 800, color: barColor }}>{formatCurrency(gm.totalSpent, currency)}</span>
                      <span style={{ fontSize: '10px', fontWeight: 600, color: 'var(--text-muted)' }}>{formatCurrency(gm.budget, currency)}</span>
                    </div>
                    <div style={{ height: '4px', borderRadius: '2px', backgroundColor: trackBg, overflow: 'hidden', marginTop: '6px' }}>
                      <div style={{ height: '100%', width: `${gm.progress}%`, backgroundColor: barColor, borderRadius: '2px' }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : !activeGroup || !metrics ? (
        <div
          style={{
            padding: '28px 16px',
            borderRadius: '20px',
            backgroundColor: cardBg,
            border: defaultBorder,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '10px',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              backgroundColor: 'rgba(74, 153, 233, 0.14)',
              color: '#4A99E9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Layers size={20} />
          </div>
          <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)' }}>
            Empty
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingGroup(null);
              setIsGroupFormOpen(true);
            }}
            style={{
              height: '38px',
              padding: '0 16px',
              borderRadius: '12px',
              border: 'none',
              backgroundColor: '#4A99E9',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: 800,
              cursor: 'pointer',
              marginTop: '4px',
            }}
          >
            Create
          </button>
        </div>
      ) : (
        <>
          {/* Active Group Hero Card */}
          <div
            style={{
              padding: '16px',
              borderRadius: '20px',
              backgroundColor: cardBg,
              border: defaultBorder,
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '12px',
                    backgroundColor: hexToRgba(accent, 0.16),
                    color: accent,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <CategoryIconRenderer icon={(activeGroup.category || 'travel').toLowerCase()} size={18} color={accent} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {activeGroup.name}
                  </div>
                  <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>
                    {formatShortDateCambodia(activeGroup.startDate)} – {formatShortDateCambodia(activeGroup.endDate)}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={() => {
                    if (isActiveArchived) {
                      const futureEnd = activeGroup.endDate < todayStr ? computeEndDate(todayStr, Math.max(1, metrics.plannedDays)) : activeGroup.endDate;
                      updateGroup(activeGroup.id, { status: 'Active', startDate: activeGroup.endDate < todayStr ? todayStr : activeGroup.startDate, endDate: futureEnd });
                      restoreGroup(activeGroup.id);
                      setScope('ACTIVE');
                    } else {
                      archiveGroup(activeGroup.id);
                      setActiveGroupId(null);
                    }
                  }}
                  aria-label={isActiveArchived ? 'Restore' : 'Archive'}
                  title={isActiveArchived ? 'Restore' : 'Archive'}
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '10px',
                    border: defaultBorder,
                    backgroundColor: 'var(--pill-bg)',
                    color: isActiveArchived ? '#4A99E9' : '#6C7B8A',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  {isActiveArchived ? <RotateCcw size={14} /> : <Archive size={14} />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingGroup(activeGroup);
                    setIsGroupFormOpen(true);
                  }}
                  aria-label="Edit"
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '10px',
                    border: defaultBorder,
                    backgroundColor: 'var(--pill-bg)',
                    color: 'var(--text-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <Edit3 size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingExpense(null);
                    setExpPresetTitle('');
                    setExpPresetCategory('Food');
                    setIsAddGroupExpOpen(true);
                  }}
                  style={{
                    height: '32px',
                    padding: '0 12px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: accent,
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

            {/* Spent / Budget / Left */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              <div>
                <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Spent
                </div>
                <div className="tabular-nums" style={{ fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)', marginTop: '2px' }}>
                  {formatCurrency(metrics.totalSpent, currency)}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Budget
                </div>
                <div className="tabular-nums" style={{ fontSize: '17px', fontWeight: 800, color: 'var(--text-secondary)', marginTop: '2px' }}>
                  {formatCurrency(metrics.budget, currency)}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  {metrics.status === 'Over' ? 'Over' : 'Left'}
                </div>
                <div className="tabular-nums" style={{ fontSize: '17px', fontWeight: 800, color: metrics.status === 'Over' ? '#ED6C6C' : accent, marginTop: '2px' }}>
                  {formatCurrency(metrics.status === 'Over' ? metrics.over : metrics.remaining, currency)}
                </div>
              </div>
            </div>

            <div style={{ height: '6px', borderRadius: '3px', backgroundColor: trackBg, overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  width: `${metrics.progress}%`,
                  backgroundColor: metrics.status === 'Over' ? '#ED6C6C' : accent,
                  borderRadius: '3px',
                  transition: 'width 0.25s ease',
                }}
              />
            </div>

            {/* Days / Daily / Split */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', paddingTop: '8px', borderTop: defaultBorder }}>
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
                <div className="tabular-nums" style={{ fontSize: '13px', fontWeight: 800, color: accent, marginTop: '2px' }}>
                  {formatCurrency(metrics.perPersonSpent > 0 ? metrics.perPersonSpent : metrics.perPersonBudget, currency)}
                </div>
              </div>
            </div>

            {/* Quick Day Plan Pills */}
            <div style={{ display: 'flex', gap: '5px' }}>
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
                      border: active ? `1px solid ${accent}` : defaultBorder,
                      backgroundColor: active ? accent : 'var(--pill-bg)',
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

            {/* Active Member Identity Switcher (Me — edit own expenses only) */}
            {activeGroup.members.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', paddingTop: '8px', borderTop: defaultBorder, overflowX: 'auto', scrollbarWidth: 'none' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', flexShrink: 0 }}>
                  <User size={11} />
                  <span>Me</span>
                </div>
                {activeGroup.members.map(m => {
                  const isMe = activeMe === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setCurrentMember(m)}
                      style={{
                        flex: '0 0 auto',
                        height: '28px',
                        padding: '0 10px',
                        borderRadius: '8px',
                        border: isMe ? `1.5px solid ${accent}` : defaultBorder,
                        backgroundColor: isMe ? hexToRgba(accent, 0.16) : 'var(--pill-bg)',
                        color: isMe ? accent : 'var(--text-secondary)',
                        fontSize: '11px',
                        fontWeight: isMe ? 800 : 600,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick Expense Shortcuts (adds directly into active group) */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
              <Zap size={15} style={{ color: 'var(--text-secondary)' }} />
              <h3 style={{ fontSize: '14px', fontWeight: 700, letterSpacing: '-0.1px', color: 'var(--text-primary)', margin: 0 }}>
                Shortcuts
              </h3>
            </div>
            <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px', scrollbarWidth: 'none' }}>
              {GROUP_EXPENSE_SHORTCUTS.map(s => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => handleExpenseShortcutTap(s.label, s.category)}
                  className="bento-tile"
                  style={{
                    flex: '0 0 auto',
                    minWidth: '82px',
                    height: '68px',
                    padding: '10px 12px',
                    borderRadius: '20px',
                    border: defaultBorder,
                    backgroundColor: cardBg,
                    color: 'var(--text-primary)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                  }}
                >
                  <CategoryIconRenderer icon={s.icon} size={19} color={s.color} />
                  <span style={{ fontSize: '12px', fontWeight: 700, whiteSpace: 'nowrap' }}>{s.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Items | Members Switch */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '6px',
              padding: '4px',
              borderRadius: '14px',
              backgroundColor: cardBg,
              border: defaultBorder,
            }}
          >
            {(['ITEMS', 'MEMBERS'] as const).map(t => {
              const active = viewTab === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setViewTab(t)}
                  style={{
                    height: '36px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: active ? accent : 'transparent',
                    color: active ? '#FFFFFF' : 'var(--text-secondary)',
                    fontSize: '13px',
                    fontWeight: active ? 800 : 700,
                    cursor: 'pointer',
                  }}
                >
                  {t === 'ITEMS' ? 'Expenses' : 'Members'}
                </button>
              );
            })}
          </div>

          {/* Expenses Tab */}
          {viewTab === 'ITEMS' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {metrics.items.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px 12px', borderRadius: '16px', backgroundColor: cardBg, border: defaultBorder, color: 'var(--text-muted)', fontSize: '13px', fontWeight: 600 }}>
                  Empty
                </div>
              ) : (
                metrics.items.map(item => {
                  const isOwner = canEditGroupExpense(item, activeGroup, activeMe);
                  return (
                    <div
                      key={item.id}
                      role={isOwner ? 'button' : undefined}
                      tabIndex={isOwner ? 0 : undefined}
                      onClick={() => {
                        if (!isOwner) return;
                        setEditingExpense(item);
                        setIsAddGroupExpOpen(true);
                      }}
                      onKeyDown={e => {
                        if (isOwner && (e.key === 'Enter' || e.key === ' ')) {
                          e.preventDefault();
                          setEditingExpense(item);
                          setIsAddGroupExpOpen(true);
                        }
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        padding: '12px 14px',
                        borderRadius: '16px',
                        backgroundColor: cardBg,
                        border: defaultBorder,
                        cursor: isOwner ? 'pointer' : 'default',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {item.title}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, marginTop: '2px' }}>
                          {item.paidBy ? `${item.paidBy} • ` : ''}
                          {item.category} • {formatShortDateCambodia(item.date)}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                        <span className="tabular-nums" style={{ fontSize: '14px', fontWeight: 800, color: accent }}>
                          {formatCurrency(item.amount, currency)}
                        </span>
                        {isOwner ? (
                          <>
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                setEditingExpense(item);
                                setIsAddGroupExpOpen(true);
                              }}
                              aria-label="Edit"
                              style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '2px', display: 'flex' }}
                            >
                              <Edit3 size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                deleteGroupExpense(item.id, activeMe);
                              }}
                              aria-label="Delete"
                              style={{ background: 'none', border: 'none', color: '#ED6C6C', cursor: 'pointer', padding: '2px', display: 'flex' }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        ) : (
                          <span title="Locked" style={{ color: 'var(--text-muted)', opacity: 0.55, display: 'flex', padding: '2px' }}>
                            <Lock size={13} />
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Members Tab (Auto-Split) */}
          {viewTab === 'MEMBERS' && (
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
                    border: defaultBorder,
                    backgroundColor: cardBg,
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
                    backgroundColor: accent,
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
                    gridTemplateColumns: '1fr 1fr',
                    gap: '8px',
                    padding: '12px 14px',
                    borderRadius: '16px',
                    backgroundColor: hexToRgba(accent, 0.1),
                    border: `1px solid ${hexToRgba(accent, 0.25)}`,
                  }}
                >
                  <div>
                    <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                      People
                    </div>
                    <div className="tabular-nums" style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', marginTop: '2px' }}>
                      {metrics.peopleCount}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                      Share
                    </div>
                    <div className="tabular-nums" style={{ fontSize: '15px', fontWeight: 800, color: accent, marginTop: '2px' }}>
                      {formatCurrency(metrics.perPersonSpent, currency)}
                    </div>
                  </div>
                </div>
              )}

              {activeGroup.members.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '22px', borderRadius: '16px', backgroundColor: cardBg, border: defaultBorder, color: 'var(--text-muted)', fontSize: '13px', fontWeight: 600 }}>
                  <Users size={18} style={{ margin: '0 auto 6px auto', display: 'block' }} />
                  Empty
                </div>
              ) : (
                activeGroup.members.map(member => {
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
                        padding: '12px 14px',
                        borderRadius: '16px',
                        backgroundColor: cardBg,
                        border: defaultBorder,
                        gap: '8px',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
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
                          <div className="tabular-nums" style={{ fontSize: '13px', fontWeight: 800, color: netColor }}>
                            {bal.net > 0.01 ? '+' : bal.net < -0.01 ? '-' : ''}{formatCurrency(Math.abs(bal.net), currency)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(member)}
                          aria-label="Remove"
                          style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '2px', display: 'flex' }}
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
        </>
      )}

      {/* Read-Only Archived Group Detail Sheet */}
      {archiveViewGroup && archiveViewMetrics && (
        <div
          className="modal-sheet-overlay"
          onClick={() => setArchiveViewGroupId(null)}
        >
          <div
            className="modal-sheet-content"
            onClick={e => e.stopPropagation()}
            style={{ gap: '14px' }}
          >
            <div className="modal-sheet-handle" />

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '12px',
                    backgroundColor: hexToRgba(archiveViewGroup.color || '#6C7B8A', 0.16),
                    color: archiveViewGroup.color || '#6C7B8A',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <CategoryIconRenderer icon={(archiveViewGroup.category || 'travel').toLowerCase()} size={18} color={archiveViewGroup.color || '#6C7B8A'} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <h3 style={{ fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {archiveViewGroup.name}
                    </h3>
                    <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 7px', borderRadius: '6px', backgroundColor: 'rgba(108, 123, 138, 0.18)', color: '#6C7B8A' }}>
                      Archive
                    </span>
                  </div>
                  <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>
                    {formatShortDateCambodia(archiveViewGroup.startDate)} – {formatShortDateCambodia(archiveViewGroup.endDate)}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={() => {
                    const futureEnd =
                      archiveViewGroup.endDate < todayStr
                        ? computeEndDate(todayStr, Math.max(1, archiveViewMetrics.plannedDays))
                        : archiveViewGroup.endDate;
                    updateGroup(archiveViewGroup.id, {
                      status: 'Active',
                      startDate: archiveViewGroup.endDate < todayStr ? todayStr : archiveViewGroup.startDate,
                      endDate: futureEnd,
                    });
                    restoreGroup(archiveViewGroup.id);
                    setArchiveViewGroupId(null);
                    setScope('ACTIVE');
                    setActiveGroupId(archiveViewGroup.id);
                  }}
                  aria-label="Restore"
                  title="Restore"
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '10px',
                    border: defaultBorder,
                    backgroundColor: 'var(--pill-bg)',
                    color: '#4A99E9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <RotateCcw size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingGroup(archiveViewGroup);
                    setIsGroupFormOpen(true);
                  }}
                  aria-label="Edit"
                  title="Edit"
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '10px',
                    border: defaultBorder,
                    backgroundColor: 'var(--pill-bg)',
                    color: 'var(--text-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <Edit3 size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setArchiveViewGroupId(null)}
                  aria-label="Close"
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '10px',
                    border: defaultBorder,
                    backgroundColor: 'var(--pill-bg)',
                    color: 'var(--text-muted)',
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

            {/* Read-only Summary */}
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '16px',
                backgroundColor: 'var(--pill-bg)',
                border: defaultBorder,
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '8px',
              }}
            >
              <div>
                <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Spent</div>
                <div className="tabular-nums" style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)', marginTop: '2px' }}>
                  {formatCurrency(archiveViewMetrics.totalSpent, currency)}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Budget</div>
                <div className="tabular-nums" style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-secondary)', marginTop: '2px' }}>
                  {formatCurrency(archiveViewMetrics.budget, currency)}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Days</div>
                <div className="tabular-nums" style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)', marginTop: '2px' }}>
                  {archiveViewMetrics.plannedDays}d
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Split</div>
                <div className="tabular-nums" style={{ fontSize: '14px', fontWeight: 800, color: '#6C7B8A', marginTop: '2px' }}>
                  {formatCurrency(archiveViewMetrics.perPersonSpent, currency)}
                </div>
              </div>
            </div>

            {/* Archive Me Identity Selector */}
            {archiveViewGroup.members.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflowX: 'auto', scrollbarWidth: 'none' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', flexShrink: 0 }}>
                  <User size={11} />
                  <span>Me</span>
                </div>
                {archiveViewGroup.members.map(m => {
                  const isMe = archiveMe === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setCurrentMember(m)}
                      style={{
                        flex: '0 0 auto',
                        height: '28px',
                        padding: '0 10px',
                        borderRadius: '8px',
                        border: isMe ? '1.5px solid #4A99E9' : defaultBorder,
                        backgroundColor: isMe ? 'rgba(74, 153, 233, 0.16)' : 'var(--pill-bg)',
                        color: isMe ? '#4A99E9' : 'var(--text-secondary)',
                        fontSize: '11px',
                        fontWeight: isMe ? 800 : 600,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Expenses List (own expenses editable, others locked) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Expenses
              </div>
              {archiveViewMetrics.items.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '18px', borderRadius: '14px', backgroundColor: 'var(--pill-bg)', border: defaultBorder, fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Empty
                </div>
              ) : (
                archiveViewMetrics.items.map(item => {
                  const isOwner = canEditGroupExpense(item, archiveViewGroup, archiveMe);
                  return (
                    <div
                      key={item.id}
                      role={isOwner ? 'button' : undefined}
                      tabIndex={isOwner ? 0 : undefined}
                      onClick={() => {
                        if (!isOwner) return;
                        setEditingExpense(item);
                        setIsAddGroupExpOpen(true);
                      }}
                      onKeyDown={e => {
                        if (isOwner && (e.key === 'Enter' || e.key === ' ')) {
                          e.preventDefault();
                          setEditingExpense(item);
                          setIsAddGroupExpOpen(true);
                        }
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px 12px',
                        borderRadius: '12px',
                        backgroundColor: 'var(--pill-bg)',
                        border: defaultBorder,
                        cursor: isOwner ? 'pointer' : 'default',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>{item.title}</div>
                        <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>
                          {item.paidBy ? `${item.paidBy} • ` : ''}
                          {item.category} • {formatShortDateCambodia(item.date)}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                        <span className="tabular-nums" style={{ fontSize: '13px', fontWeight: 800, color: '#6C7B8A' }}>
                          {formatCurrency(item.amount, currency)}
                        </span>
                        {isOwner ? (
                          <>
                            <button
                              type="button"
                              aria-label="Edit"
                              onClick={e => {
                                e.stopPropagation();
                                setEditingExpense(item);
                                setIsAddGroupExpOpen(true);
                              }}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: 'var(--text-secondary)',
                                cursor: 'pointer',
                                padding: '2px',
                                display: 'flex',
                              }}
                            >
                              <Edit3 size={13} />
                            </button>
                            <button
                              type="button"
                              aria-label="Delete"
                              onClick={e => {
                                e.stopPropagation();
                                deleteGroupExpense(item.id, archiveMe);
                              }}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: '#ED6C6C',
                                cursor: 'pointer',
                                padding: '2px',
                                display: 'flex',
                              }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </>
                        ) : (
                          <span title="Locked" style={{ color: 'var(--text-muted)', opacity: 0.55, display: 'flex', padding: '2px' }}>
                            <Lock size={13} />
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Members Balances (Read-only) */}
            {archiveViewGroup.members.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Members
                </div>
                {archiveViewGroup.members.map(member => {
                  const bal = archiveViewMetrics.memberBalances[member] || { paid: 0, share: archiveViewMetrics.perPersonSpent, net: -archiveViewMetrics.perPersonSpent };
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
                        border: defaultBorder,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>{member}</div>
                        <div className="tabular-nums" style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>
                          {formatCurrency(bal.paid, currency)}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '10px', fontWeight: 700, color: netColor, textTransform: 'uppercase' }}>{netLabel}</div>
                        <div className="tabular-nums" style={{ fontSize: '12px', fontWeight: 800, color: netColor }}>
                          {bal.net > 0.01 ? '+' : bal.net < -0.01 ? '-' : ''}{formatCurrency(Math.abs(bal.net), currency)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Standalone Group Form Modal */}
      <GroupFormModal
        isOpen={isGroupFormOpen}
        editingGroup={editingGroup}
        defaultCurrency={currency}
        onClose={() => setIsGroupFormOpen(false)}
        onSave={payload => {
          if (payload.id) {
            updateGroup(payload.id, payload);
          } else {
            const created = createGroup(payload);
            setActiveGroupId(created.id);
          }
        }}
        onDelete={id => {
          deleteGroup(id);
          if (activeGroupId === id) setActiveGroupId(null);
        }}
      />

      {/* Standalone Add / Edit Group Expense Modal */}
      <AddGroupExpenseModal
        isOpen={isAddGroupExpOpen}
        groups={groups}
        defaultGroupId={archiveViewGroup?.id || activeGroup?.id}
        defaultCurrency={currency}
        currentMember={archiveViewGroup ? archiveMe : activeMe}
        editingExpense={editingExpense}
        initialTitle={expPresetTitle}
        initialCategory={expPresetCategory}
        onClose={() => {
          setIsAddGroupExpOpen(false);
          setEditingExpense(null);
        }}
        onSubmit={payload => {
          const actor = archiveViewGroup ? archiveMe : activeMe;
          if (payload.id) {
            updateGroupExpense(payload.id, payload, actor);
          } else {
            addGroupExpense(payload);
          }
          if (!archiveViewGroup) {
            setActiveGroupId(payload.groupId);
            setViewTab('ITEMS');
          }
        }}
        onDelete={id => deleteGroupExpense(id, archiveViewGroup ? archiveMe : activeMe)}
      />
    </div>
  );
};
