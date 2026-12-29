import React, { useState, useEffect } from 'react';
import { CurrencyCode } from '../../types';
import { getTodayDateString } from '../../services/storageService';
import { CategoryIconRenderer } from '../../components/CategoryIconRenderer';
import { GroupExpenseRecord, GroupRecord } from './groupStore';
import { X, Plus, Check, Trash2, Users, Lock } from 'lucide-react';

interface AddGroupExpenseModalProps {
  isOpen: boolean;
  groups: GroupRecord[];
  defaultGroupId?: string | null;
  defaultCurrency: CurrencyCode;
  currentMember?: string;
  editingExpense?: GroupExpenseRecord | null;
  initialTitle?: string;
  initialCategory?: string;
  onClose: () => void;
  onSubmit: (payload: {
    id?: string;
    groupId: string;
    title: string;
    amount: number;
    currency: CurrencyCode;
    category: string;
    paidBy?: string;
    date: string;
    notes?: string;
  }) => void;
  onDelete?: (id: string) => void;
}

const GROUP_CATEGORIES = ['Food', 'Drink', 'Transport', 'Travel', 'Party', 'Bills', 'Shopping', 'Fun'];

export const AddGroupExpenseModal: React.FC<AddGroupExpenseModalProps> = ({
  isOpen,
  groups,
  defaultGroupId,
  defaultCurrency,
  currentMember,
  editingExpense = null,
  initialTitle = '',
  initialCategory = 'Food',
  onClose,
  onSubmit,
  onDelete,
}) => {
  const isEdit = Boolean(editingExpense);
  const [groupId, setGroupId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(defaultCurrency);
  const [category, setCategory] = useState('Food');
  const [paidBy, setPaidBy] = useState<string | undefined>(undefined);
  const [date, setDate] = useState(getTodayDateString());
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingExpense) {
      setGroupId(editingExpense.groupId);
      setTitle(editingExpense.title);
      setAmount(String(editingExpense.amount));
      setCurrency(editingExpense.currency || defaultCurrency);
      setCategory(editingExpense.category || 'Food');
      setPaidBy(editingExpense.paidBy);
      setDate(editingExpense.date || getTodayDateString());
      return;
    }
    const initialId =
      defaultGroupId && groups.some(g => g.id === defaultGroupId)
        ? defaultGroupId
        : groups[0]?.id || '';
    setGroupId(initialId);
    const active = groups.find(g => g.id === initialId);
    const resolvedPayer =
      currentMember && active?.members?.includes(currentMember)
        ? currentMember
        : active?.members?.[0] || undefined;
    setPaidBy(resolvedPayer);
    setCurrency(active?.currency || defaultCurrency);
    setTitle(initialTitle);
    setCategory(initialCategory || 'Food');
    setAmount('');
    setDate(getTodayDateString());
  }, [isOpen, defaultGroupId, groups, defaultCurrency, currentMember, editingExpense, initialTitle, initialCategory]);

  if (!isOpen) return null;

  const selectedGroup = groups.find(g => g.id === groupId) || null;
  const accent = selectedGroup?.color || '#4A99E9';

  const handleSelectGroup = (g: GroupRecord) => {
    setGroupId(g.id);
    const resolvedPayer =
      currentMember && g.members.includes(currentMember)
        ? currentMember
        : g.members?.[0] || undefined;
    setPaidBy(resolvedPayer);
    setCurrency(g.currency || defaultCurrency);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    const cleanTitle = title.trim();
    if (!groupId || !cleanTitle || isNaN(num) || !isFinite(num) || num <= 0) {
      setError('Invalid');
      return;
    }

    onSubmit({
      id: editingExpense?.id,
      groupId,
      title: cleanTitle,
      amount: num,
      currency,
      category,
      paidBy,
      date: date || getTodayDateString(),
    });
    onClose();
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '10px',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    color: 'var(--text-muted)',
    marginBottom: '6px',
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    height: '42px',
    padding: '0 12px',
    borderRadius: '12px',
    border: '1px solid var(--border-glass)',
    backgroundColor: 'var(--pill-bg)',
    color: 'var(--text-primary)',
    fontSize: '14px',
    fontWeight: 700,
    outline: 'none',
    boxSizing: 'border-box',
  };

  return (
    <div className="modal-sheet-overlay" style={{ zIndex: 170 }} onClick={onClose}>
      <form
        className="modal-sheet-content"
        onSubmit={handleFormSubmit}
        onClick={e => e.stopPropagation()}
        style={{ gap: '14px' }}
      >
        <div className="modal-sheet-handle" />

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: `${accent}24`,
                color: accent,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Users size={18} />
            </div>
            <h3 style={{ fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
              {isEdit ? 'Edit' : 'Expense'}
            </h3>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {isEdit && editingExpense && onDelete && (
              <button
                type="button"
                onClick={() => {
                  onDelete(editingExpense.id);
                  onClose();
                }}
                aria-label="Delete"
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '10px',
                  border: '1px solid rgba(237, 108, 108, 0.3)',
                  backgroundColor: 'rgba(237, 108, 108, 0.14)',
                  color: '#ED6C6C',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <Trash2 size={15} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '10px',
                border: '1px solid var(--border-glass)',
                backgroundColor: 'var(--pill-bg)',
                color: 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Easy Group Picker */}
        <div>
          <label style={labelStyle}>Group</label>
          <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '2px', scrollbarWidth: 'none' }}>
            {groups.map(g => {
              const active = g.id === groupId;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => handleSelectGroup(g)}
                  style={{
                    flex: '0 0 auto',
                    height: '36px',
                    padding: '0 12px',
                    borderRadius: '10px',
                    border: active ? `1.5px solid ${g.color}` : '1px solid var(--border-glass)',
                    backgroundColor: active ? `${g.color}24` : 'var(--pill-bg)',
                    color: active ? g.color : 'var(--text-primary)',
                    fontSize: '12px',
                    fontWeight: active ? 800 : 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <CategoryIconRenderer icon={(g.category || 'travel').toLowerCase()} size={13} color={active ? g.color : undefined} />
                  <span>{g.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Title */}
        <div>
          <label style={labelStyle}>Title</label>
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="Hotel, Fuel, Food"
            required
            style={inputStyle}
          />
        </div>

        {/* Amount + Currency */}
        <div>
          <label style={labelStyle}>Amount</label>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input
              type="number"
              step="0.01"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="0.00"
              required
              className="tabular-nums"
              style={{ ...inputStyle, flex: 1, fontSize: '18px' }}
            />
            <button
              type="button"
              onClick={() => setCurrency(c => (c === 'USD' ? 'KHR' : 'USD'))}
              style={{
                width: '74px',
                height: '42px',
                borderRadius: '12px',
                border: '1px solid var(--border-glass)',
                backgroundColor: 'var(--pill-bg)',
                color: accent,
                fontSize: '13px',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              {currency}
            </button>
          </div>
        </div>

        {/* Paid By Member (locked to active member / original owner) */}
        {selectedGroup && selectedGroup.members.length > 0 && paidBy && (
          <div>
            <label style={labelStyle}>Member</label>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                height: '36px',
                padding: '0 12px',
                borderRadius: '10px',
                border: `1.5px solid ${accent}`,
                backgroundColor: `${accent}20`,
                color: accent,
                fontSize: '12px',
                fontWeight: 800,
              }}
            >
              <Lock size={12} />
              <span>{paidBy}</span>
            </div>
          </div>
        )}

        {/* Category */}
        <div>
          <label style={labelStyle}>Category</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {GROUP_CATEGORIES.map(cat => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  style={{
                    height: '32px',
                    padding: '0 10px',
                    borderRadius: '10px',
                    border: active ? `1.5px solid ${accent}` : '1px solid var(--border-glass)',
                    backgroundColor: active ? `${accent}24` : 'var(--pill-bg)',
                    color: active ? accent : 'var(--text-secondary)',
                    fontSize: '12px',
                    fontWeight: active ? 800 : 600,
                    cursor: 'pointer',
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Date */}
        <div>
          <label style={labelStyle}>Date</label>
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            style={{ ...inputStyle, fontSize: '13px' }}
          />
        </div>

        {error && (
          <div style={{ fontSize: '12px', color: '#ED6C6C', fontWeight: 700, textAlign: 'center' }}>
            {error}
          </div>
        )}

        <button
          type="submit"
          style={{
            height: '46px',
            borderRadius: '12px',
            border: 'none',
            backgroundColor: accent,
            color: '#FFFFFF',
            fontSize: '15px',
            fontWeight: 800,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            cursor: 'pointer',
            marginTop: '4px',
          }}
        >
          {isEdit ? <Check size={18} /> : <Plus size={18} />}
          <span>{isEdit ? 'Save' : 'Add'}</span>
        </button>
      </form>
    </div>
  );
};
