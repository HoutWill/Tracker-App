import React, { useState, useEffect } from 'react';
import { useExpenses } from '../context/ExpenseContext';
import { X, Check, Trash2, Plane, Users, PartyPopper, Edit3, Sparkles, Utensils, Layers, Briefcase, Gift } from 'lucide-react';

export const EditTripModal: React.FC = () => {
  const { selectedTripForEdit, setSelectedTripForEdit, updateTrip, deleteTrip, currency } = useExpenses();

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Travel');
  const [budget, setBudget] = useState('300');
  const [budgetCurrency, setBudgetCurrency] = useState<'USD' | 'KHR'>('USD');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState<'Active' | 'Closed'>('Active');
  const [membersInput, setMembersInput] = useState('');
  const [members, setMembers] = useState<string[]>([]);
  const [editingMemberIdx, setEditingMemberIdx] = useState<number | null>(null);
  const [editingMemberName, setEditingMemberName] = useState('');

  useEffect(() => {
    if (selectedTripForEdit) {
      setName(selectedTripForEdit.name);
      setCategory(selectedTripForEdit.category);
      setBudgetCurrency(currency);
      setBudget((currency === 'KHR' ? Math.round(selectedTripForEdit.budget * 4000) : selectedTripForEdit.budget).toString());
      setStartDate(selectedTripForEdit.startDate);
      setEndDate(selectedTripForEdit.endDate);
      setStatus(selectedTripForEdit.status || 'Active');
      setMembers(selectedTripForEdit.members || []);
      setMembersInput('');
      setEditingMemberIdx(null);
      setEditingMemberName('');

      // Sync latest joined members from server if inviteCode exists
      if (selectedTripForEdit.inviteCode) {
        fetch(`/api/folders/${encodeURIComponent(selectedTripForEdit.inviteCode)}`)
          .then(res => (res.ok ? res.json() : null))
          .then(data => {
            if (data && Array.isArray(data.members)) {
              setMembers(data.members);
            }
          })
          .catch(() => {});
      }
    }
  }, [selectedTripForEdit, currency]);

  if (!selectedTripForEdit) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numBudget = parseFloat(budget);
    const cleanName = name.trim().slice(0, 100);
    if (!cleanName || isNaN(numBudget) || numBudget <= 0 || numBudget > 1000000000) {
      alert('Invalid');
      return;
    }

    const budgetUSD = budgetCurrency === 'KHR' ? numBudget / 4000 : numBudget;
    const pendingMember = membersInput.trim().slice(0, 30);
    const finalMembers = pendingMember && !members.includes(pendingMember)
      ? [...members, pendingMember]
      : members;
    const safeStartDate = startDate && /^\d{4}-\d{2}-\d{2}$/.test(startDate) ? startDate : selectedTripForEdit.startDate;
    const validEndDate = (endDate && endDate >= safeStartDate) ? endDate : safeStartDate;

    const updatedPayload = {
      name: cleanName,
      category: category,
      budget: budgetUSD,
      startDate: safeStartDate,
      endDate: validEndDate,
      status,
      members: finalMembers.length > 0 ? finalMembers : undefined,
    };

    updateTrip(selectedTripForEdit.id, updatedPayload);

    if (selectedTripForEdit.inviteCode) {
      fetch('/api/folders/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          folder: { ...selectedTripForEdit, ...updatedPayload, members: finalMembers },
          replaceMembers: true,
        }),
      }).catch(() => {});
    }

    setSelectedTripForEdit(null);
  };

  const handleDelete = () => {
    if (window.confirm(`Delete folder "${selectedTripForEdit.name}"?`)) {
      deleteTrip(selectedTripForEdit.id);
      setSelectedTripForEdit(null);
    }
  };

  return (
    <div className="modal-sheet-overlay" onClick={() => setSelectedTripForEdit(null)}>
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
              <Edit3 size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: 800 }}>Edit</h3>
              <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Properties</span>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              onClick={handleDelete}
              style={{
                background: 'rgba(255, 123, 114, 0.15)',
                border: '1px solid rgba(255, 123, 114, 0.3)',
                color: 'var(--accent-danger)',
                borderRadius: '8px',
                padding: '6px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              title="Delete Folder"
            >
              <Trash2 size={16} />
            </button>
            <button
              type="button"
              onClick={() => setSelectedTripForEdit(null)}
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Category Icons */}
        <div>
          <label style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Category
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px', marginTop: '4px' }}>
            {[
              { label: 'Travel', icon: Plane, cat: 'Travel' },
              { label: 'Party', icon: PartyPopper, cat: 'Party' },
              { label: 'Event', icon: Sparkles, cat: 'Event' },
              { label: 'Dinner', icon: Utensils, cat: 'Dinner' },
              { label: 'Team', icon: Users, cat: 'Team' },
              { label: 'Project', icon: Layers, cat: 'Project' },
              { label: 'Work', icon: Briefcase, cat: 'Work' },
              { label: 'Gift', icon: Gift, cat: 'Gift' },
            ].map(t => {
              const isActive = category === t.cat;
              const Icon = t.icon;
              return (
                <button
                  key={t.label}
                  type="button"
                  onClick={() => setCategory(t.cat)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '4px',
                    padding: '8px 4px',
                    borderRadius: '10px',
                    border: isActive ? '1px solid var(--accent)' : '1px solid var(--border-glass)',
                    backgroundColor: isActive ? 'rgba(74, 153, 233, 0.18)' : 'rgba(255, 255, 255, 0.05)',
                    color: isActive ? 'var(--accent)' : 'var(--text-primary)',
                    fontSize: '11px',
                    fontWeight: isActive ? 800 : 600,
                    cursor: 'pointer',
                  }}
                >
                  <Icon size={14} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Status Toggle (Active / Done) */}
        <div>
          <label style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Status
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '4px' }}>
            {(['Active', 'Closed'] as const).map(st => {
              const isSelected = status === st;
              const label = st === 'Active' ? 'Active' : 'Done';
              const activeBg = st === 'Active' ? 'rgba(48, 209, 88, 0.18)' : 'rgba(108, 123, 138, 0.24)';
              const activeBorder = st === 'Active' ? '#30D158' : '#6C7B8A';
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatus(st)}
                  style={{
                    padding: '8px',
                    borderRadius: '10px',
                    border: isSelected ? `1px solid ${activeBorder}` : '1px solid var(--border-glass)',
                    backgroundColor: isSelected ? activeBg : 'rgba(255, 255, 255, 0.05)',
                    color: isSelected ? activeBorder : 'var(--text-secondary)',
                    fontSize: '12px',
                    fontWeight: isSelected ? 800 : 600,
                    cursor: 'pointer',
                  }}
                >
                  {label}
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

        {/* Start Date & End Date */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <div>
            <label style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Start
            </label>
            <input
              type="date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
              style={{
                width: '100%',
                height: '38px',
                padding: '0 10px',
                borderRadius: '8px',
                border: '1px solid var(--border-glass)',
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                color: 'var(--text-primary)',
                fontSize: '12px',
                marginTop: '4px',
                outline: 'none',
              }}
            />
          </div>
          <div>
            <label style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              End
            </label>
            <input
              type="date"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
              style={{
                width: '100%',
                height: '38px',
                padding: '0 10px',
                borderRadius: '8px',
                border: '1px solid var(--border-glass)',
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                color: 'var(--text-primary)',
                fontSize: '12px',
                marginTop: '4px',
                outline: 'none',
              }}
            />
          </div>
        </div>

        {/* Group Members (Friends / Family) */}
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '8px' }}>
              {members.map((m, idx) => (
                <div
                  key={`${m}-${idx}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '6px',
                    padding: '6px 10px',
                    borderRadius: '10px',
                    backgroundColor: 'var(--pill-bg)',
                    border: '1px solid var(--border-glass)',
                    fontSize: '12px',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                  }}
                >
                  {editingMemberIdx === idx ? (
                    <input
                      type="text"
                      value={editingMemberName}
                      onChange={e => setEditingMemberName(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const clean = editingMemberName.trim().slice(0, 30);
                          if (clean) {
                            setMembers(prev => prev.map((item, i) => (i === idx ? clean : item)));
                          }
                          setEditingMemberIdx(null);
                        }
                      }}
                      autoFocus
                      style={{
                        flex: 1,
                        height: '26px',
                        padding: '0 8px',
                        borderRadius: '6px',
                        border: '1px solid var(--accent)',
                        backgroundColor: 'rgba(255, 255, 255, 0.06)',
                        color: 'var(--text-primary)',
                        fontSize: '12px',
                        outline: 'none',
                      }}
                    />
                  ) : (
                    <span>{m}</span>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {editingMemberIdx === idx ? (
                      <button
                        type="button"
                        onClick={() => {
                          const clean = editingMemberName.trim().slice(0, 30);
                          if (clean) {
                            setMembers(prev => prev.map((item, i) => (i === idx ? clean : item)));
                          }
                          setEditingMemberIdx(null);
                        }}
                        style={{ background: 'none', border: 'none', color: '#30D158', cursor: 'pointer', padding: 0, display: 'flex' }}
                        title="Save"
                      >
                        <Check size={13} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMemberIdx(idx);
                          setEditingMemberName(m);
                        }}
                        style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: 0, display: 'flex' }}
                        title="Edit"
                      >
                        <Edit3 size={12} />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setMembers(prev => prev.filter((_, i) => i !== idx));
                        if (editingMemberIdx === idx) setEditingMemberIdx(null);
                      }}
                      style={{ background: 'none', border: 'none', color: '#ED6C6C', cursor: 'pointer', padding: 0, display: 'flex' }}
                      title="Delete"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Save Button */}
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
          Save
        </button>
      </form>
    </div>
  );
};
