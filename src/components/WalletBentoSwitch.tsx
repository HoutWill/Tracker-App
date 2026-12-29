import React from 'react';
import { Wallet, PiggyBank, Layers } from 'lucide-react';
import { CurrencyCode } from '../types';
import { formatCurrency } from '../services/storageService';
import { useTheme } from '../context/ThemeContext';
import { triggerHaptic } from '../services/soundService';

export type WalletModeTab = 'EXPENSES' | 'SAVINGS' | 'GROUPS';

interface WalletBentoSwitchProps {
  activeTab: WalletModeTab;
  onSwitchTab?: (tab: WalletModeTab) => void;
  expensesTotalUSD?: number;
  savingsTotalUSD?: number;
  groupsCount?: number;
  currency?: CurrencyCode;
  hideBalances?: boolean;
}

/**
 * High-contrast iOS 18 3-segment switcher for Expenses, Savings, and Groups.
 */
export const WalletBentoSwitch: React.FC<WalletBentoSwitchProps> = ({
  activeTab,
  onSwitchTab,
  expensesTotalUSD = 0,
  savingsTotalUSD = 0,
  groupsCount,
  currency = 'USD',
  hideBalances = false,
}) => {
  const { isDark } = useTheme();

  const tabs: Array<{
    id: WalletModeTab;
    label: string;
    badge?: string;
    color: string;
    icon: typeof Wallet;
  }> = [
    {
      id: 'EXPENSES',
      label: 'Expenses',
      badge: hideBalances ? '••' : expensesTotalUSD > 0 ? formatCurrency(expensesTotalUSD, currency) : undefined,
      color: '#4A99E9',
      icon: Wallet,
    },
    {
      id: 'SAVINGS',
      label: 'Savings',
      badge: hideBalances ? '••' : savingsTotalUSD > 0 ? formatCurrency(savingsTotalUSD, currency) : undefined,
      color: '#30D158',
      icon: PiggyBank,
    },
    {
      id: 'GROUPS',
      label: 'Groups',
      badge: groupsCount !== undefined && groupsCount > 0 ? String(groupsCount) : undefined,
      color: '#F3A85B',
      icon: Layers,
    },
  ];

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
        gap: '5px',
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
              height: '40px',
              padding: '0 8px',
              borderRadius: '12px',
              border: 'none',
              backgroundColor: isActive ? tab.color : 'transparent',
              color: isActive ? '#FFFFFF' : 'var(--text-primary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '5px',
              transition: 'all 0.16s cubic-bezier(0.16, 1, 0.3, 1)',
              minWidth: 0,
            }}
          >
            <IconComp size={14} strokeWidth={2.4} color={isActive ? '#FFFFFF' : tab.color} style={{ flexShrink: 0 }} />
            <span
              style={{
                fontSize: '12px',
                fontWeight: isActive ? 800 : 700,
                letterSpacing: '-0.01em',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {tab.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};
