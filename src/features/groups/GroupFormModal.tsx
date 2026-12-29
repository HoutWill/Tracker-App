import React, { useState, useEffect } from 'react';
import { CurrencyCode } from '../../types';
import { getTodayDateString } from '../../services/storageService';
import { CategoryIconRenderer } from '../../components/CategoryIconRenderer';
import {
  EXPENSE_TEMPLATES,
  PASTEL_PALETTE,
  computeEndDate,
  daysBetween,
} from '../folders/folderUtils';
import { GroupRecord } from './groupStore';
import { X, Check, Trash2, Layers, Edit3 } from 'lucide-react';

interface GroupFormModalProps {
  isOpen: boolean;
  editingGroup: GroupRecord | null;
  defaultCurrency: CurrencyCode;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    name: string;
    category: string;
    budget: number;
    currency: CurrencyCode;
    startDate: string;
    endDate: string;
    color: string;
    members: string[];
  }) => void;
  onDelete?: (id: string) => void;
}

export const GroupFormModal: React.FC<GroupFormModalProps> = ({
  isOpen,
  editingGroup,
  defaultCurrency,
  onClose,
  onSave,
  onDelete,
}) => {
  const isEdit = Boolean(editingGroup);
  const [name, setName] = useState('Travel');
  const [category, setCategory] = useState('Travel');
  const [budget, setBudget] = useState('300');
  const [daysCount, setDaysCount] = useState<number>(3);
  const [startDate, setStartDate] = useState(getTodayDateString());
  const [color, setColor] = useState<string>(PASTEL_PALETTE[0].hex);
  const [membersInput, setMembersInput] = useState('');
  const [members, setMembers] = useState<string[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingGroup) {
      setName(editingGroup.name);
      setCategory(editingGroup.category || 'Travel');
      setBudget(String(editingGroup.budget || 100));
      setStartDate(editingGroup.startDate || getTodayDateString());
      setDaysCount(daysBetween(editingGroup.startDate, editingGroup.endDate));
      setColor(editingGroup.color || PASTEL_PALETTE[0].hex);
      setMembers(editingGroup.members || []);
    } else {
      const def = EXPENSE_TEMPLATES[0];
      setName(def.label);
      setCategory(def.category);
      setBudget(String(def.defaultBudget));
      setDaysCount(def.days);
      setStartDate(getTodayDateString());
      setColor(def.color);
      setMembers([]);
    }
    setMembersInput('');
  }, [isOpen, editingGroup]);

  if (!isOpen) return null;

  const handleAddMember = () => {
    const clean = membersInput.trim().slice(0, 30);
    if (clean && !members.includes(clean)) {
      setMembers(prev => [...prev, clean]);
    }
    setMembersInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numBudget = parseFloat(budget);
    const cleanName = name.trim().slice(0, 50);
    if (!cleanName || isNaN(numBudget) || !isFinite(numBudget) || numBudget <= 0) {
      setError('Invalid');
      return;
    }

    const safeStart = startDate && /^\d{4}-\d{2}-\d{2}$/.test(startDate) ? startDate : getTodayDateString();
    const endDate = computeEndDate(safeStart, Math.max(1, Math.min(daysCount || 1, 365)));

    onSave({
      id: editingGroup?.id,
      name: cleanName,
      category,
      budget: numBudget,
      currency: editingGroup?.currency || defaultCurrency,
      startDate: safeStart,
      endDate,
      color,
      members,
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
        onSubmit={handleSubmit}
        onClick={e => e.stopPropagation()}
        style={{ gap: '14px' }}
      >
        <div className="modal-sheet-handle" />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: `${color}24`,
                color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {isEdit ? <Edit3 size={18} /> : <Layers size={18} />}
            </div>
            <h3 style={{ fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
              {isEdit ? 'Edit' : 'Group'}
            </h3>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {isEdit && editingGroup && onDelete && (
              <button
                type="button"
                onClick={() => {
                  onDelete(editingGroup.id);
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

        {/* Templates */}
        <div>
          <label style={labelStyle}>Templates</label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
            {EXPENSE_TEMPLATES.map(t => {
              const active = category.toLowerCase() === t.category.toLowerCase();
              return (
                <button
                  key={t.category}
                  type="button"
                  onClick={() => {
                    setCategory(t.category);
                    if (!isEdit) {
                      setName(t.label);
                      setBudget(String(t.defaultBudget));
                      setDaysCount(t.days);
                      setColor(t.color);
                    }
                  }}
                  style={{
                    height: '38px',
                    borderRadius: '10px',
                    border: active ? `1.5px solid ${color}` : '1px solid var(--border-glass)',
                    backgroundColor: active ? `${color}24` : 'var(--pill-bg)',
                    color: active ? color : 'var(--text-primary)',
                    fontSize: '12px',
                    fontWeight: active ? 800 : 600,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                  }}
                >
                  <CategoryIconRenderer icon={t.category.toLowerCase()} size={14} color={active ? color : undefined} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Title */}
        <div>
          <label style={labelStyle}>Title</label>
          <input type="text" value={name} onChange={e => setName(e.target.value)} maxLength={50} placeholder="Travel" style={inputStyle} />
        </div>

        {/* Color */}
        <div>
          <label style={labelStyle}>Color</label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '8px' }}>
            {PASTEL_PALETTE.map(sw => {
              const active = color.toLowerCase() === sw.hex.toLowerCase();
              return (
                <button
                  key={sw.id}
                  type="button"
                  onClick={() => setColor(sw.hex)}
                  aria-label={sw.label}
                  style={{
                    height: '32px',
                    borderRadius: '10px',
                    backgroundColor: sw.hex,
                    border: active ? '2px solid #FFFFFF' : '1px solid rgba(255,255,255,0.12)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#FFFFFF',
                    cursor: 'pointer',
                  }}
                >
                  {active && <Check size={14} strokeWidth={3} />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Budget + Start */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div>
            <label style={labelStyle}>Budget</label>
            <input type="number" step="0.01" value={budget} onChange={e => setBudget(e.target.value)} className="tabular-nums" style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Start</label>
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} style={{ ...inputStyle, fontSize: '13px' }} />
          </div>
        </div>

        {/* Days */}
        <div>
          <label style={labelStyle}>Days</label>
          <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
            <input
              type="number"
              min={1}
              max={365}
              value={daysCount}
              onChange={e => setDaysCount(Math.max(1, parseInt(e.target.value, 10) || 1))}
              className="tabular-nums"
              style={{ ...inputStyle, width: '68px', textAlign: 'center', height: '38px' }}
            />
            {[1, 3, 7, 14, 30].map(d => {
              const active = daysCount === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDaysCount(d)}
                  style={{
                    flex: 1,
                    height: '38px',
                    borderRadius: '10px',
                    border: active ? `1.5px solid ${color}` : '1px solid var(--border-glass)',
                    backgroundColor: active ? color : 'var(--pill-bg)',
                    color: active ? '#FFFFFF' : 'var(--text-secondary)',
                    fontSize: '12px',
                    fontWeight: active ? 800 : 600,
                    cursor: 'pointer',
                  }}
                >
                  {d}d
                </button>
              );
            })}
          </div>
        </div>

        {/* Members */}
        <div>
          <label style={labelStyle}>Members</label>
          <div style={{ display: 'flex', gap: '6px' }}>
            <input
              type="text"
              value={membersInput}
              onChange={e => setMembersInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddMember();
                }
              }}
              placeholder="Name"
              style={{ ...inputStyle, flex: 1, height: '38px', fontWeight: 600 }}
            />
            <button
              type="button"
              onClick={handleAddMember}
              style={{
                padding: '0 14px',
                height: '38px',
                borderRadius: '10px',
                border: '1px solid var(--border-glass)',
                backgroundColor: 'var(--pill-bg)',
                color: 'var(--text-primary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Add
            </button>
          </div>
          {members.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' }}>
              {members.map(m => (
                <span
                  key={m}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '4px 9px',
                    borderRadius: '10px',
                    backgroundColor: 'var(--pill-bg)',
                    border: '1px solid var(--border-glass)',
                    fontSize: '12px',
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                  }}
                >
                  <span>{m}</span>
                  <button
                    type="button"
                    onClick={() => setMembers(prev => prev.filter(x => x !== m))}
                    style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0, display: 'flex' }}
                  >
                    <X size={11} />
                  </button>
                </span>
              ))}
            </div>
          )}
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
            backgroundColor: color,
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
          <Check size={18} />
          <span>{isEdit ? 'Save' : 'Create'}</span>
        </button>
      </form>
    </div>
  );
};
