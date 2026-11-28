import React, { useState, useEffect, useRef } from 'react';
import { Utensils, Coffee, Car, Receipt, ShoppingBag, Layers, Check, Calendar, AlertCircle, LucideIcon } from 'lucide-react';
import { useExpenses } from '../context/ExpenseContext';
import { useTheme } from '../context/ThemeContext';
import { getTodayDateString, KHR_PER_USD } from '../services/storageService';
import { CurrencyCode } from '../types';

interface QuickLogCategory {
  id: string;
  name: string;
  icon: LucideIcon;
  color: string;
}

const CATEGORIES: QuickLogCategory[] = [
  { id: 'cat-food', name: 'Food', icon: Utensils, color: '#F3A85B' },
  { id: 'cat-drink', name: 'Drink', icon: Coffee, color: '#4A99E9' },
  { id: 'cat-transport', name: 'Transport', icon: Car, color: '#6C7B8A' },
  { id: 'cat-bills', name: 'Bills', icon: Receipt, color: '#ED6C6C' },
  { id: 'cat-shopping', name: 'Shopping', icon: ShoppingBag, color: '#EC668C' },
  { id: 'cat-fun', name: 'Other', icon: Layers, color: '#48484A' },
];

interface QuickLogSheetProps {
  isOpen: boolean;
  onClose: () => void;
  initialDate?: string;
}

export const QuickLogSheet: React.FC<QuickLogSheetProps> = ({ isOpen, onClose, initialDate }) => {
  const { addExpense, currency: globalCurrency } = useExpenses();
  const { isDark } = useTheme();
  const [amount, setAmount] = useState<string>('');
  const [currency, setCurrency] = useState<CurrencyCode>(globalCurrency || 'USD');
  const [selectedCatId, setSelectedCatId] = useState<string>('cat-food');
  const [notes, setNotes] = useState<string>('');
  const [date, setDate] = useState<string>(() => getTodayDateString());
  const [showDatePicker, setShowDatePicker] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [hasError, setHasError] = useState<boolean>(false);

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setAmount('');
      setNotes('');
      setDate(initialDate || getTodayDateString());
      setSelectedCatId('cat-food');
      setIsSuccess(false);
      setHasError(false);
      setShowDatePicker(false);
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [isOpen, initialDate]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'Enter' && !e.shiftKey) {
        handleSubmit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, amount, selectedCatId, currency, notes, date]);

  if (!isOpen) return null;

  const handleSubmit = async () => {
    const numericAmount = parseFloat(amount);
    if (!amount || isNaN(numericAmount) || numericAmount <= 0) {
      setHasError(true);
      setTimeout(() => setHasError(false), 600);
      return;
    }

    const selectedCat = CATEGORIES.find(c => c.id === selectedCatId) || CATEGORIES[0];
    const amountInUSD = currency === 'KHR' ? numericAmount / KHR_PER_USD : numericAmount;

    setIsSubmitting(true);
    setIsSuccess(true);

    // Optimistic UI state dispatch
    addExpense({
      title: selectedCat.name,
      amount: amountInUSD,
      currency,
      type: 'EXPENSE',
      categoryId: selectedCat.id,
      categoryName: selectedCat.name,
      categoryIcon: selectedCat.id === 'cat-food' ? 'utensils' :
                    selectedCat.id === 'cat-drink' ? 'coffee' :
                    selectedCat.id === 'cat-transport' ? 'car' :
                    selectedCat.id === 'cat-bills' ? 'zap' :
                    selectedCat.id === 'cat-shopping' ? 'shopping-bag' : 'layers',
      categoryColor: selectedCat.color,
      date,
      paymentMethod: 'Cash',
      notes: notes.trim(),
    });

    setTimeout(() => {
      setIsSubmitting(false);
      setIsSuccess(false);
      onClose();
    }, 220);
  };

  const isToday = date === getTodayDateString();
  const wellBg = isDark ? '#1E1E21' : 'var(--pill-bg)';
  const sheetShadow = isDark ? '0 -10px 40px rgba(0, 0, 0, 0.5)' : '0 -10px 40px rgba(0, 0, 0, 0.12)';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: isDark ? 'rgba(0, 0, 0, 0.65)' : 'rgba(0, 0, 0, 0.38)',
        zIndex: 100,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        padding: 0,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '440px',
          backgroundColor: 'var(--bg-card)',
          borderTopLeftRadius: '24px',
          borderTopRightRadius: '24px',
          border: '1px solid var(--border-glass)',
          borderBottom: 'none',
          padding: '12px 18px 24px 18px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          boxShadow: sheetShadow,
          animation: 'slideUp 0.28s cubic-bezier(0.32, 0.72, 0, 1)',
        }}
      >
        {/* iOS 18 Grabber Handle */}
        <div
          style={{
            width: '36px',
            height: '4px',
            backgroundColor: isDark ? '#48484A' : '#D1D1D6',
            borderRadius: '999px',
            alignSelf: 'center',
            marginBottom: '4px',
          }}
        />

        {/* Header Row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-muted)',
              fontSize: '15px',
              fontWeight: 500,
              cursor: 'pointer',
              padding: '6px 8px',
            }}
          >
            Cancel
          </button>

          <span style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
            Log
          </span>

          <button
            onClick={() => setShowDatePicker(!showDatePicker)}
            style={{
              backgroundColor: isToday ? 'rgba(74, 153, 233, 0.15)' : 'rgba(237, 108, 108, 0.15)',
              border: `1px solid ${isToday ? '#4A99E9' : '#ED6C6C'}`,
              borderRadius: '10px',
              color: isToday ? '#4A99E9' : '#ED6C6C',
              fontSize: '12px',
              fontWeight: 600,
              padding: '4px 9px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              cursor: 'pointer',
            }}
          >
            <Calendar size={12} />
            <span>{isToday ? 'Today' : date}</span>
          </button>
        </div>

        {/* Inline Date Selector */}
        {showDatePicker && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: wellBg,
              borderRadius: '12px',
              border: '1px solid var(--border-glass)',
              padding: '8px 12px',
            }}
          >
            <span style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 500 }}>Date</span>
            <input
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setShowDatePicker(false);
              }}
              style={{
                backgroundColor: 'transparent',
                border: 'none',
                color: 'var(--text-primary)',
                colorScheme: isDark ? 'dark' : 'light',
                fontSize: '14px',
                outline: 'none',
                cursor: 'pointer',
              }}
            />
          </div>
        )}

        {/* Amount Well */}
        <div
          style={{
            backgroundColor: wellBg,
            borderRadius: '12px',
            border: hasError ? '1px solid #ED6C6C' : '1px solid var(--border-glass)',
            padding: '12px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            transition: 'border-color 0.15s ease',
          }}
        >
          {/* Currency Toggle */}
          <div style={{ display: 'flex', gap: '3px', backgroundColor: isDark ? '#2A2A2E' : 'rgba(0, 0, 0, 0.06)', padding: '3px', borderRadius: '10px' }}>
            {(['USD', 'KHR'] as CurrencyCode[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCurrency(c)}
                style={{
                  backgroundColor: currency === c ? '#4A99E9' : 'transparent',
                  color: currency === c ? '#FFFFFF' : 'var(--text-muted)',
                  border: 'none',
                  borderRadius: '7px',
                  padding: '4px 8px',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.12s ease',
                }}
              >
                {c}
              </button>
            ))}
          </div>

          {/* Amount Input */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', flex: 1, gap: '6px' }}>
            <span style={{ fontSize: '28px', fontWeight: 600, color: 'var(--text-muted)' }}>
              {currency === 'USD' ? '$' : '៛'}
            </span>
            <input
              ref={inputRef}
              type="text"
              inputMode="decimal"
              pattern="[0-9]*"
              autoFocus
              placeholder="0.00"
              value={amount}
              onChange={(e) => {
                const val = e.target.value.replace(/[^0-9.]/g, '');
                setAmount(val);
                if (hasError) setHasError(false);
              }}
              style={{
                backgroundColor: 'transparent',
                border: 'none',
                color: 'var(--text-primary)',
                fontSize: '34px',
                fontWeight: 700,
                textAlign: 'right',
                width: '100%',
                maxWidth: '200px',
                outline: 'none',
                fontVariantNumeric: 'tabular-nums',
                letterSpacing: '-0.02em',
              }}
            />
          </div>
        </div>

        {/* Category Bento 3x2 Grid */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
            Category
          </span>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isSelected = selectedCatId === cat.id;

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCatId(cat.id)}
                  style={{
                    backgroundColor: isSelected ? `${cat.color}24` : wellBg,
                    border: `1px solid ${isSelected ? cat.color : 'var(--border-glass)'}`,
                    borderRadius: '12px',
                    padding: '10px 8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '7px',
                    cursor: 'pointer',
                    transition: 'all 0.14s ease',
                    transform: isSelected ? 'scale(1.02)' : 'scale(1)',
                  }}
                >
                  <Icon size={16} color={isSelected ? cat.color : 'var(--text-muted)'} strokeWidth={2.2} />
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: isSelected ? 600 : 500,
                      color: isSelected ? 'var(--text-primary)' : 'var(--text-muted)',
                      letterSpacing: '-0.01em',
                    }}
                  >
                    {cat.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Notes Input Field */}
        <div
          style={{
            backgroundColor: wellBg,
            borderRadius: '12px',
            border: '1px solid var(--border-glass)',
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <input
            type="text"
            placeholder="Notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            style={{
              backgroundColor: 'transparent',
              border: 'none',
              color: 'var(--text-primary)',
              fontSize: '14px',
              width: '100%',
              outline: 'none',
            }}
          />
        </div>

        {/* Error Notification */}
        {hasError && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#ED6C6C', fontSize: '13px', justifyContent: 'center' }}>
            <AlertCircle size={14} />
            <span>Required</span>
          </div>
        )}

        {/* Primary Save Action */}
        <button
          type="button"
          disabled={isSubmitting}
          onClick={handleSubmit}
          style={{
            height: '48px',
            backgroundColor: isSuccess ? '#48484A' : '#4A99E9',
            border: 'none',
            borderRadius: '12px',
            color: '#FFFFFF',
            fontSize: '16px',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            cursor: 'pointer',
            transition: 'background-color 0.14s ease, transform 0.08s ease',
            marginTop: '2px',
          }}
        >
          {isSuccess ? <Check size={20} strokeWidth={2.5} /> : 'Save'}
        </button>
      </div>

      <style>{`
        @keyframes slideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};
