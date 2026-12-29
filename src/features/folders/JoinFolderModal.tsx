import React, { useState, useEffect } from 'react';
import { useExpenses } from '../../context/ExpenseContext';
import { TripFolder } from '../../types';
import { SharedFolderPayload, getFolderType } from './folderUtils';
import { LogIn, X } from 'lucide-react';

interface JoinFolderModalProps {
  isOpen: boolean;
  initialCode?: string;
  onClose: () => void;
  onJoined: (folder: TripFolder, memberName: string, sharedData: SharedFolderPayload) => void;
}

export const JoinFolderModal: React.FC<JoinFolderModalProps> = ({
  isOpen,
  initialCode = '',
  onClose,
  onJoined,
}) => {
  const { trips, addTrip, updateTrip, addExpense, expenses } = useExpenses();
  const [code, setCode] = useState(initialCode);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setCode(initialCode.toUpperCase());
      setError('');
    }
  }, [isOpen, initialCode]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanCode = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const cleanName = name.trim().slice(0, 30);

    if (!cleanCode || !cleanName) {
      setError('Required');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`/api/folders/${encodeURIComponent(cleanCode)}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: cleanName }),
      });

      if (!res.ok) {
        setError('Invalid');
        return;
      }

      const data: SharedFolderPayload = await res.json();

      // Persist joined folder into local trips so it never disappears on close
      const existingTrip = trips.find(t => t.inviteCode === data.code || t.id === data.id);
      let persistedFolder: TripFolder | null = existingTrip || null;

      if (existingTrip) {
        updateTrip(existingTrip.id, {
          name: data.name,
          budget: data.budget || existingTrip.budget,
          members: data.members,
          inviteCode: data.code,
          color: data.color || existingTrip.color,
        });
        persistedFolder = { ...existingTrip, name: data.name, members: data.members, inviteCode: data.code };
      } else {
        persistedFolder = addTrip({
          id: data.id || `shared-${data.code}`,
          name: data.name,
          category: data.category || 'Travel',
          budget: data.budget || 100,
          currency: data.currency || 'USD',
          startDate: data.startDate || new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Phnom_Penh' }).format(new Date()),
          endDate: data.endDate || new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Phnom_Penh' }).format(new Date()),
          status: 'Active',
          type: data.type || 'EXPENSE',
          color: data.color || '#4A99E9',
          members: data.members,
          inviteCode: data.code,
        });
      }

      if (persistedFolder) {
        const folderType = getFolderType(persistedFolder);
        const existingIds = new Set(expenses.map(ex => ex.id));
        (data.expenses || []).forEach(sh => {
          if (!existingIds.has(sh.id)) {
            addExpense({
              id: sh.id,
              createdAt: sh.createdAt || Date.now(),
              title: sh.title,
              amount: sh.amount,
              currency: sh.currency || 'USD',
              type: folderType,
              categoryId: folderType === 'SAVING' ? 'cat-saving-goal' : 'cat-travel',
              categoryName: persistedFolder!.category || (folderType === 'SAVING' ? 'Goal' : 'Travel'),
              categoryIcon: (persistedFolder!.category || 'travel').toLowerCase(),
              categoryColor: persistedFolder!.color || '#4A99E9',
              date: sh.date,
              paymentMethod: 'Cash',
              paidBy: sh.paidBy,
              tripId: persistedFolder!.id,
            });
          }
        });

        try {
          const url = new URL(window.location.href);
          if (url.searchParams.has('join')) {
            url.searchParams.delete('join');
            window.history.replaceState({}, '', url.pathname + url.search);
          }
        } catch {}

        onJoined(persistedFolder, cleanName, data);
      }

      setName('');
      onClose();
    } catch {
      setError('Offline');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        zIndex: 125,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '360px',
          backgroundColor: 'var(--bg-card)',
          borderRadius: '24px',
          border: '1px solid var(--border-glass)',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '10px',
                backgroundColor: 'rgba(74, 153, 233, 0.16)',
                color: '#4A99E9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <LogIn size={16} />
            </div>
            <h3 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
              Join
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '10px',
              backgroundColor: 'var(--pill-bg)',
              border: '1px solid var(--border-glass)',
              color: 'var(--text-muted)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={15} />
          </button>
        </div>

        <input
          type="text"
          value={code}
          onChange={e => setCode(e.target.value.toUpperCase())}
          placeholder="Code"
          maxLength={10}
          required
          style={{
            width: '100%',
            height: '46px',
            padding: '0 14px',
            borderRadius: '12px',
            backgroundColor: 'var(--pill-bg)',
            border: '1px solid var(--border-glass)',
            color: 'var(--text-primary)',
            fontSize: '18px',
            fontWeight: 800,
            letterSpacing: '0.12em',
            textAlign: 'center',
            outline: 'none',
            boxSizing: 'border-box',
          }}
        />

        <input
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Name"
          maxLength={30}
          required
          style={{
            width: '100%',
            height: '44px',
            padding: '0 14px',
            borderRadius: '12px',
            backgroundColor: 'var(--pill-bg)',
            border: '1px solid var(--border-glass)',
            color: 'var(--text-primary)',
            fontSize: '14px',
            fontWeight: 600,
            outline: 'none',
            boxSizing: 'border-box',
          }}
        />

        {error && (
          <div style={{ fontSize: '12px', color: '#ED6C6C', fontWeight: 700, textAlign: 'center' }}>
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          style={{
            height: '46px',
            borderRadius: '12px',
            border: 'none',
            backgroundColor: '#4A99E9',
            color: '#FFFFFF',
            fontSize: '15px',
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          {isLoading ? 'Sync' : 'Join'}
        </button>
      </form>
    </div>
  );
};
