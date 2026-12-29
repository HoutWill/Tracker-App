import React, { useState, useEffect } from 'react';
import { Share, PlusSquare, MoreVertical, Download, X, Smartphone, ArrowRight } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const isStandaloneMode = (): boolean => {
  try {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone)
    );
  } catch {
    return false;
  }
};

const detectPlatform = (): 'IOS' | 'ANDROID' | 'OTHER' => {
  if (typeof navigator === 'undefined') return 'OTHER';
  const ua = navigator.userAgent || '';
  if (/android/i.test(ua)) return 'ANDROID';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'IOS';
  return 'OTHER';
};

export const InstallPwaBanner: React.FC = () => {
  const { isDark } = useTheme();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [platform] = useState<'IOS' | 'ANDROID' | 'OTHER'>(() => detectPlatform());
  const [visible, setVisible] = useState<boolean>(() => {
    try {
      if (isStandaloneMode()) return false;
      return !localStorage.getItem('pwa_banner_dismissed');
    } catch {
      return false;
    }
  });
  const [fading, setFading] = useState<boolean>(false);

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      try {
        if (!isStandaloneMode() && !localStorage.getItem('pwa_banner_dismissed')) {
          setVisible(true);
          setFading(false);
        }
      } catch {}
    };

    const handleInstalled = () => {
      setDeferredPrompt(null);
      setVisible(false);
      try {
        localStorage.setItem('pwa_banner_dismissed', 'true');
      } catch {}
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  useEffect(() => {
    if (!visible || deferredPrompt) return;
    const timer = setTimeout(() => {
      setFading(true);
      setTimeout(() => setVisible(false), 350);
    }, 9000);
    return () => clearTimeout(timer);
  }, [visible, deferredPrompt]);

  const handleDismiss = () => {
    setFading(true);
    setTimeout(() => {
      setVisible(false);
      try {
        localStorage.setItem('pwa_banner_dismissed', 'true');
      } catch {}
    }, 300);
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setVisible(false);
        localStorage.setItem('pwa_banner_dismissed', 'true');
      }
      setDeferredPrompt(null);
    } catch {}
  };

  if (!visible || (platform === 'OTHER' && !deferredPrompt)) return null;

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 'calc(88px + env(safe-area-inset-bottom, 0px))',
        left: '50%',
        transform: fading ? 'translate(-50%, 14px)' : 'translate(-50%, 0)',
        opacity: fading ? 0 : 1,
        width: 'calc(100% - 28px)',
        maxWidth: '460px',
        zIndex: 95,
        padding: '12px 14px',
        borderRadius: '20px',
        backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF',
        border: '1px solid rgba(74, 153, 233, 0.35)',
        boxShadow: isDark ? '0 8px 24px rgba(0,0,0,0.45)' : '0 8px 24px rgba(0,0,0,0.12)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '10px',
        boxSizing: 'border-box',
        transition: 'opacity 0.3s ease, transform 0.3s ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
        <div
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '10px',
            backgroundColor: 'rgba(74, 153, 233, 0.16)',
            color: '#4A99E9',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <Smartphone size={18} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
          <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>
            Install
          </span>
          {deferredPrompt ? (
            <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>
              App
            </span>
          ) : platform === 'ANDROID' ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>
              <MoreVertical size={12} />
              <span>Menu</span>
              <ArrowRight size={10} />
              <Download size={12} />
              <span>Install</span>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>
              <Share size={12} />
              <span>Share</span>
              <ArrowRight size={10} />
              <PlusSquare size={12} />
              <span>Add</span>
            </div>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
        {deferredPrompt && (
          <button
            type="button"
            onClick={handleInstallClick}
            style={{
              height: '32px',
              padding: '0 12px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: '#4A99E9',
              color: '#FFFFFF',
              fontSize: '12px',
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            Install
          </button>
        )}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Close"
          style={{
            width: '28px',
            height: '28px',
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
          <X size={14} />
        </button>
      </div>
    </div>
  );
};
