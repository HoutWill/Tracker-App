import React from 'react';
import { CurrencyCode } from '../../types';
import { formatStatAmount, StatsScope, StatsTab } from './useStatsData';

interface StatsHeroCardProps {
  activeTab: StatsTab;
  scope: StatsScope;
  periodLabel: string;
  heroTotalUSD: number;
  monthDeltaPct: number | null;
  dailyAverageUSD: number;
  peakAmountUSD: number;
  entryCount: number;
  currency: CurrencyCode;
  hideBalances: boolean;
}

/**
 * Tile 1: Overview — Primary Total + Delta Pill + 3-Well Metric Strip (Daily, Peak, Count).
 */
export const StatsHeroCard: React.FC<StatsHeroCardProps> = ({
  activeTab,
  scope,
  periodLabel,
  heroTotalUSD,
  monthDeltaPct,
  dailyAverageUSD,
  peakAmountUSD,
  entryCount,
  currency,
  hideBalances,
}) => {
  const isDeltaPositive = monthDeltaPct !== null && monthDeltaPct > 0;
  const deltaTint =
    activeTab === 'EXPENSE'
      ? isDeltaPositive
        ? '#EC668C'
        : '#6C7B8A'
      : isDeltaPositive
        ? 'var(--accent)'
        : '#6C7B8A';

  const deltaText =
    monthDeltaPct === null
      ? activeTab === 'EXPENSE'
        ? 'Spend'
        : activeTab === 'SAVING'
          ? 'Saved'
          : 'Net'
      : `${monthDeltaPct > 0 ? '+' : ''}${monthDeltaPct}%`;

  const metrics = [
    { label: 'Daily', value: formatStatAmount(dailyAverageUSD, currency, hideBalances) },
    { label: 'Peak', value: formatStatAmount(peakAmountUSD, currency, hideBalances) },
    { label: 'Count', value: `${entryCount}` },
  ];

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border-matte)',
        borderRadius: '20px',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      {/* Top Row: Period Label + Delta Pill */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-secondary)' }}>
          {scope === 'MONTH' ? periodLabel : 'All'}
        </span>

        <span
          className="tabular-nums"
          style={{
            fontSize: '11px',
            fontWeight: 800,
            padding: '4px 9px',
            borderRadius: '8px',
            backgroundColor: 'var(--bg-well)',
            border: '1px solid var(--border-matte)',
            color: deltaTint,
          }}
        >
          {deltaText}
        </span>
      </div>

      {/* Hero Readout */}
      <div
        className="tabular-nums"
        style={{
          fontSize: '32px',
          fontWeight: 900,
          letterSpacing: '-0.8px',
          lineHeight: 1.05,
          color: 'var(--text-primary)',
        }}
      >
        {formatStatAmount(heroTotalUSD, currency, hideBalances)}
      </div>

      {/* Bottom 3-Column Matte Well Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: '8px',
        }}
      >
        {metrics.map(m => (
          <div
            key={m.label}
            style={{
              backgroundColor: 'var(--bg-well)',
              border: '1px solid var(--border-matte)',
              borderRadius: '10px',
              padding: '10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#6C7B8A' }}>
              {m.label}
            </span>
            <span
              className="tabular-nums"
              style={{
                fontSize: '14px',
                fontWeight: 800,
                color: 'var(--text-primary)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {m.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
