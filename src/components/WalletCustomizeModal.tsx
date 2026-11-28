import React, { useState, useEffect } from 'react';
import { SlidersHorizontal, X, Check, LayoutGrid, Folder, Zap, Layers } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { triggerHaptic } from '../services/soundService';

export interface WalletWidgetsConfig {
  overview: boolean;
  folders: boolean;
  shortcuts: boolean;
  records: boolean;
}

const DEFAULT_WALLET_WIDGETS: WalletWidgetsConfig = {
  overview: true,
  folders: true,
  shortcuts: true,
  records: true,
};

const STORAGE_KEY = 'pitrack_wallet_widgets_v2';

export const useWalletWidgets = () => {
  const [widgets, setWidgets] = useState<WalletWidgetsConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_WALLET_WIDGETS, ...JSON.parse(saved) };
      }
    } catch (e) {}
    return DEFAULT_WALLET_WIDGETS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(widgets));
    } catch (e) {}
  }, [widgets]);

  const toggleWidget = (key: keyof WalletWidgetsConfig) => {
    triggerHaptic(10);
    setWidgets(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return { widgets, toggleWidget };
};

interface WalletCustomizeButtonProps {
  widgets: WalletWidgetsConfig;
  onToggleWidget: (key: keyof WalletWidgetsConfig) => void;
}

export const WalletCustomizeControl: React.FC<WalletCustomizeButtonProps> = ({
  widgets,
  onToggleWidget,
}) => {
  const { isDark } = useTheme();
  const [isOpen, setIsOpen] = useState(false);

  const items: Array<{ key: keyof WalletWidgetsConfig; label: string; icon: React.ComponentType<any>; color: string }> = [
    { key: 'overview', label: 'Overview', icon: LayoutGrid, color: '#4A99E9' },
    { key: 'folders', label: 'Folders', icon: Folder, color: '#F3A85B' },
    { key: 'shortcuts', label: 'Shortcuts', icon: Zap, color: '#EC668C' },
    { key: 'records', label: 'Records', icon: Layers, color: '#30D158' },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '10px' }}>
        <button
          type="button"
          onClick={() => {
            triggerHaptic(8);
            setIsOpen(prev => !prev);
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            borderRadius: '10px',
            border: isOpen ? '1px solid #4A99E9' : '1px solid var(--border-glass)',
            backgroundColor: isOpen ? 'rgba(74, 153, 233, 0.14)' : 'var(--bg-card)',
            color: isOpen ? '#4A99E9' : 'var(--text-primary)',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          <SlidersHorizontal size={13} />
          <span>Customize</span>
        </button>
      </div>

      {isOpen && (
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-glass)',
            borderRadius: '18px',
            padding: '12px 14px',
            marginBottom: '12px',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)' }}>
              Display
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: '2px',
                display: 'flex',
                alignItems: 'center',
              }}
              title="Close"
            >
              <X size={15} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
            {items.map((item) => {
              const active = widgets[item.key];
              const IconComp = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onToggleWidget(item.key)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: '12px',
                    border: active ? `1.5px solid ${item.color}` : '1px solid var(--border-glass)',
                    backgroundColor: active
                      ? (isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.02)')
                      : 'var(--pill-bg)',
                    color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <IconComp size={15} color={active ? item.color : 'var(--text-muted)'} />
                    <span style={{ fontSize: '12px', fontWeight: 700 }}>{item.label}</span>
                  </div>
                  <div
                    style={{
                      width: '18px',
                      height: '18px',
                      borderRadius: '6px',
                      backgroundColor: active ? item.color : 'transparent',
                      border: active ? 'none' : '1.5px solid var(--text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#FFFFFF',
                    }}
                  >
                    {active && <Check size={11} strokeWidth={3} />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
};
