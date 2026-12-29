import React, { useState, useEffect } from 'react';
import { useTheme } from './context/ThemeContext';
import { ReminderProvider } from './context/ReminderContext';
import { Header } from './components/Header';
import { AddExpenseModal } from './components/AddExpenseModal';
import { AddSavingModal } from './components/AddSavingModal';
import { AddReminderModal } from './components/AddReminderModal';
import { EditExpenseModal } from './components/EditExpenseModal';
import { EditSavingModal } from './components/EditSavingModal';
import { AiChatModal } from './components/AiChatModal';
import { ExpensesScreen } from './screens/ExpensesScreen';
import { SavingsScreen } from './screens/SavingsScreen';
import { StatsScreen } from './screens/StatsScreen';
import { CalendarScreen } from './screens/CalendarScreen';
import { PlannerScreen } from './screens/PlannerScreen';
import { GroupsScreen } from './screens/GroupsScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { AtmosphericBackground } from './components/AtmosphericBackground';
import { CreditCard, PiggyBank, BarChart3, Calendar, Settings, CheckSquare, Wallet, Plus } from 'lucide-react';
import { QuickLogSheet } from './components/QuickLogSheet';

import { requestPersistentStorage } from './services/storageService';
import { FolderFormModal } from './features/folders/FolderFormModal';
import { InstallPwaBanner } from './components/InstallPwaBanner';

export type TabName = 'EXPENSES' | 'SAVINGS' | 'GROUPS' | 'STATS' | 'PLANNER' | 'CALENDAR' | 'SETTINGS';

export const AppContent: React.FC = () => {
  const { pageColors, colorPacks, activePackId } = useTheme();
  const [activeTab, setActiveTab] = useState<TabName>('EXPENSES');
  const [isQuickLogOpen, setIsQuickLogOpen] = useState<boolean>(false);
  const [quickLogDate, setQuickLogDate] = useState<string | undefined>(undefined);

  // Global Keyboard Shortcut: 'N' opens QuickLogSheet
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const isInput = activeEl?.tagName === 'INPUT' || activeEl?.tagName === 'TEXTAREA';
      if (!isInput && (e.key === 'n' || e.key === 'N')) {
        e.preventDefault();
        setIsQuickLogOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Request Web Persistent Storage permission to prevent browser auto-cleaning cache
  useEffect(() => {
    requestPersistentStorage();
  }, []);

  // Dynamically inject custom theme color into CSS Root Variables when switching tabs or changing colors
  useEffect(() => {
    const activePack = colorPacks.find(p => p.id === activePackId) || colorPacks[0];
    const currentColor =
      activeTab === 'EXPENSES'
        ? pageColors.EXPENSES || activePack.expensesColor
        : activeTab === 'SAVINGS'
          ? pageColors.SAVING || activePack.savingColor
          : activePack.accent;

    document.documentElement.style.setProperty('--accent', currentColor);
    document.documentElement.style.setProperty('--accent-light', currentColor);

    if (activeTab === 'SAVINGS') {
      document.documentElement.style.setProperty('--accent-success', currentColor);
    } else {
      document.documentElement.style.setProperty('--accent-success', pageColors.SAVING || '#30D158');
    }
  }, [activeTab, pageColors, colorPacks, activePackId]);

  return (
    <div
      style={{
        minHeight: '100vh',
        maxWidth: '900px',
        width: '100%',
        margin: '0 auto',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
      }}
    >
      {/* Animated Atmospheric Theme Background Effects */}
      <AtmosphericBackground />

      {/* Universal Header */}
      <Header onOpenSettings={() => setActiveTab('SETTINGS')} activeTab={activeTab} />

      {/* Add to Home Screen Instructions Banner */}
      <InstallPwaBanner />

      {/* Main Active Screen */}
      <main
        style={{
          flex: 1,
          paddingBottom: 'calc(96px + env(safe-area-inset-bottom, 0px))',
          paddingLeft: 'max(14px, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(14px, env(safe-area-inset-right, 0px))',
        }}
      >
        {activeTab === 'EXPENSES' && <ExpensesScreen onSwitchTab={setActiveTab} />}
        {activeTab === 'SAVINGS' && <SavingsScreen onSwitchTab={setActiveTab} />}
        {activeTab === 'GROUPS' && <GroupsScreen onSwitchTab={setActiveTab} />}
        {activeTab === 'STATS' && <StatsScreen />}
        {activeTab === 'PLANNER' && <PlannerScreen />}
        {activeTab === 'CALENDAR' && (
          <CalendarScreen
            onQuickLog={(dateStr) => {
              setQuickLogDate(dateStr);
              setIsQuickLogOpen(true);
            }}
          />
        )}
        {activeTab === 'SETTINGS' && <SettingsScreen />}
      </main>

      {/* Dedicated Modals */}
      <QuickLogSheet
        isOpen={isQuickLogOpen}
        onClose={() => {
          setIsQuickLogOpen(false);
          setQuickLogDate(undefined);
        }}
        initialDate={quickLogDate}
      />
      <AddExpenseModal />
      <AddSavingModal />
      <AddReminderModal />
      <EditExpenseModal />
      <EditSavingModal />
      <FolderFormModal />

      {/* Native iOS 18 Split Floating Dock (4-Tab Matte Pill + Detached Quick-Log Squircle) */}
      <nav
        style={{
          position: 'fixed',
          bottom: 'calc(14px + env(safe-area-inset-bottom, 0px))',
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'calc(100% - 28px)',
          maxWidth: '460px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          zIndex: 40,
        }}
      >
        {/* Left: 4-Tab Matte Pill */}
        <div
          style={{
            flex: 1,
            height: '60px',
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-glass)',
            borderRadius: '20px',
            boxShadow: 'var(--shadow-card)',
            display: 'flex',
            alignItems: 'center',
            padding: '5px',
            gap: '3px',
          }}
        >
          {[
            { id: 'EXPENSES', label: 'Wallet', icon: Wallet },
            { id: 'STATS', label: 'Stats', icon: BarChart3 },
            { id: 'CALENDAR', label: 'Calendar', icon: Calendar },
            { id: 'PLANNER', label: 'Todo', icon: CheckSquare },
          ].map(tab => {
            const isActive =
              tab.id === 'EXPENSES'
                ? activeTab === 'EXPENSES' || activeTab === 'SAVINGS' || activeTab === 'GROUPS'
                : activeTab === tab.id;
            const Icon = tab.icon;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as TabName)}
                style={{
                  background: isActive ? 'rgba(74, 153, 233, 0.14)' : 'transparent',
                  border: 'none',
                  borderRadius: '14px',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '2px',
                  color: isActive ? '#4A99E9' : 'var(--text-muted)',
                  cursor: 'pointer',
                  transition: 'all 0.15s cubic-bezier(0.16, 1, 0.3, 1)',
                  flex: 1,
                }}
              >
                <Icon size={18} strokeWidth={isActive ? 2.3 : 1.8} />
                <span style={{ fontSize: '11px', fontWeight: isActive ? 700 : 500, whiteSpace: 'nowrap', letterSpacing: '-0.01em' }}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right: Detached Log Squircle */}
        <button
          type="button"
          onClick={() => setIsQuickLogOpen(true)}
          title="Log (N)"
          style={{
            width: '60px',
            height: '60px',
            backgroundColor: '#4A99E9',
            border: '1px solid rgba(255, 255, 255, 0.15)',
            borderRadius: '20px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '2px',
            color: '#FFFFFF',
            cursor: 'pointer',
            transition: 'all 0.15s cubic-bezier(0.16, 1, 0.3, 1)',
            boxShadow: '0 4px 14px rgba(74, 153, 233, 0.35)',
            flexShrink: 0,
          }}
        >
          <Plus size={22} strokeWidth={2.6} />
          <span style={{ fontSize: '10px', fontWeight: 700, whiteSpace: 'nowrap', letterSpacing: '-0.01em' }}>
            Log
          </span>
        </button>
      </nav>
    </div>
  );
};

export const App: React.FC = () => (
  <ReminderProvider>
    <AppContent />
  </ReminderProvider>
);

export default App;
