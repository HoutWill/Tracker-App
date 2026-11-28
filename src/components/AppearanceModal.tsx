import React, { useState } from 'react';
import {
  useTheme,
  APP_THEMES,
  COLOR_PACKS,
  COLOR_PALETTE_OPTIONS,
  PageColors,
  getContrastTextColor,
} from '../context/ThemeContext';
import {
  X,
  Palette,
  Check,
  RotateCcw,
  Sun,
  Moon,
  Sparkles,
} from 'lucide-react';

interface AppearanceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface LookPreset {
  id: string;
  name: string;
  mode: 'dark' | 'light';
  themeId: string;
  packId: string;
  swatch: string;
}

const LOOK_PRESETS: LookPreset[] = [
  { id: 'MIDNIGHT', name: 'Midnight', mode: 'dark', themeId: 'DEFAULT', packId: 'SKY', swatch: '#4A99E9' },
  { id: 'ONYX', name: 'Onyx', mode: 'dark', themeId: 'ONYX', packId: 'STEEL', swatch: '#6C7B8A' },
  { id: 'EMERALD', name: 'Emerald', mode: 'dark', themeId: 'EMERALD', packId: 'MINT', swatch: '#30D158' },
  { id: 'ESPRESSO', name: 'Espresso', mode: 'dark', themeId: 'ESPRESSO', packId: 'PEACH', swatch: '#F3A85B' },
  { id: 'ROSE', name: 'Rose', mode: 'dark', themeId: 'CRIMSON', packId: 'ROSE', swatch: '#EC668C' },
  { id: 'DAYLIGHT', name: 'Daylight', mode: 'light', themeId: 'DEFAULT', packId: 'SKY', swatch: '#4A99E9' },
];

/**
 * AppearanceModal — Neon Bento Architecture
 * Sticky Live Preview + 1-Tap Presets + Mode + Themes + Colors + Swatches.
 * Strictly single-word headers, concentric corners (20px/10px), zero blur/glow.
 */
export const AppearanceModal: React.FC<AppearanceModalProps> = ({ isOpen, onClose }) => {
  const {
    isDark,
    setMode,
    activeThemeId,
    setTheme,
    activePackId,
    setColorPack,
    applyLookPreset,
    pageColors,
    setPageColor,
    presetPalette,
    setPresetColorItem,
    randomizePresetPalette,
    resetPresetPaletteToDefault,
    resetDefaultColors,
  } = useTheme();

  const [isConfirmingReset, setIsConfirmingReset] = useState(false);

  if (!isOpen) return null;

  const activeTheme = APP_THEMES.find(t => t.id === activeThemeId) || APP_THEMES[0];
  const activePack = COLOR_PACKS.find(p => p.id === activePackId) || COLOR_PACKS[0];

  const previewBg = isDark ? activeTheme.bgMain : activeTheme.bgMainLight;
  const previewCard = isDark ? activeTheme.bgCard : activeTheme.bgCardLight;
  const previewBorder = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)';
  const previewText = isDark ? '#FFFFFF' : '#000000';
  const previewMuted = isDark ? 'rgba(255, 255, 255, 0.55)' : 'rgba(0, 0, 0, 0.55)';
  const previewAccent = activePack.accent;
  const previewSaveText = getContrastTextColor(previewAccent);

  const pageNames: { key: keyof PageColors; label: string }[] = [
    { key: 'EXPENSES', label: 'Expenses' },
    { key: 'SAVING', label: 'Savings' },
  ];

  const handleConfirmReset = () => {
    resetDefaultColors();
    setIsConfirmingReset(false);
  };

  return (
    <div className="modal-sheet-overlay" onClick={onClose}>
      <div
        className="modal-sheet-content"
        onClick={e => e.stopPropagation()}
        style={{
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-matte)',
          borderRadius: '24px 24px 0 0',
          boxShadow: 'none',
          gap: '12px',
        }}
      >
        <div className="modal-sheet-handle" />

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: 'var(--accent-soft)',
                border: '1px solid var(--border-matte)',
                color: 'var(--accent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Palette size={18} />
            </div>
            <h3 style={{ fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.2px' }}>
              Appearance
            </h3>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={onClose}
              className="bento-btn"
              style={{
                minHeight: '34px',
                padding: '0 14px',
                borderRadius: '10px',
                backgroundColor: 'var(--accent)',
                border: 'none',
                color: getContrastTextColor(activePack.accent),
                fontSize: '12px',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              Done
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="bento-btn"
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '10px',
                backgroundColor: 'var(--pill-bg)',
                border: '1px solid var(--border-matte)',
                color: 'var(--text-secondary)',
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

        {/* Sticky Live Bento Preview (20px outer -> 10px inner) */}
        <div
          style={{
            padding: '10px',
            borderRadius: '20px',
            backgroundColor: previewBg,
            border: `1px solid ${previewBorder}`,
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4px' }}>
            <span style={{ fontSize: '11px', fontWeight: 800, color: previewMuted }}>
              Preview
            </span>
            <span style={{ fontSize: '11px', fontWeight: 800, color: previewText }}>
              {activeTheme.name}
            </span>
          </div>

          <div
            style={{
              padding: '12px',
              borderRadius: '10px',
              backgroundColor: previewCard,
              border: `1px solid ${previewBorder}`,
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '10px', fontWeight: 700, color: previewMuted }}>Amount</div>
                <div className="tabular-nums" style={{ fontSize: '18px', fontWeight: 800, color: previewText }}>
                  $128.00
                </div>
              </div>

              <div
                style={{
                  padding: '6px 12px',
                  borderRadius: '10px',
                  backgroundColor: previewAccent,
                  color: previewSaveText,
                  fontSize: '11px',
                  fontWeight: 800,
                }}
              >
                Save
              </div>
            </div>

            {/* Progress Bar */}
            <div
              style={{
                height: '6px',
                borderRadius: '3px',
                backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: '68%',
                  height: '100%',
                  borderRadius: '3px',
                  backgroundColor: previewAccent,
                }}
              />
            </div>
          </div>
        </div>

        {/* Scrollable Controls */}
        <div style={{ flex: 1, overflowY: 'auto', paddingRight: '2px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Mode Segmented Pill */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', paddingLeft: '2px' }}>
              Mode
            </span>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '6px',
                padding: '4px',
                borderRadius: '14px',
                backgroundColor: 'var(--pill-bg)',
                border: '1px solid var(--border-matte)',
              }}
            >
              <button
                type="button"
                onClick={() => setMode('dark')}
                className="bento-btn"
                style={{
                  minHeight: '36px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: isDark ? 'var(--accent)' : 'transparent',
                  color: isDark ? getContrastTextColor(activePack.accent) : 'var(--text-secondary)',
                  fontSize: '12px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <Moon size={13} />
                <span>Dark</span>
              </button>

              <button
                type="button"
                onClick={() => setMode('light')}
                className="bento-btn"
                style={{
                  minHeight: '36px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: !isDark ? 'var(--accent)' : 'transparent',
                  color: !isDark ? getContrastTextColor(activePack.accent) : 'var(--text-secondary)',
                  fontSize: '12px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <Sun size={13} />
                <span>Light</span>
              </button>
            </div>
          </div>

          {/* 1-Tap Curated Presets */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', paddingLeft: '2px' }}>
              Presets
            </span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}>
              {LOOK_PRESETS.map(preset => {
                const isSelected =
                  (preset.mode === 'dark') === isDark &&
                  activeThemeId === preset.themeId &&
                  activePackId === preset.packId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyLookPreset(preset.mode, preset.themeId, preset.packId)}
                    className="bento-tile"
                    style={{
                      padding: '10px',
                      borderRadius: '14px',
                      border: isSelected ? '2px solid var(--accent)' : '1px solid var(--border-matte)',
                      backgroundColor: isSelected ? 'var(--pill-hover)' : 'var(--pill-bg)',
                      color: 'var(--text-primary)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <span
                      style={{
                        width: '14px',
                        height: '14px',
                        borderRadius: '5px',
                        backgroundColor: preset.swatch,
                        border: '1px solid var(--border-matte)',
                        flexShrink: 0,
                      }}
                    />
                    <span style={{ fontSize: '12px', fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {preset.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Themes (Surfaces) — 36px x 36px Matte Swatch Row */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 2px' }}>
              <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)' }}>Themes</span>
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)' }}>{activeTheme.name}</span>
            </div>

            <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', padding: '2px' }}>
              {APP_THEMES.map(theme => {
                const isSelected = activeThemeId === theme.id;
                const surfaceColor = isDark ? theme.bgCard : theme.bgMainLight;
                const checkColor = getContrastTextColor(surfaceColor);

                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setTheme(theme.id)}
                    className="bento-btn"
                    title={theme.name}
                    aria-label={theme.name}
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '10px',
                      backgroundColor: surfaceColor,
                      border: isSelected ? '2px solid var(--accent)' : '1px solid var(--border-matte)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {isSelected && <Check size={14} strokeWidth={3} color={checkColor} />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Colors (Global Pack Accents) — 36px x 36px Matte Swatch Row */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 2px' }}>
              <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)' }}>Colors</span>
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)' }}>{activePack.name}</span>
            </div>

            <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', padding: '2px' }}>
              {COLOR_PACKS.map(pack => {
                const isSelected = activePackId === pack.id;
                const checkColor = getContrastTextColor(pack.accent);

                return (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => setColorPack(pack.id)}
                    className="bento-btn"
                    title={pack.name}
                    aria-label={pack.name}
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '10px',
                      backgroundColor: pack.accent,
                      border: isSelected ? '2px solid var(--text-primary)' : '1px solid var(--border-matte)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {isSelected && <Check size={14} strokeWidth={3} color={checkColor} />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scoped Page Accents (Expenses / Savings) */}
          <div
            style={{
              padding: '12px',
              borderRadius: '20px',
              backgroundColor: 'var(--pill-bg)',
              border: '1px solid var(--border-matte)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            {pageNames.map(({ key, label }) => {
              const currentColor = pageColors[key] || '#4A99E9';
              return (
                <div key={key} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)' }}>{label}</span>
                    <span className="tabular-nums" style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>
                      {currentColor.toUpperCase()}
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '2px' }}>
                    {COLOR_PALETTE_OPTIONS.map(opt => {
                      const isMatch = currentColor.toLowerCase() === opt.hex.toLowerCase();
                      const checkColor = getContrastTextColor(opt.hex);
                      return (
                        <button
                          key={opt.hex}
                          type="button"
                          onClick={() => setPageColor(key, opt.hex)}
                          className="bento-btn"
                          title={opt.name}
                          aria-label={opt.name}
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '10px',
                            backgroundColor: opt.hex,
                            border: isMatch ? '2px solid var(--text-primary)' : '1px solid var(--border-matte)',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {isMatch && <Check size={14} strokeWidth={3} color={checkColor} />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Custom Swatches */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 2px' }}>
              <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)' }}>Swatches</span>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  type="button"
                  onClick={randomizePresetPalette}
                  className="bento-btn"
                  style={{
                    padding: '4px 10px',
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
                  <Sparkles size={11} />
                  <span>Random</span>
                </button>
                <button
                  type="button"
                  onClick={resetPresetPaletteToDefault}
                  className="bento-btn"
                  style={{
                    padding: '4px 10px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-matte)',
                    backgroundColor: 'var(--pill-bg)',
                    color: 'var(--text-secondary)',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Default
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '2px' }}>
              {presetPalette.map((colorHex, idx) => (
                <label
                  key={idx}
                  className="bento-btn"
                  style={{
                    position: 'relative',
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    backgroundColor: colorHex,
                    border: '1px solid var(--border-matte)',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <input
                    type="color"
                    value={colorHex}
                    onChange={e => setPresetColorItem(idx, e.target.value)}
                    aria-label={colorHex}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      opacity: 0,
                      cursor: 'pointer',
                    }}
                  />
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Reset */}
        <div style={{ paddingTop: '10px', borderTop: '1px solid var(--border-subtle)' }}>
          {!isConfirmingReset ? (
            <button
              type="button"
              onClick={() => setIsConfirmingReset(true)}
              className="bento-btn"
              style={{
                width: '100%',
                minHeight: '42px',
                borderRadius: '12px',
                border: '1px solid rgba(237, 108, 108, 0.35)',
                backgroundColor: 'rgba(237, 108, 108, 0.14)',
                color: '#ED6C6C',
                fontSize: '12px',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <RotateCcw size={14} />
              <span>Reset</span>
            </button>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setIsConfirmingReset(false)}
                className="bento-btn"
                style={{
                  minHeight: '42px',
                  borderRadius: '12px',
                  border: '1px solid var(--border-matte)',
                  backgroundColor: 'var(--pill-bg)',
                  color: 'var(--text-primary)',
                  fontSize: '12px',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="bento-btn"
                style={{
                  minHeight: '42px',
                  borderRadius: '12px',
                  border: 'none',
                  backgroundColor: '#ED6C6C',
                  color: '#FFFFFF',
                  fontSize: '12px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <Check size={14} />
                <span>Confirm</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
