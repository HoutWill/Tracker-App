import React, { useState } from 'react';
import { ArrowDownRight, PiggyBank, Layers, LucideIcon } from 'lucide-react';
import { useExpenses } from '../context/ExpenseContext';
import { StatsHeroCard } from '../features/stats/StatsHeroCard';
import { TrendChartCard } from '../features/stats/TrendChartCard';
import { CategoryBreakdownCard } from '../features/stats/CategoryBreakdownCard';
import { StatsScope, StatsTab, useStatsData } from '../features/stats/useStatsData';

/**
 * StatsScreen — Neon Bento Architecture
 * 3 high-signal matte Bento tiles (Overview, Trend, Categories),
 * unified ICT (UTC+7) bucketing, and leak-proof privacy masking.
 */
export const StatsScreen: React.FC = () => {
  const { expenses, currency, setSelectedExpenseForEdit, hideBalances } = useExpenses();
  const [activeTab, setActiveTab] = useState<StatsTab>('EXPENSE');
  const [scope, setScope] = useState<StatsScope>('MONTH');
  const [filterQuery, setFilterQuery] = useState<string>('');
  const [windowOffset, setWindowOffset] = useState<number>(0);
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number>(5);

  const {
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
  } = useStatsData({
    expenses,
    activeTab,
    scope,
    windowOffset,
    selectedMonthIdx,
    filterQuery,
  });

  const tabs: { id: StatsTab; label: string; icon: LucideIcon; color: string }[] = [
    { id: 'EXPENSE', label: 'Expenses', icon: ArrowDownRight, color: 'var(--accent)' },
    { id: 'SAVING', label: 'Savings', icon: PiggyBank, color: '#6C7B8A' },
    { id: 'ALL', label: 'All', icon: Layers, color: '#48484A' },
  ];

  return (
    <div style={{ padding: '16px', paddingBottom: '100px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {/* Mode Switcher */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: '4px',
          padding: '4px',
          borderRadius: '16px',
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-matte)',
        }}
      >
        {tabs.map(tab => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className="bento-btn"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                minHeight: '36px',
                borderRadius: '12px',
                border: 'none',
                backgroundColor: isActive ? tab.color : 'transparent',
                color: isActive ? '#FFFFFF' : 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: isActive ? 800 : 600,
                cursor: 'pointer',
              }}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tile 1: Overview */}
      <StatsHeroCard
        activeTab={activeTab}
        scope={scope}
        periodLabel={activeMonthData.monthOnly}
        heroTotalUSD={heroTotalUSD}
        monthDeltaPct={monthDeltaPct}
        dailyAverageUSD={dailyAverageUSD}
        peakAmountUSD={peakAmountUSD}
        entryCount={entryCount}
        currency={currency}
        hideBalances={hideBalances}
      />

      {/* Tile 2: Trend */}
      <TrendChartCard
        activeTab={activeTab}
        barChartData={barChartData}
        selectedMonthIdx={selectedMonthIdx}
        onSelectMonth={setSelectedMonthIdx}
        windowOffset={windowOffset}
        onPrevWindow={() => setWindowOffset(prev => prev - 1)}
        onNextWindow={() => setWindowOffset(prev => Math.min(0, prev + 1))}
        sixMonthAvgUSD={sixMonthAvgUSD}
        currency={currency}
        hideBalances={hideBalances}
      />

      {/* Tile 3: Categories */}
      <CategoryBreakdownCard
        activeTab={activeTab}
        scope={scope}
        onChangeScope={setScope}
        periodLabel={activeMonthData.monthOnly}
        filterQuery={filterQuery}
        onFilterChange={setFilterQuery}
        expenseBreakdown={filteredExpenseBreakdown}
        savingBreakdown={filteredSavingBreakdown}
        currency={currency}
        hideBalances={hideBalances}
        onSelectEntry={setSelectedExpenseForEdit}
      />
    </div>
  );
};
