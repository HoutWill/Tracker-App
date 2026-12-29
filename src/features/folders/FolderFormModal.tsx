import React, { useState, useEffect } from 'react';
import { useExpenses } from '../../context/ExpenseContext';
import { useTheme, hexToRgba } from '../../context/ThemeContext';
import { getTodayDateString } from '../../services/storageService';
import { CategoryIconRenderer } from '../../components/CategoryIconRenderer';
import {
  EXPENSE_TEMPLATES,
  SAVING_TEMPLATES,
  PASTEL_PALETTE,
  computeEndDate,
  daysBetween,
  getFolderType,
} from './folderUtils';
import { X, Check, Trash2, FolderPlus, Edit3 } from 'lucide-react';

export const FolderFormModal: React.FC = () => {
  const { isDark } = useTheme();
  const {
    isCreateTripOpen,
    setIsCreateTripOpen,
    isCreateExpenseFolderOpen,
    setIsCreateExpenseFolderOpen,
    isCreateSavingFolderOpen,
    setIsCreateSavingFolderOpen,
    selectedTripForEdit,
    setSelectedTripForEdit,
    addTrip,
    updateTrip,
    deleteTrip,
    currency,
  } = useExpenses();

  const isEditMode = Boolean(selectedTripForEdit);
  const isOpen = isEditMode || isCreateTripOpen || isCreateExpenseFolderOpen || isCreateSavingFolderOpen;

  const modeType: 'EXPENSE' | 'SAVING' = isEditMode
    ? getFolderType(selectedTripForEdit!)
    : isCreateSavingFolderOpen
      ? 'SAVING'
      : 'EXPENSE';

  const isSaving = modeType === 'SAVING';
  const templates = isSaving ? SAVING_TEMPLATES : EXPENSE_TEMPLATES;

  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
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
    if (isEditMode && selectedTripForEdit) {
      setName(selectedTripForEdit.name);
      setCategory(selectedTripForEdit.category || templates[0].category);
      setBudget(String(selectedTripForEdit.budget || 100));
      setStartDate(selectedTripForEdit.startDate || getTodayDateString());
      setDaysCount(daysBetween(selectedTripForEdit.startDate, selectedTripForEdit.endDate));
      setColor(selectedTripForEdit.color || PASTEL_PALETTE[0].hex);
      setMembers(selectedTripForEdit.members || []);
      setMembersInput('');
    } else {
      const def = templates[0];
      setName(def.label);
      setCategory(def.category);
      setBudget(String(def.defaultBudget));
      setDaysCount(def.days);
      setStartDate(getTodayDateString());
      setColor(def.color);
      setMembers([]);
      setMembersInput('');
    }
  }, [isOpen, isEditMode, selectedTripForEdit, modeType]);

  if (!isOpen) return null;

  const closeModal = () => {
    setIsCreateTripOpen(false);
    setIsCreateExpenseFolderOpen(false);
    setIsCreateSavingFolderOpen(false);
    setSelectedTripForEdit(null);
  };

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
    if (!cleanName || isNaN(numBudget) || !isFinite(numBudget) || numBudget <= 0 || numBudget > 1000000000) {
      setError('Invalid');
      return;
    }

    const safeStart = startDate && /^\d{4}-\d{2}-\d{2}$/.test(startDate) ? startDate : getTodayDateString();
    const safeDays = Math.max(1, Math.min(daysCount || 1, 365));
    const endDate = computeEndDate(safeStart, safeDays);

    if (isEditMode && selectedTripForEdit) {
      updateTrip(selectedTripForEdit.id, {
        name: cleanName,
        category: category || templates[0].category,
        budget: numBudget,
        startDate: safeStart,
        endDate,
        type: modeType,
        color,
        members: members.length > 0 ? members : undefined,
      });
    } else {
      addTrip({
        name: cleanName,
        category: category || templates[0].category,
        budget: numBudget,
        currency,
        startDate: safeStart,
        endDate,
        status: 'Active',
        type: modeType,
        color,
        members: members.length > 0 ? members : undefined,
      });
    }

    closeModal();
  };

  const handleDelete = () => {
    if (!selectedTripForEdit) return;
    deleteTrip(selectedTripForEdit.id);
    closeModal();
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

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '10px',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    color: 'var(--text-muted)',
    marginBottom: '6px',
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        zIndex: 120,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
      }}
      onClick={closeModal}
    >
      <form
        onSubmit={handleSubmit}
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '460px',
          maxHeight: '88vh',
          overflowY: 'auto',
          backgroundColor: 'var(--bg-card)',
          borderTopLeftRadius: '24px',
          borderTopRightRadius: '24px',
          border: '1px solid var(--border-glass)',
          borderBottom: 'none',
          padding: '12px 18px 28px 18px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            width: '36px',
            height: '4px',
            borderRadius: '2px',
            backgroundColor: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.15)',
            margin: '0 auto 2px auto',
          }}
        />

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: hexToRgba(color, 0.16),
                border: `1px solid ${hexToRgba(color, 0.3)}`,
                color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {isEditMode ? <Edit3 size={18} /> : <FolderPlus size={18} />}
            </div>
            <h3 style={{ fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
              {isEditMode ? 'Edit' : isSaving ? 'Vault' : 'Folder'}
            </h3>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {isEditMode && (
              <button
                type="button"
                onClick={handleDelete}
                aria-label="Delete"
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(237, 108, 108, 0.14)',
                  border: '1px solid rgba(237, 108, 108, 0.3)',
                  color: '#ED6C6C',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Trash2 size={15} />
              </button>
            )}
            <button
              type="button"
              onClick={closeModal}
              aria-label="Close"
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '10px',
                backgroundColor: 'var(--pill-bg)',
                border: '1px solid var(--border-glass)',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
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
            {templates.map(t => {
              const isActive = category.toLowerCase() === t.category.toLowerCase();
              return (
                <button
                  key={t.category}
                  type="button"
                  onClick={() => {
                    setCategory(t.category);
                    if (!isEditMode) {
                      setName(t.label);
                      setBudget(String(t.defaultBudget));
                      setDaysCount(t.days);
                      setColor(t.color);
                    }
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    height: '38px',
                    borderRadius: '10px',
                    border: isActive ? `1.5px solid ${color}` : '1px solid var(--border-glass)',
                    backgroundColor: isActive ? hexToRgba(color, 0.16) : 'var(--pill-bg)',
                    color: isActive ? color : 'var(--text-primary)',
                    fontSize: '12px',
                    fontWeight: isActive ? 800 : 600,
                    cursor: 'pointer',
                  }}
                >
                  <CategoryIconRenderer icon={t.category.toLowerCase()} size={14} color={isActive ? color : undefined} />
                  <span>{t.label}</span>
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
            value={name}
            onChange={e => setName(e.target.value)}
            maxLength={50}
            placeholder={isSaving ? 'House' : 'Travel'}
            style={inputStyle}
          />
        </div>

        {/* Color */}
        <div>
          <label style={labelStyle}>Color</label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '8px' }}>
            {PASTEL_PALETTE.map(sw => {
              const isSelected = color.toLowerCase() === sw.hex.toLowerCase();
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
                    border: isSelected ? '2px solid #FFFFFF' : '1px solid rgba(255,255,255,0.12)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#FFFFFF',
                  }}
                >
                  {isSelected && <Check size={14} strokeWidth={3} />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Budget / Target + Start */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div>
            <label style={labelStyle}>{isSaving ? 'Target' : 'Budget'}</label>
            <input
              type="number"
              step="0.01"
              value={budget}
              onChange={e => setBudget(e.target.value)}
              className="tabular-nums"
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>Start</label>
            <input
              type="date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
              style={{ ...inputStyle, fontSize: '13px' }}
            />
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
              const isActive = daysCount === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDaysCount(d)}
                  style={{
                    flex: 1,
                    height: '38px',
                    borderRadius: '10px',
                    border: isActive ? `1.5px solid ${color}` : '1px solid var(--border-glass)',
                    backgroundColor: isActive ? color : 'var(--pill-bg)',
                    color: isActive ? '#FFFFFF' : 'var(--text-secondary)',
                    fontSize: '12px',
                    fontWeight: isActive ? 800 : 600,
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
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      padding: 0,
                      display: 'flex',
                    }}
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
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            height: '46px',
            borderRadius: '12px',
            border: 'none',
            backgroundColor: color,
            color: '#FFFFFF',
            fontWeight: 800,
            fontSize: '15px',
            cursor: 'pointer',
            marginTop: '4px',
          }}
        >
          <Check size={18} />
          <span>{isEditMode ? 'Save' : 'Create'}</span>
        </button>
      </form>
    </div>
  );
};
