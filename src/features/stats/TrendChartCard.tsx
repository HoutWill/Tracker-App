import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CurrencyCode } from '../../types';
import { formatStatAmount, MonthBucket, StatsTab } from './useStatsData';

interface TrendChartCardProps {
  activeTab: StatsTab;
  barChartData: MonthBucket[];
  selectedMonthIdx: number;
  onSelectMonth: (idx: number) => void;
  windowOffset: number;
  onPrevWindow: () => void;
  onNextWindow: () => void;
  sixMonthAvgUSD: number;
  currency: CurrencyCode;
  hideBalances: boolean;
}

/**
 * Tile 2: Trend — Interactive 6-Month Matte Bar Chart with ICT bucketing and Average reference line.
 */
export const TrendChartCard: React.FC<TrendChartCardProps> = ({
  activeTab,
  barChartData,
  selectedMonthIdx,
  onSelectMonth,
  windowOffset,
  onPrevWindow,
  onNextWindow,
  sixMonthAvgUSD,
  currency,
  hideBalances,
}) => {
  const activeMonth = barChartData[selectedMonthIdx] || barChartData[5];
  const maxExp = Math.max(...barChartData.map(b => b.expSum), 1);
  const maxSav = Math.max(...barChartData.map(b => b.savSum), 1);
  const maxAll = Math.max(...barChartData.map(b => Math.max(b.expSum, b.savSum)), 1);
  const activeMax = activeTab === 'EXPENSE' ? maxExp : activeTab === 'SAVING' ? maxSav : maxAll;

  const avgLineBottomPct = activeMax > 0 ? Math.min(92, Math.max(8, Math.round((sixMonthAvgUSD / activeMax) * 100))) : 0;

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
      {/* Header: Trend + Average + Window Nav */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
            Trend
          </h3>
          <span className="tabular-nums" style={{ fontSize: '11px', fontWeight: 700, color: '#6C7B8A' }}>
            {formatStatAmount(sixMonthAvgUSD, currency, hideBalances)}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            type="button"
            onClick={onPrevWindow}
            aria-label="Previous"
            className="bento-btn"
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '8px',
              border: '1px solid var(--border-matte)',
              backgroundColor: 'var(--bg-well)',
              color: 'var(--text-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <ChevronLeft size={14} />
          </button>

          <button
            type="button"
            onClick={onNextWindow}
            disabled={windowOffset >= 0}
            aria-label="Next"
            className="bento-btn"
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '8px',
              border: '1px solid var(--border-matte)',
              backgroundColor: 'var(--bg-well)',
              color: windowOffset >= 0 ? 'var(--text-muted)' : 'var(--text-primary)',
              opacity: windowOffset >= 0 ? 0.35 : 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: windowOffset >= 0 ? 'default' : 'pointer',
            }}
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {/* Active Month Tooltip Strip */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '8px 12px',
          borderRadius: '10px',
          backgroundColor: 'var(--bg-well)',
          border: '1px solid var(--border-matte)',
        }}
      >
        <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>
          {activeMonth.monthOnly}
        </span>

        {activeTab === 'EXPENSE' && (
          <span className="tabular-nums" style={{ fontSize: '13px', fontWeight: 800, color: 'var(--accent)' }}>
            {formatStatAmount(activeMonth.expSum, currency, hideBalances)}
          </span>
        )}
        {activeTab === 'SAVING' && (
          <span className="tabular-nums" style={{ fontSize: '13px', fontWeight: 800, color: 'var(--accent)' }}>
            {formatStatAmount(activeMonth.savSum, currency, hideBalances)}
          </span>
        )}
        {activeTab === 'ALL' && (
          <div className="tabular-nums" style={{ display: 'flex', gap: '10px', fontSize: '12px', fontWeight: 800 }}>
            <span style={{ color: '#4A99E9' }}>{formatStatAmount(activeMonth.expSum, currency, hideBalances)}</span>
            <span style={{ color: '#6C7B8A' }}>{formatStatAmount(activeMonth.savSum, currency, hideBalances)}</span>
          </div>
        )}
      </div>

      {/* Bar Chart Area */}
      <div
        style={{
          position: 'relative',
          display: 'grid',
          gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
          gap: '10px',
          alignItems: 'end',
          height: '116px',
          paddingTop: '8px',
        }}
      >
        {/* 6-Month Average Dashed Reference Line */}
        {sixMonthAvgUSD > 0 && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: `calc(22px + ${(avgLineBottomPct / 100) * 84}px)`,
              borderTop: '1px dashed var(--border-matte)',
              pointerEvents: 'none',
            }}
          />
        )}

        {barChartData.map((bar, idx) => {
          const isSelected = selectedMonthIdx === idx;
          const expHeight = bar.expSum > 0 ? Math.max(10, Math.round((bar.expSum / activeMax) * 100)) : 6;
          const savHeight = bar.savSum > 0 ? Math.max(10, Math.round((bar.savSum / activeMax) * 100)) : 6;

          return (
            <button
              key={bar.prefix}
              type="button"
              onClick={() => onSelectMonth(idx)}
              className="bento-btn"
              style={{
                border: 'none',
                backgroundColor: 'transparent',
                padding: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
              }}
            >
              <div
                style={{
                  width: '100%',
                  height: '84px',
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                  gap: '3px',
                }}
              >
                {(activeTab === 'EXPENSE' || activeTab === 'ALL') && (
                  <div
                    style={{
                      width: activeTab === 'ALL' ? '45%' : '100%',
                      maxWidth: activeTab === 'ALL' ? '14px' : '28px',
                      height: `${expHeight}%`,
                      backgroundColor: isSelected ? 'var(--accent)' : 'var(--bg-well)',
                      border: isSelected ? 'none' : '1px solid var(--border-matte)',
                      borderRadius: '8px 8px 0 0',
                      transition: 'height 180ms ease, background-color 140ms ease',
                    }}
                  />
                )}
                {(activeTab === 'SAVING' || activeTab === 'ALL') && (
                  <div
                    style={{
                      width: activeTab === 'ALL' ? '45%' : '100%',
                      maxWidth: activeTab === 'ALL' ? '14px' : '28px',
                      height: `${savHeight}%`,
                      backgroundColor: isSelected ? (activeTab === 'ALL' ? '#6C7B8A' : 'var(--accent)') : 'var(--bg-well)',
                      border: isSelected ? 'none' : '1px solid var(--border-matte)',
                      borderRadius: '8px 8px 0 0',
                      transition: 'height 180ms ease, background-color 140ms ease',
                    }}
                  />
                )}
              </div>

              <span
                style={{
                  fontSize: '11px',
                  fontWeight: isSelected ? 800 : 600,
                  color: isSelected ? 'var(--text-primary)' : '#6C7B8A',
                }}
              >
                {bar.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
