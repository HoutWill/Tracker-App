import React from 'react';
import { useTheme } from '../context/ThemeContext';
import { useExpenses } from '../context/ExpenseContext';
import { Sun, Moon, Settings } from 'lucide-react';

interface HeaderProps {
  onOpenSettings?: () => void;
  activeTab?: string;
}

export const Header: React.FC<HeaderProps> = ({ onOpenSettings, activeTab }) => {
  const { isDark, toggleTheme } = useTheme();
  const { currency, setCurrency } = useExpenses();

  const toggleCurrency = () => {
    setCurrency(currency === 'USD' ? 'KHR' : 'USD');
  };

  const getTitle = () => {
    switch (activeTab) {
      case 'EXPENSES': return 'Wallet';
      case 'SAVINGS': return 'Wallet';
      case 'GROUPS': return 'Wallet';
      case 'STATS': return 'Stats';
      case 'CALENDAR': return 'Calendar';
      case 'PLANNER': return 'Todo';
      case 'SETTINGS': return 'Settings';
      default: return 'Wallet';
    }
  };

  return (
    <header
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        height: '52px',
        padding: '0 16px',
        borderBottom: '1px solid var(--border-glass)',
        backgroundColor: 'var(--bg-card)',
        position: 'sticky',
        top: 0,
        zIndex: 50,
      }}
    >
      {/* Left Dynamic 1-Word View Title (iOS 18 Native Style) */}
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <h1
          style={{
            fontSize: '22px',
            fontWeight: 700,
            letterSpacing: '-0.02em',
            margin: 0,
            color: 'var(--text-primary)',
          }}
        >
          {getTitle()}
        </h1>
      </div>

      {/* Right Control Action Pills */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {/* Currency Switcher Pill */}
        <button
          type="button"
          onClick={toggleCurrency}
          style={{
            height: '32px',
            padding: '0 10px',
            borderRadius: '10px',
            backgroundColor: 'var(--pill-bg)',
            border: '1px solid var(--border-glass)',
            color: 'var(--text-primary)',
            fontSize: '12px',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          title="Switch Currency (USD / KHR)"
        >
          <span style={{ color: currency === 'USD' ? '#4A99E9' : '#30D158', fontWeight: 800 }}>
            {currency === 'USD' ? '$' : '៛'}
          </span>
          <span>{currency === 'USD' ? 'USD' : 'KHR'}</span>
        </button>

        {/* Light / Dark Mode Toggle Pill */}
        <button
          type="button"
          onClick={toggleTheme}
          style={{
            width: '32px',
            height: '32px',
            padding: 0,
            borderRadius: '10px',
            backgroundColor: 'var(--pill-bg)',
            border: '1px solid var(--border-glass)',
            color: 'var(--text-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          title="Toggle Dark/Light Theme"
        >
          {isDark ? <Sun size={15} color="#F3A85B" /> : <Moon size={15} color="#4A99E9" />}
        </button>

        {/* Settings Button */}
        <button
          type="button"
          onClick={onOpenSettings}
          style={{
            width: '32px',
            height: '32px',
            padding: 0,
            borderRadius: '10px',
            backgroundColor: activeTab === 'SETTINGS' ? 'rgba(74, 153, 233, 0.16)' : 'var(--pill-bg)',
            border: activeTab === 'SETTINGS' ? '1px solid #4A99E9' : '1px solid var(--border-glass)',
            color: activeTab === 'SETTINGS' ? '#4A99E9' : 'var(--text-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          title="Settings"
        >
          <Settings size={15} color={activeTab === 'SETTINGS' ? '#4A99E9' : '#6C7B8A'} />
        </button>
      </div>
    </header>
  );
};
