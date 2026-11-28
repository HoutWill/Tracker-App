import React, { useState, useEffect } from 'react';
import { useExpenses } from '../context/ExpenseContext';
import { useTheme, getContrastTextColor } from '../context/ThemeContext';
import { ExportModal } from '../components/ExportModal';
import { AppearanceModal } from '../components/AppearanceModal';
import { AuthModal, UserAccount } from '../components/AuthModal';
import { getGuestId, setGuestId } from '../services/storageService';
import {
  Settings,
  Eye,
  EyeOff,
  Download,
  Trash2,
  Palette,
  CheckCircle2,
  Key,
  Copy,
  RefreshCw,
  User,
  ShieldCheck,
  Moon,
  Sun,
  Clock,
  Info,
  ChevronRight,
  Check,
  X,
} from 'lucide-react';

/**
 * SettingsScreen — Neon Bento Architecture
 * 3 matte Bento cards (Display, Data, System), 20px outer / 12px inner concentric corners,
 * 48px min-height rows, 44px inset hairline dividers, strictly 1-word labels.
 */
export const SettingsScreen: React.FC = () => {
  const {
    hideBalances,
    setHideBalances,
    clearAllData,
  } = useExpenses();
  const { isDark, toggleTheme, activePackId, colorPacks } = useTheme();

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isAppearanceModalOpen, setIsAppearanceModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [userAccount, setUserAccount] = useState<UserAccount | null>(null);
  const [currentSyncKey, setCurrentSyncKey] = useState(getGuestId());

  const [isRestoringKey, setIsRestoringKey] = useState(false);
  const [restoreInput, setRestoreInput] = useState('');
  const [isConfirmingReset, setIsConfirmingReset] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('user_account');
      if (saved) setUserAccount(JSON.parse(saved));
    } catch {
      // Ignore malformed local account cache
    }
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2400);
  };

  const handleLogout = () => {
    localStorage.removeItem('user_account');
    localStorage.removeItem('guest_device_id');
    setUserAccount(null);
    window.location.reload();
  };

  const handleCopySyncKey = () => {
    navigator.clipboard.writeText(currentSyncKey);
    showToast('Copied');
  };

  const handleOpenRestore = () => {
    setRestoreInput(currentSyncKey);
    setIsRestoringKey(true);
  };

  const handleApplyRestore = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = restoreInput.trim();
    if (!trimmed) return;
    setGuestId(trimmed);
    setCurrentSyncKey(trimmed);
    setIsRestoringKey(false);
    showToast('Restored');
    setTimeout(() => {
      window.location.reload();
    }, 900);
  };

  const handleClearData = async () => {
    await clearAllData();
    setIsConfirmingReset(false);
    showToast('Cleared');
  };

  const activePack = colorPacks.find(p => p.id === activePackId) || colorPacks[0];

  const cardStyle: React.CSSProperties = {
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-matte)',
    borderRadius: '20px',
    padding: '8px',
    boxShadow: 'none',
    display: 'flex',
    flexDirection: 'column',
  };

  const dividerStyle: React.CSSProperties = {
    height: '1px',
    backgroundColor: 'var(--border-matte)',
    marginLeft: '44px',
  };

  const sectionLabelStyle: React.CSSProperties = {
    fontSize: '11px',
    fontWeight: 800,
    color: 'var(--text-muted)',
    padding: '0 6px 6px',
    letterSpacing: '0.2px',
  };

  return (
    <div style={{ padding: '16px', paddingBottom: '100px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {/* Toast Notification */}
      {toastMsg && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 14px',
            borderRadius: '14px',
            border: '1px solid rgba(48, 209, 88, 0.35)',
            backgroundColor: 'rgba(48, 209, 88, 0.14)',
            color: 'var(--accent-success)',
            fontSize: '13px',
            fontWeight: 800,
          }}
        >
          <CheckCircle2 size={18} />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '2px 2px 4px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              backgroundColor: 'var(--accent-soft)',
              border: '1px solid var(--border-matte)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent)',
            }}
          >
            <Settings size={18} />
          </div>
          <h2 style={{ fontSize: '20px', fontWeight: 800, letterSpacing: '-0.3px', margin: 0 }}>
            Settings
          </h2>
        </div>

        <span
          className="tabular-nums"
          style={{
            fontSize: '11px',
            fontWeight: 800,
            padding: '6px 10px',
            borderRadius: '10px',
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-matte)',
            color: 'var(--text-muted)',
          }}
        >
          UTC+7
        </span>
      </div>

      {/* BENTO CARD 1: DISPLAY */}
      <div>
        <div style={sectionLabelStyle}>Display</div>
        <div style={cardStyle}>
          {/* Row: Appearance */}
          <button
            type="button"
            onClick={() => setIsAppearanceModalOpen(true)}
            className="bento-row"
            style={{
              width: '100%',
              padding: '0 10px',
              border: 'none',
              backgroundColor: 'transparent',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Palette size={18} color="#6C7B8A" />
              <span style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>
                Appearance
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  width: '14px',
                  height: '14px',
                  borderRadius: '5px',
                  backgroundColor: activePack.accent,
                  border: '1px solid var(--border-matte)',
                }}
              />
              <ChevronRight size={16} color="var(--text-muted)" />
            </div>
          </button>

          <div style={dividerStyle} />

          {/* Row: Mode */}
          <button
            type="button"
            onClick={toggleTheme}
            className="bento-row"
            style={{
              width: '100%',
              padding: '0 10px',
              border: 'none',
              backgroundColor: 'transparent',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              {isDark ? <Moon size={18} color="#6C7B8A" /> : <Sun size={18} color="#6C7B8A" />}
              <span style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>
                Mode
              </span>
            </div>

            <span
              style={{
                fontSize: '12px',
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: '8px',
                backgroundColor: 'var(--pill-bg)',
                border: '1px solid var(--border-matte)',
                color: 'var(--text-secondary)',
              }}
            >
              {isDark ? 'Dark' : 'Light'}
            </span>
          </button>

          <div style={dividerStyle} />

          {/* Row: Privacy */}
          <button
            type="button"
            onClick={() => setHideBalances(!hideBalances)}
            className="bento-row"
            style={{
              width: '100%',
              padding: '0 10px',
              border: 'none',
              backgroundColor: 'transparent',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              {hideBalances ? <EyeOff size={18} color="#EC668C" /> : <Eye size={18} color="#6C7B8A" />}
              <span style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>
                Privacy
              </span>
            </div>

            <div
              style={{
                width: '42px',
                height: '24px',
                borderRadius: '12px',
                backgroundColor: hideBalances ? '#EC668C' : 'var(--pill-hover)',
                border: '1px solid var(--border-matte)',
                padding: '2px',
                display: 'flex',
                alignItems: 'center',
                transition: 'background-color 140ms ease',
              }}
            >
              <div
                style={{
                  width: '18px',
                  height: '18px',
                  borderRadius: '9px',
                  backgroundColor: '#FFFFFF',
                  transform: hideBalances ? 'translateX(18px)' : 'translateX(0px)',
                  transition: 'transform 140ms ease',
                }}
              />
            </div>
          </button>

          <div style={dividerStyle} />

          {/* Row: Timezone */}
          <div
            className="bento-row"
            style={{
              width: '100%',
              padding: '0 10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Clock size={18} color="#6C7B8A" />
              <span style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>
                Timezone
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span className="tabular-nums" style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-muted)' }}>
                ICT
              </span>
              <ChevronRight size={16} color="var(--text-muted)" />
            </div>
          </div>
        </div>
      </div>

      {/* BENTO CARD 2: DATA */}
      <div>
        <div style={sectionLabelStyle}>Data</div>
        <div style={cardStyle}>
          {/* Row: Export */}
          <button
            type="button"
            onClick={() => setIsExportModalOpen(true)}
            className="bento-row"
            style={{
              width: '100%',
              padding: '0 10px',
              border: 'none',
              backgroundColor: 'transparent',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Download size={18} color="#6C7B8A" />
              <span style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>
                Export
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>CSV</span>
              <ChevronRight size={16} color="var(--text-muted)" />
            </div>
          </button>

          <div style={dividerStyle} />

          {/* Row: Reset */}
          <div
            className="bento-row"
            style={{
              width: '100%',
              padding: '0 10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Trash2 size={18} color="#ED6C6C" />
              <span style={{ fontSize: '15px', fontWeight: 600, color: '#ED6C6C' }}>
                Reset
              </span>
            </div>

            {!isConfirmingReset ? (
              <button
                type="button"
                onClick={() => setIsConfirmingReset(true)}
                className="bento-btn"
                style={{
                  minHeight: '32px',
                  padding: '0 12px',
                  borderRadius: '8px',
                  border: '1px solid rgba(237, 108, 108, 0.35)',
                  backgroundColor: 'rgba(237, 108, 108, 0.14)',
                  color: '#ED6C6C',
                  fontSize: '12px',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                Reset
              </button>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button
                  type="button"
                  onClick={() => setIsConfirmingReset(false)}
                  className="bento-btn"
                  style={{
                    minHeight: '32px',
                    padding: '0 10px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-matte)',
                    backgroundColor: 'var(--pill-bg)',
                    color: 'var(--text-primary)',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleClearData}
                  className="bento-btn"
                  style={{
                    minHeight: '32px',
                    padding: '0 10px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#ED6C6C',
                    color: '#FFFFFF',
                    fontSize: '12px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <Check size={13} />
                  <span>Confirm</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* BENTO CARD 3: SYSTEM */}
      <div>
        <div style={sectionLabelStyle}>System</div>
        <div style={cardStyle}>
          {/* Row: Account */}
          <button
            type="button"
            onClick={() => setIsAuthModalOpen(true)}
            className="bento-row"
            style={{
              width: '100%',
              padding: '0 10px',
              border: 'none',
              backgroundColor: 'transparent',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
              {userAccount ? <ShieldCheck size={18} color="#30D158" /> : <User size={18} color="#6C7B8A" />}
              <span
                style={{
                  fontSize: '15px',
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {userAccount ? userAccount.name : 'Account'}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: userAccount ? '#30D158' : '#4A99E9',
                }}
              />
              <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>
                {userAccount ? 'Profile' : 'Login'}
              </span>
              <ChevronRight size={16} color="var(--text-muted)" />
            </div>
          </button>

          <div style={dividerStyle} />

          {/* Row: Sync */}
          <div
            style={{
              padding: '8px 10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', minHeight: '32px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                <Key size={18} color="#6C7B8A" style={{ flexShrink: 0 }} />
                <span style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  Sync
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                <span
                  className="tabular-nums"
                  style={{
                    fontSize: '11px',
                    fontFamily: 'monospace',
                    color: 'var(--text-muted)',
                    maxWidth: '92px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {currentSyncKey}
                </span>

                <button
                  type="button"
                  onClick={handleCopySyncKey}
                  className="bento-btn"
                  aria-label="Copy"
                  style={{
                    minHeight: '28px',
                    padding: '0 8px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-matte)',
                    backgroundColor: 'var(--pill-bg)',
                    color: 'var(--text-primary)',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <Copy size={11} />
                  <span>Copy</span>
                </button>

                <button
                  type="button"
                  onClick={isRestoringKey ? () => setIsRestoringKey(false) : handleOpenRestore}
                  className="bento-btn"
                  aria-label="Restore"
                  style={{
                    minHeight: '28px',
                    padding: '0 8px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-matte)',
                    backgroundColor: 'var(--pill-bg)',
                    color: 'var(--text-primary)',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  {isRestoringKey ? <X size={11} /> : <RefreshCw size={11} />}
                  <span>{isRestoringKey ? 'Cancel' : 'Restore'}</span>
                </button>
              </div>
            </div>

            {isRestoringKey && (
              <form onSubmit={handleApplyRestore} style={{ display: 'flex', gap: '6px', paddingLeft: '30px' }}>
                <input
                  type="text"
                  value={restoreInput}
                  onChange={e => setRestoreInput(e.target.value)}
                  placeholder="Key"
                  aria-label="Key"
                  style={{
                    flex: 1,
                    minWidth: 0,
                    height: '34px',
                    padding: '0 10px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-matte)',
                    backgroundColor: 'var(--pill-bg)',
                    color: 'var(--text-primary)',
                    fontFamily: 'monospace',
                    fontSize: '12px',
                    outline: 'none',
                  }}
                />
                <button
                  type="submit"
                  className="bento-btn"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    height: '34px',
                    padding: '0 12px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: 'var(--accent)',
                    color: getContrastTextColor(activePack.accent),
                    fontSize: '11px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <Check size={13} />
                  <span>Apply</span>
                </button>
              </form>
            )}
          </div>

          <div style={dividerStyle} />

          {/* Row: Version */}
          <div
            className="bento-row"
            style={{
              width: '100%',
              padding: '0 10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Info size={18} color="#6C7B8A" />
              <span style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>
                Version
              </span>
            </div>

            <span className="tabular-nums" style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-muted)' }}>
              v1.0
            </span>
          </div>
        </div>
      </div>

      {/* Modals */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
      />

      <AppearanceModal
        isOpen={isAppearanceModalOpen}
        onClose={() => setIsAppearanceModalOpen(false)}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        currentUser={userAccount}
        onAuthSuccess={u => setUserAccount(u)}
        onLogout={handleLogout}
      />
    </div>
  );
};
