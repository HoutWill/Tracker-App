import React from 'react';
import { Wallet, PiggyBank } from 'lucide-react';
import { CurrencyCode } from '../types';
import { formatCurrency } from '../services/storageService';
import { useTheme } from '../context/ThemeContext';
import { triggerHaptic } from '../services/soundService';

interface WalletBentoSwitchProps {
  activeTab: 'EXPENSES' | 'SAVINGS';
  onSwitchTab?: (tab: 'EXPENSES' | 'SAVINGS') => void;
  expensesTotalUSD: number;
  savingsTotalUSD: number;
  currency: CurrencyCode;
  hideBalances: boolean;
}

/**
 * High-contrast iOS 18 segmented switcher for Expenses and Savings,
 * displaying crisp labels and compact monthly totals in both light and dark modes.
 */
export const WalletBentoSwitch: React.FC<WalletBentoSwitchProps> = ({
  activeTab,
  onSwitchTab,
  expensesTotalUSD,
  savingsTotalUSD,
  currency,
  hideBalances,
}) => {
  const { isDark } = useTheme();

  const tabs = [
    {
      id: 'EXPENSES' as const,
      label: 'Expenses',
      amountUSD: expensesTotalUSD,
      color: '#4A99E9',
      icon: Wallet,
    },
    {
      id: 'SAVINGS' as const,
      label: 'Savings',
      amountUSD: savingsTotalUSD,
      color: '#30D158',
      icon: PiggyBank,
    },
  ];

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '6px',
        padding: '4px',
        borderRadius: '16px',
        backgroundColor: isDark ? '#141416' : '#E5E5EA',
        border: '1px solid var(--border-glass)',
        marginBottom: '12px',
      }}
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        const IconComp = tab.icon;

        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              if (!isActive) {
                triggerHaptic(10);
                onSwitchTab?.(tab.id);
              }
            }}
            style={{
              padding: '10px 12px',
              borderRadius: '12px',
              border: 'none',
              backgroundColor: isActive ? tab.color : 'transparent',
              color: isActive ? '#FFFFFF' : 'var(--text-primary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '6px',
              transition: 'all 0.16s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
              <IconComp size={15} strokeWidth={2.4} color={isActive ? '#FFFFFF' : tab.color} />
              <span style={{ fontSize: '13px', fontWeight: isActive ? 800 : 700, letterSpacing: '-0.01em' }}>
                {tab.label}
              </span>
            </div>

            <span
              className="tabular-nums"
              style={{
                fontSize: '11px',
                fontWeight: 700,
                padding: '2px 7px',
                borderRadius: '8px',
                backgroundColor: isActive
                  ? 'rgba(255, 255, 255, 0.22)'
                  : isDark
                  ? 'rgba(255, 255, 255, 0.08)'
                  : 'rgba(0, 0, 0, 0.06)',
                color: isActive ? '#FFFFFF' : 'var(--text-secondary)',
                whiteSpace: 'nowrap',
              }}
            >
              {hideBalances ? '••••' : formatCurrency(tab.amountUSD, currency)}
            </span>
          </button>
        );
      })}
    </div>
  );
};
