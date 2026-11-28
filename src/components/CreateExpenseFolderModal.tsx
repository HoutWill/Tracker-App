import React, { useState } from 'react';
import { useExpenses } from '../context/ExpenseContext';
import { getTodayDateString } from '../services/storageService';
import { X, Check, Plane, Users, PartyPopper, FolderPlus } from 'lucide-react';

export const CreateExpenseFolderModal: React.FC = () => {
  const { isCreateExpenseFolderOpen, setIsCreateExpenseFolderOpen, addTrip, currency } = useExpenses();

  const [name, setName] = useState('Travel');
  const [category, setCategory] = useState('Travel');
  const [budget, setBudget] = useState('300');
  const [daysCount, setDaysCount] = useState<number>(3);
  const [startDate, setStartDate] = useState(getTodayDateString());
  const [membersInput, setMembersInput] = useState<string>('');
  const [members, setMembers] = useState<string[]>([]);

  if (!isCreateExpenseFolderOpen) return null;

  const calculateEndDate = (startStr: string, days: number): string => {
    const [y, m, d] = startStr.split('-').map(Number);
    const dateObj = new Date(Date.UTC(y, m - 1, d + Math.max(0, days - 1), 12, 0, 0));
    return getTodayDateString(dateObj);
  };

  const handleTemplateSelect = (templateName: string, iconCategory: string, defaultBudget: number, defaultDays: number) => {
    setName(templateName);
    setCategory(iconCategory);
    setBudget(defaultBudget.toString());
    setDaysCount(defaultDays);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numBudget = parseFloat(budget);
    const cleanName = name.trim().slice(0, 100);
    if (!cleanName || isNaN(numBudget) || numBudget <= 0 || numBudget > 1000000000) {
      alert('Invalid');
      return;
    }

    const safeStartDate = startDate && /^\d{4}-\d{2}-\d{2}$/.test(startDate) ? startDate : getTodayDateString();
    const computedEnd = calculateEndDate(safeStartDate, Math.max(1, Math.min(daysCount, 365)));

    addTrip({
      name: cleanName,
      category: category,
      budget: numBudget,
      currency: currency,
      startDate: safeStartDate,
      endDate: computedEnd,
      status: 'Active',
      type: 'EXPENSE',
      members: members.length > 0 ? members : undefined,
    });

    setMembers([]);
    setMembersInput('');
    setIsCreateExpenseFolderOpen(false);
  };

  const templates = [
    { label: 'Travel', icon: Plane, cat: 'Travel', defaultB: 300, days: 3 },
    { label: 'Team', icon: Users, cat: 'Team', defaultB: 150, days: 2 },
    { label: 'Party', icon: PartyPopper, cat: 'Party', defaultB: 100, days: 1 },
  ];

  return (
    <div className="modal-sheet-overlay" onClick={() => setIsCreateExpenseFolderOpen(false)}>
      <form
        className="modal-sheet-content"
        onSubmit={handleSubmit}
        onClick={e => e.stopPropagation()}
        style={{ borderColor: 'rgba(46, 170, 220, 0.4)' }}
      >
        {/* iOS Drag Handle */}
        <div className="modal-sheet-handle" />
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '12px',
                backgroundColor: 'rgba(46, 170, 220, 0.15)',
                border: '1px solid rgba(46, 170, 220, 0.35)',
                color: 'var(--accent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <FolderPlus size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: 800 }}>Folder</h3>
              <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Organizer</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsCreateExpenseFolderOpen(false)}
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Templates Selector */}
        <div>
          <label style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Templates
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginTop: '4px' }}>
            {templates.map(t => {
              const isActive = category === t.cat;
              const Icon = t.icon;
              return (
                <button
                  key={t.label}
                  type="button"
                  onClick={() => handleTemplateSelect(t.label, t.cat, t.defaultB, t.days)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    padding: '8px',
                    borderRadius: '10px',
                    border: isActive ? '1px solid var(--accent)' : '1px solid var(--border-glass)',
                    backgroundColor: isActive ? 'rgba(46, 170, 220, 0.18)' : 'rgba(255, 255, 255, 0.05)',
                    color: isActive ? 'var(--accent)' : 'var(--text-primary)',
                    fontSize: '12px',
                    fontWeight: isActive ? 800 : 600,
                    cursor: 'pointer',
                  }}
                >
                  <Icon size={14} />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Folder Title Input */}
        <div>
          <label style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Title
          </label>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="e.g. Travel, SiemReap, Party"
            style={{
              width: '100%',
              height: '42px',
              padding: '0 12px',
              borderRadius: '10px',
              border: '1px solid var(--border-glass)',
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              color: 'var(--text-primary)',
              fontSize: '14px',
              fontWeight: 700,
              marginTop: '4px',
              outline: 'none',
            }}
          />
        </div>

        {/* Trip Duration Days Selector (Direct Input + Quick Pills) */}
        <div>
          <label style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Duration (Days)
          </label>
          <div style={{ display: 'flex', gap: '6px', marginTop: '4px', alignItems: 'center' }}>
            <input
              type="number"
              min={1}
              max={365}
              value={daysCount}
              onChange={e => setDaysCount(Math.max(1, parseInt(e.target.value) || 1))}
              style={{
                width: '75px',
                height: '38px',
                padding: '0 8px',
                borderRadius: '10px',
                border: '1px solid var(--accent)',
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                color: 'var(--text-primary)',
                fontSize: '14px',
                fontWeight: 800,
                textAlign: 'center',
                outline: 'none',
              }}
            />
            <div style={{ display: 'flex', gap: '4px', flex: 1, overflowX: 'auto' }}>
              {[1, 3, 7, 14, 30].map(d => {
                const isActive = daysCount === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDaysCount(d)}
                    style={{
                      flex: 1,
                      padding: '8px 0',
                      borderRadius: '8px',
                      border: isActive ? '1px solid var(--accent)' : '1px solid var(--border-glass)',
                      backgroundColor: isActive ? 'var(--accent)' : 'rgba(255, 255, 255, 0.05)',
                      color: isActive ? '#FFF' : 'var(--text-secondary)',
                      fontSize: '11px',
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
        </div>

        {/* Trip Budget Input */}
        <div>
          <label style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Budget ({currency})
          </label>
          <input
            type="number"
            step="0.01"
            value={budget}
            onChange={e => setBudget(e.target.value)}
            style={{
              width: '100%',
              height: '42px',
              padding: '0 12px',
              borderRadius: '10px',
              border: '1px solid var(--border-glass)',
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              color: 'var(--text-primary)',
              fontSize: '14px',
              fontWeight: 700,
              marginTop: '4px',
              outline: 'none',
            }}
          />
        </div>

        {/* Start Date Input */}
        <div>
          <label style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Start Date
          </label>
          <input
            type="date"
            value={startDate}
            onChange={e => setStartDate(e.target.value)}
            style={{
              width: '100%',
              height: '40px',
              padding: '0 12px',
              borderRadius: '10px',
              border: '1px solid var(--border-glass)',
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              color: 'var(--text-primary)',
              fontSize: '13px',
              marginTop: '4px',
              outline: 'none',
            }}
          />
        </div>

        {/* Optional Group Members (Friends / Family) */}
        <div>
          <label style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Members
          </label>
          <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
            <input
              type="text"
              value={membersInput}
              onChange={e => setMembersInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  const clean = membersInput.trim().slice(0, 30);
                  if (clean && !members.includes(clean)) {
                    setMembers(prev => [...prev, clean]);
                  }
                  setMembersInput('');
                }
              }}
              placeholder="Name"
              style={{
                flex: 1,
                height: '38px',
                padding: '0 12px',
                borderRadius: '10px',
                border: '1px solid var(--border-glass)',
                backgroundColor: 'var(--pill-bg)',
                color: 'var(--text-primary)',
                fontSize: '13px',
                outline: 'none',
              }}
            />
            <button
              type="button"
              onClick={() => {
                const clean = membersInput.trim().slice(0, 30);
                if (clean && !members.includes(clean)) {
                  setMembers(prev => [...prev, clean]);
                }
                setMembersInput('');
              }}
              style={{
                padding: '0 14px',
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
                    padding: '4px 8px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--pill-bg)',
                    border: '1px solid var(--border-glass)',
                    fontSize: '11px',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                  }}
                >
                  {m}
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

        {/* Confirm Create Button */}
        <button
          type="submit"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            padding: '12px',
            borderRadius: '12px',
            border: 'none',
            backgroundColor: 'var(--accent)',
            color: '#FFF',
            fontWeight: 800,
            fontSize: '14px',
            cursor: 'pointer',
            marginTop: '6px',
          }}
        >
          <Check size={18} />
          Create
        </button>
      </form>
    </div>
  );
};
