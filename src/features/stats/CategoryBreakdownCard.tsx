import React, { useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { CurrencyCode, ExpenseItem } from '../../types';
import { CategoryIconRenderer } from '../../components/CategoryIconRenderer';
import { CategoryStatGroup, formatStatAmount, StatsScope, StatsTab } from './useStatsData';

interface CategoryBreakdownCardProps {
  activeTab: StatsTab;
  scope: StatsScope;
  onChangeScope: (scope: StatsScope) => void;
  periodLabel: string;
  filterQuery: string;
  onFilterChange: (q: string) => void;
  expenseBreakdown: CategoryStatGroup[];
  savingBreakdown: CategoryStatGroup[];
  currency: CurrencyCode;
  hideBalances: boolean;
  onSelectEntry: (item: ExpenseItem) => void;
}

/**
 * Tile 3: Categories — Ranked Horizontal Pastel Bars + Expandable Entries.
 */
export const CategoryBreakdownCard: React.FC<CategoryBreakdownCardProps> = ({
  activeTab,
  scope,
  onChangeScope,
  periodLabel,
  filterQuery,
  onFilterChange,
  expenseBreakdown,
  savingBreakdown,
  currency,
  hideBalances,
  onSelectEntry,
}) => {
  const [expandedCatId, setExpandedCatId] = useState<string | null>(null);

  const renderCategoryRows = (groups: CategoryStatGroup[], sectionKey: string) => {
    if (groups.length === 0) {
      return (
        <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textAlign: 'center', padding: '18px 0' }}>
          Empty
        </div>
      );
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {groups.map(cat => {
          const rowKey = `${sectionKey}-${cat.id}`;
          const isExpanded = expandedCatId === rowKey;

          return (
            <div
              key={rowKey}
              style={{
                borderRadius: '12px',
                backgroundColor: 'var(--bg-well)',
                border: '1px solid var(--border-matte)',
                padding: '10px 12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <button
                type="button"
                onClick={() => setExpandedCatId(isExpanded ? null : rowKey)}
                className="bento-btn"
                style={{
                  width: '100%',
                  border: 'none',
                  backgroundColor: 'transparent',
                  padding: 0,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                  <CategoryIconRenderer icon={cat.icon} size={16} color={cat.color} />
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: 700,
                      color: 'var(--text-primary)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {cat.name}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                  <span className="tabular-nums" style={{ fontSize: '12px', fontWeight: 700, color: '#6C7B8A' }}>
                    {cat.pct}%
                  </span>
                  <span className="tabular-nums" style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>
                    {formatStatAmount(cat.sum, currency, hideBalances)}
                  </span>
                  <ChevronDown
                    size={15}
                    color="#6C7B8A"
                    style={{
                      transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 160ms ease',
                    }}
                  />
                </div>
              </button>

              {/* 6px Matte Progress Track */}
              <div
                style={{
                  height: '6px',
                  borderRadius: '999px',
                  backgroundColor: 'var(--bg-card)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${cat.pct}%`,
                    backgroundColor: cat.color,
                    borderRadius: '999px',
                    transition: 'width 200ms ease',
                  }}
                />
              </div>

              {/* Expanded Entries */}
              {isExpanded && (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    paddingTop: '8px',
                    borderTop: '1px solid var(--border-matte)',
                  }}
                >
                  {cat.items.map(item => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectEntry(item)}
                      className="bento-row"
                      style={{
                        width: '100%',
                        minHeight: '42px',
                        padding: '6px 10px',
                        border: '1px solid var(--border-matte)',
                        backgroundColor: 'var(--bg-card)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: '12px',
                            fontWeight: 700,
                            color: 'var(--text-primary)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {item.title}
                        </div>
                        <div className="tabular-nums" style={{ fontSize: '10px', fontWeight: 600, color: '#6C7B8A' }}>
                          {item.date}
                        </div>
                      </div>
                      <span className="tabular-nums" style={{ fontSize: '12px', fontWeight: 800, color: cat.color, flexShrink: 0 }}>
                        {formatStatAmount(item.amount, currency, hideBalances)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border-matte)',
        borderRadius: '20px',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      {/* Header: Categories + Active Filter Badge + Scope Switch */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
            Categories
          </h3>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 700,
              padding: '3px 8px',
              borderRadius: '8px',
              backgroundColor: 'var(--bg-well)',
              border: '1px solid var(--border-matte)',
              color: '#6C7B8A',
            }}
          >
            {scope === 'MONTH' ? periodLabel : 'All'}
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            backgroundColor: 'var(--bg-well)',
            border: '1px solid var(--border-matte)',
            borderRadius: '10px',
            padding: '2px',
          }}
        >
          {(['MONTH', 'ALL'] as const).map(s => {
            const isSelected = scope === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => onChangeScope(s)}
                className="bento-btn"
                style={{
                  padding: '4px 10px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: isSelected ? 'var(--accent)' : 'transparent',
                  color: isSelected ? '#FFFFFF' : 'var(--text-secondary)',
                  fontSize: '11px',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {s === 'MONTH' ? 'Month' : 'All'}
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Single-Word Search Input */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '0 10px',
          height: '38px',
          borderRadius: '10px',
          backgroundColor: 'var(--bg-well)',
          border: '1px solid var(--border-matte)',
        }}
      >
        <Search size={14} color="#6C7B8A" />
        <input
          type="text"
          value={filterQuery}
          onChange={e => onFilterChange(e.target.value)}
          placeholder="Search"
          aria-label="Search"
          style={{
            flex: 1,
            border: 'none',
            backgroundColor: 'transparent',
            color: 'var(--text-primary)',
            fontSize: '12px',
            fontWeight: 600,
            outline: 'none',
          }}
        />
      </div>

      {/* Breakdown Lists */}
      {activeTab === 'EXPENSE' && renderCategoryRows(expenseBreakdown, 'exp')}
      {activeTab === 'SAVING' && renderCategoryRows(savingBreakdown, 'sav')}
      {activeTab === 'ALL' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span style={{ fontSize: '11px', fontWeight: 800, color: '#4A99E9' }}>Expenses</span>
            {renderCategoryRows(expenseBreakdown, 'all-exp')}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span style={{ fontSize: '11px', fontWeight: 800, color: '#6C7B8A' }}>Savings</span>
            {renderCategoryRows(savingBreakdown, 'all-sav')}
          </div>
        </div>
      )}
    </div>
  );
};
