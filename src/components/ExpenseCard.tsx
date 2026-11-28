import React from 'react';
import { ExpenseItem } from '../types';
import { useExpenses } from '../context/ExpenseContext';
import { useTheme, hexToRgba } from '../context/ThemeContext';
import { formatCurrency, KHR_PER_USD } from '../services/storageService';
import { CategoryIconRenderer } from './CategoryIconRenderer';
import { PiggyBank } from 'lucide-react';

interface ExpenseCardProps {
  item: ExpenseItem;
  onPress?: () => void;
}

const formatDateStr = (dateStr: string) => {
  try {
    const [y, m, d] = dateStr.split('-').map(Number);
    if (!y || !m || !d) return dateStr;
    const dateObj = new Date(y, m - 1, d);
    return `${d} ${dateObj.toLocaleString('en-US', { month: 'short' })} ${y}`;
  } catch (e) {
    return dateStr;
  }
};

const formatSecondaryVal = (amountUSD: number, primaryCurrency: string) => {
  if (primaryCurrency === 'USD') {
    const khrVal = Math.round(amountUSD * KHR_PER_USD);
    return `៛${khrVal.toLocaleString()}`;
  } else {
    return `$${amountUSD.toFixed(2)}`;
  }
};

export const ExpenseCard: React.FC<ExpenseCardProps> = ({ item, onPress }) => {
  const { currency, setSelectedExpenseForEdit } = useExpenses();
  const { isDark } = useTheme();

  const isSaving = item.type === 'SAVING' || item.categoryId.startsWith('cat-saving');
  const isIncome = item.type === 'INCOME' || item.categoryId === 'cat-income';

  const getCategoryColor = () => {
    if (isSaving) return '#30D158';
    if (isIncome) return '#4A99E9';
    switch ((item.categoryName || '').toLowerCase()) {
      case 'food':
        return '#F3A85B';
      case 'drink':
      case 'coffee':
        return '#ED6C6C';
      case 'transport':
        return '#4A99E9';
      case 'groceries':
        return '#30D158';
      case 'bills':
      case 'shopping':
      case 'party':
        return '#EC668C';
      case 'fun':
      case 'team':
        return '#8B5CF6';
      default:
        return '#F3A85B';
    }
  };

  const badgeColor = getCategoryColor();
  const badgeBg = hexToRgba(badgeColor, isDark ? 0.18 : 0.12);

  const formattedMain = formatCurrency(item.amount, currency);
  const secondaryFormatted = formatSecondaryVal(item.amount, currency);

  return (
    <div
      className="glass-panel"
      onClick={onPress || (() => setSelectedExpenseForEdit(item))}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '14px 16px',
        marginBottom: '10px',
        borderRadius: '20px',
        cursor: 'pointer',
        transition: 'transform 0.15s cubic-bezier(0.16, 1, 0.3, 1), background-color 0.15s ease',
        border: '1px solid var(--border-glass)',
        backgroundColor: 'var(--bg-card)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1, minWidth: 0 }}>
        <div
          style={{
            width: '44px',
            height: '44px',
            borderRadius: '14px',
            backgroundColor: badgeBg,
            border: `1px solid ${hexToRgba(badgeColor, isDark ? 0.25 : 0.18)}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: badgeColor,
            flexShrink: 0,
          }}
        >
          {isSaving ? (
            <PiggyBank size={20} color={badgeColor} />
          ) : (
            <CategoryIconRenderer icon={item.categoryIcon || 'receipt-outline'} size={20} color={badgeColor} />
          )}
        </div>

        {/* Clean Info Column */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <h4
            style={{
              fontSize: '15px',
              fontWeight: 700,
              letterSpacing: '-0.2px',
              margin: '0 0 3px 0',
              color: 'var(--text-primary)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              lineHeight: '1.25',
            }}
          >
            {item.title || item.categoryName}
          </h4>
          <div
            style={{
              fontSize: '12px',
              color: 'var(--text-muted)',
              fontWeight: 600,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span>{item.paymentMethod || 'Cash'} • {formatDateStr(item.date)}</span>
            {item.paidBy && (
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  padding: '1px 6px',
                  borderRadius: '6px',
                  backgroundColor: 'var(--pill-bg)',
                  border: '1px solid var(--border-glass)',
                  color: 'var(--text-primary)',
                }}
              >
                {item.paidBy}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right Price Column matching user screenshot */}
      <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0, paddingLeft: '12px' }}>
        <div style={{ textAlign: 'right' }}>
          <div
            className="tabular-nums"
            style={{
              fontSize: '16px',
              fontWeight: 800,
              letterSpacing: '-0.3px',
              color: isSaving || isIncome ? '#30D158' : '#FF5B5B',
            }}
          >
            {isSaving
              ? `+${formattedMain}`
              : isIncome
              ? `+${formattedMain}`
              : `-${formattedMain}`}
          </div>
          <div
            style={{
              fontSize: '11px',
              color: 'var(--text-secondary)',
              marginTop: '2px',
              fontWeight: 500,
            }}
          >
            {secondaryFormatted}
          </div>
        </div>
      </div>
    </div>
  );
};
