import React, { useState, useEffect } from 'react';
import { useExpenses } from '../../context/ExpenseContext';
import { useTheme, hexToRgba } from '../../context/ThemeContext';
import { formatCurrency, getTodayDateString } from '../../services/storageService';
import { CategoryIconRenderer } from '../../components/CategoryIconRenderer';
import { TripFolder } from '../../types';
import {
  computeFolderMetrics,
  getFolderColor,
  getFolderType,
} from './folderUtils';
import { FolderDetailSheet } from './FolderDetailSheet';
import { JoinFolderModal } from './JoinFolderModal';
import {
  Folder,
  Wallet,
  Plus,
  Users,
  LogIn,
  ChevronRight,
} from 'lucide-react';

interface FolderBentoGridProps {
  type?: 'EXPENSE' | 'SAVING';
  selectedMonth?: string;
}

export const FolderBentoGrid: React.FC<FolderBentoGridProps> = ({ type = 'EXPENSE', selectedMonth }) => {
  const isSaving = type === 'SAVING';
  const { pageColors, isDark } = useTheme();
  const {
    trips,
    expenses,
    currency,
    selectedTripId,
    setSelectedTripId,
    setIsCreateExpenseFolderOpen,
    setIsCreateSavingFolderOpen,
  } = useExpenses();

  const [detailFolderId, setDetailFolderId] = useState<string | null>(null);
  const [detailInitialTab, setDetailInitialTab] = useState<'ITEMS' | 'MEMBERS' | 'SHARE'>('ITEMS');
  const [isJoinOpen, setIsJoinOpen] = useState(false);
  const [joinInitialCode, setJoinInitialCode] = useState('');
  const [currentMemberName, setCurrentMemberName] = useState('Owner');

  // Auto-open join modal when visiting with ?join=CODE
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const joinCode = params.get('join');
      if (joinCode) {
        setJoinInitialCode(joinCode.toUpperCase());
        setIsJoinOpen(true);
      }
    } catch {}
  }, []);

  const accentColor = isSaving
    ? pageColors?.SAVING || '#6C7B8A'
    : pageColors?.EXPENSES || '#4A99E9';

  const visibleFolders = trips.filter(t => getFolderType(t) === type);
  const currentMonthKey = selectedMonth || getTodayDateString().slice(0, 7);
  const visibleTripIds = new Set(visibleFolders.map(f => f.id));

  // General follows selected month & strictly excludes items assigned to any folder
  const generalMonthItems = expenses.filter(e => {
    const isItemSaving = e.type === 'SAVING' || e.categoryId.startsWith('cat-saving');
    if (isSaving ? !isItemSaving : isItemSaving) return false;
    if (!e.date || !e.date.startsWith(currentMonthKey)) return false;
    return !e.tripId || !visibleTripIds.has(e.tripId);
  });

  const generalTotal = generalMonthItems.reduce((sum, e) => sum + e.amount, 0);
  const isGeneralSelected = selectedTripId === null || selectedTripId === 'GENERAL';

  const cardBg = isDark ? 'var(--bg-card)' : '#FFFFFF';
  const defaultBorder = isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.08)';
  const trackBg = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';

  const openCreate = () => {
    if (isSaving) setIsCreateSavingFolderOpen(true);
    else setIsCreateExpenseFolderOpen(true);
  };

  const detailFolderIndex = detailFolderId ? visibleFolders.findIndex(f => f.id === detailFolderId) : -1;
  const detailFolder = detailFolderIndex >= 0 ? visibleFolders[detailFolderIndex] : null;

  return (
    <div style={{ marginBottom: '16px' }}>
      {/* Section Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Folder size={17} color={accentColor} />
          <h3 style={{ fontSize: '16px', fontWeight: 800, letterSpacing: '-0.2px', color: 'var(--text-primary)', margin: 0 }}>
            {isSaving ? 'Vaults' : 'Folders'}
          </h3>
          <span
            className="tabular-nums"
            style={{
              fontSize: '11px',
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: '6px',
              backgroundColor: hexToRgba(accentColor, 0.16),
              color: accentColor,
            }}
          >
            {visibleFolders.length}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            type="button"
            onClick={() => {
              setJoinInitialCode('');
              setIsJoinOpen(true);
            }}
            style={{
              height: '32px',
              padding: '0 11px',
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
            onClick={openCreate}
            style={{
              height: '32px',
              padding: '0 12px',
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

      {/* 2-Column iOS 18 Muted Pastel Bento Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: '10px',
        }}
      >
        {/* General Card */}
        <button
          type="button"
          onClick={() => setSelectedTripId(selectedTripId === 'GENERAL' ? null : 'GENERAL')}
          style={{
            padding: '12px',
            borderRadius: '20px',
            border: isGeneralSelected ? `1.5px solid ${accentColor}` : defaultBorder,
            backgroundColor: isGeneralSelected ? hexToRgba(accentColor, isDark ? 0.14 : 0.08) : cardBg,
            cursor: 'pointer',
            textAlign: 'left',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            minHeight: '104px',
            boxSizing: 'border-box',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '10px',
                backgroundColor: hexToRgba(accentColor, isDark ? 0.2 : 0.12),
                color: accentColor,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Wallet size={15} />
            </div>
            <span
              className="tabular-nums"
              style={{
                fontSize: '10px',
                fontWeight: 700,
                padding: '2px 7px',
                borderRadius: '6px',
                backgroundColor: 'var(--pill-bg)',
                color: 'var(--text-muted)',
              }}
            >
              {generalMonthItems.length}
            </span>
          </div>

          <div style={{ marginTop: '10px' }}>
            <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.2px' }}>
              General
            </div>
            <div
              className="tabular-nums"
              style={{
                fontSize: '14px',
                fontWeight: 800,
                color: isGeneralSelected ? accentColor : 'var(--text-secondary)',
                marginTop: '3px',
              }}
            >
              {formatCurrency(generalTotal, currency)}
            </div>
          </div>
        </button>

        {/* Folder / Vault Cards */}
        {visibleFolders.map((folder: TripFolder, idx: number) => {
          const isSelected = selectedTripId === folder.id;
          const cardColor = getFolderColor(folder, idx);
          const metrics = computeFolderMetrics(folder, expenses);
          const barColor = metrics.status === 'Over' ? '#ED6C6C' : cardColor;
          const memberCount = folder.members?.length || 0;

          return (
            <div
              key={folder.id}
              role="button"
              tabIndex={0}
              onClick={() => setSelectedTripId(isSelected ? null : folder.id)}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedTripId(isSelected ? null : folder.id);
                }
              }}
              style={{
                padding: '12px',
                borderRadius: '20px',
                border: isSelected ? `1.5px solid ${cardColor}` : defaultBorder,
                backgroundColor: isSelected ? hexToRgba(cardColor, isDark ? 0.14 : 0.08) : cardBg,
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                minHeight: '104px',
                boxSizing: 'border-box',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '10px',
                    backgroundColor: hexToRgba(cardColor, isDark ? 0.2 : 0.12),
                    color: cardColor,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <CategoryIconRenderer icon={(folder.category || 'travel').toLowerCase()} size={15} color={cardColor} />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {(memberCount > 0 || folder.inviteCode) && (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px',
                        fontSize: '10px',
                        fontWeight: 700,
                        color: cardColor,
                        backgroundColor: hexToRgba(cardColor, 0.16),
                        padding: '2px 6px',
                        borderRadius: '6px',
                      }}
                    >
                      <Users size={10} />
                      <span>{memberCount || 1}</span>
                    </span>
                  )}

                  <button
                    type="button"
                    aria-label="Open"
                    onClick={e => {
                      e.stopPropagation();
                      setSelectedTripId(folder.id);
                      setDetailInitialTab('ITEMS');
                      setDetailFolderId(folder.id);
                    }}
                    style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '8px',
                      border: defaultBorder,
                      backgroundColor: 'var(--pill-bg)',
                      color: 'var(--text-secondary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    <ChevronRight size={13} />
                  </button>
                </div>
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
                  {folder.name}
                </div>

                <div
                  className="tabular-nums"
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    gap: '4px',
                    marginTop: '3px',
                  }}
                >
                  <span style={{ fontSize: '12px', fontWeight: 800, color: barColor }}>
                    {formatCurrency(metrics.totalAmount, currency)}
                  </span>
                  <span style={{ fontSize: '10px', fontWeight: 600, color: 'var(--text-muted)' }}>
                    {formatCurrency(metrics.targetAmount, currency)}
                  </span>
                </div>

                <div
                  style={{
                    height: '4px',
                    borderRadius: '2px',
                    backgroundColor: trackBg,
                    overflow: 'hidden',
                    marginTop: '6px',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${metrics.progress}%`,
                      backgroundColor: barColor,
                      borderRadius: '2px',
                      transition: 'width 0.25s ease',
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}

        {/* New Tile */}
        <button
          type="button"
          onClick={openCreate}
          style={{
            padding: '12px',
            borderRadius: '20px',
            border: `1.5px dashed ${isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.16)'}`,
            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.02)',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            minHeight: '104px',
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '10px',
              backgroundColor: 'var(--pill-bg)',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Plus size={16} />
          </div>
          <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>
            New
          </span>
        </button>
      </div>

      {/* Folder Detail Sheet */}
      <FolderDetailSheet
        folder={detailFolder}
        folderIndex={Math.max(0, detailFolderIndex)}
        initialTab={detailInitialTab}
        currentMemberName={currentMemberName}
        onClose={() => setDetailFolderId(null)}
      />

      {/* Join Shared Folder Modal */}
      <JoinFolderModal
        isOpen={isJoinOpen}
        initialCode={joinInitialCode}
        onClose={() => setIsJoinOpen(false)}
        onJoined={(joinedFolder, memberName) => {
          setCurrentMemberName(memberName);
          setSelectedTripId(joinedFolder.id);
          setDetailInitialTab('SHARE');
          setDetailFolderId(joinedFolder.id);
        }}
      />
    </div>
  );
};
