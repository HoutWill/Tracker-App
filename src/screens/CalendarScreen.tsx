import React, { useState } from 'react';
import { useExpenses } from '../context/ExpenseContext';
import { useReminders } from '../context/ReminderContext';
import { formatCurrency, getTodayDateString } from '../services/storageService';
import { getDateDetails, getCambodiaHolidaysForYear, WORLD_CELEBRATION_DAYS, EXACT_BUDDHA_DAYS, DateDetails } from '../services/khmerCalendarService';
import { CategoryIconRenderer } from '../components/CategoryIconRenderer';
import { BuddhaIcon, BenOfferingIcon, KhmerHolidayIcon, WorldHolidayIcon, FullMoonIcon } from '../components/CalendarCustomIcons';
import {
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Plus,
  CheckCircle2,
  Circle,
  Calendar as CalendarIcon,
} from 'lucide-react';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const SHORT_MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

interface CalendarScreenProps {
  onQuickLog?: (dateStr: string) => void;
}

export const CalendarScreen: React.FC<CalendarScreenProps> = ({ onQuickLog }) => {
  const {
    expenses,
    currency,
    monthlyBudget,
    budgetPeriod,
    setSelectedExpenseForEdit,
    setIsAddExpenseOpen,
  } = useExpenses();

  const { reminders, toggleReminder } = useReminders();

  const todayStr = getTodayDateString();
  const [todayY, todayM] = todayStr.split('-').map(Number);

  const [viewYear, setViewYear] = useState<number>(todayY);
  const [viewMonth, setViewMonth] = useState<number>(todayM - 1); // 0-indexed
  const [selectedDay, setSelectedDay] = useState<string>(todayStr);
  const [isHolidaysOpen, setIsHolidaysOpen] = useState<boolean>(false);

  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const emptyLeadingCells = Array.from({ length: firstDayOfWeek });

  // Daily allowance threshold for dot coloring (#F3A85B under vs #EC668C over)
  const currentBudget = monthlyBudget || (budgetPeriod === 'DAILY' ? 35 : budgetPeriod === 'WEEKLY' ? 250 : 1000);
  const dailyAllowanceThreshold = currentBudget / daysInMonth;

interface CalendarDayCell {
  dateStr: string;
  dayNum: number;
  dayExpSum: number;
  hasExpenses: boolean;
  isOverAllowance: boolean;
  hasTasks: boolean;
  hasPendingTasks: boolean;
  dateDetails: DateDetails;
}

  const days: CalendarDayCell[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const monthStr = (viewMonth + 1).toString().padStart(2, '0');
    const dayStr = d.toString().padStart(2, '0');
    const dateStr = `${viewYear}-${monthStr}-${dayStr}`;

    const dayItems = expenses.filter(e => e.date === dateStr);
    const dayExpSum = dayItems
      .filter(e => e.type === 'EXPENSE' || (!e.type && !e.categoryId?.startsWith('cat-saving') && e.categoryId !== 'cat-income'))
      .reduce((sum, e) => sum + e.amount, 0);

    const dayTasks = reminders.filter(r => (r.alertDate || r.dueDate) === dateStr);
    const pendingTasks = dayTasks.filter(r => !r.completed).length;

    days.push({
      dateStr,
      dayNum: d,
      dayExpSum,
      hasExpenses: dayExpSum > 0,
      isOverAllowance: dayExpSum > dailyAllowanceThreshold,
      hasTasks: dayTasks.length > 0,
      hasPendingTasks: pendingTasks > 0,
      dateDetails: getDateDetails(dateStr),
    });
  }

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear(y => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth(m => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear(y => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth(m => m + 1);
    }
  };

  const handleTodayClick = () => {
    const [y, m] = getTodayDateString().split('-').map(Number);
    setViewYear(y);
    setViewMonth(m - 1);
    setSelectedDay(getTodayDateString());
  };

  // Selected Day Inspector Data
  const selectedDayItems = expenses.filter(e => e.date === selectedDay);
  const selectedDayExpSum = selectedDayItems
    .filter(e => e.type === 'EXPENSE' || (!e.type && !e.categoryId?.startsWith('cat-saving') && e.categoryId !== 'cat-income'))
    .reduce((sum, e) => sum + e.amount, 0);

  const selectedDayTasks = reminders.filter(r => (r.alertDate || r.dueDate) === selectedDay);
  const selectedDayDoneTasks = selectedDayTasks.filter(r => r.completed).length;
  const selectedDayOpenTasks = selectedDayTasks.length - selectedDayDoneTasks;

  const formatInspectorDate = (dateStr: string) => {
    const parts = dateStr.split('-');
    if (parts.length < 3) return dateStr;
    const m = parseInt(parts[1], 10);
    const d = parseInt(parts[2], 10);
    return `${d} ${SHORT_MONTH_NAMES[m - 1]}`;
  };

  const currentMonthPrefix = `${viewYear}-${(viewMonth + 1).toString().padStart(2, '0')}`;
  const khmerMonthHolidays = getCambodiaHolidaysForYear(viewYear)
    .filter(h => h.dateStr.startsWith(currentMonthPrefix))
    .map(h => ({ ...h, kind: 'KHMER' as const }));
  const worldMonthHolidays = WORLD_CELEBRATION_DAYS
    .filter(w => w.dateStr.startsWith(currentMonthPrefix))
    .map(w => ({ ...w, kind: 'WORLD' as const }));
  const fullMoonMonthDays = Object.entries(EXACT_BUDDHA_DAYS)
    .filter(([dateStr, label]) => dateStr.startsWith(currentMonthPrefix) && label.includes('Full Moon'))
    .map(([dateStr, label]) => ({ dateStr, nameEn: label, kind: 'MOON' as const }));
  const monthHolidays = [...khmerMonthHolidays, ...worldMonthHolidays, ...fullMoonMonthDays].sort((a, b) =>
    a.dateStr.localeCompare(b.dateStr)
  );
  const selectedDateDetails = getDateDetails(selectedDay);

  return (
    <div style={{ padding: '12px 14px', paddingBottom: '96px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {/* TOP HOLIDAY BENTO TILE: Khmer & World Holidays */}
      <div
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-glass)',
          borderRadius: '24px',
          padding: '14px 16px',
        }}
      >
        <button
          type="button"
          onClick={() => setIsHolidaysOpen(!isHolidaysOpen)}
          style={{
            width: '100%',
            background: 'none',
            border: 'none',
            padding: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            cursor: 'pointer',
            color: 'var(--text-primary)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '12px',
                backgroundColor: 'rgba(237, 108, 108, 0.14)',
                border: '1px solid rgba(237, 108, 108, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <KhmerHolidayIcon size={26} color="#ED6C6C" />
            </div>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '12px',
                backgroundColor: 'rgba(74, 153, 233, 0.14)',
                border: '1px solid rgba(74, 153, 233, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <WorldHolidayIcon size={26} color="#4A99E9" />
            </div>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '12px',
                backgroundColor: 'rgba(243, 168, 91, 0.14)',
                border: '1px solid rgba(243, 168, 91, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <BuddhaIcon size={26} color="#F3A85B" />
            </div>
            <span style={{ fontSize: '15px', fontWeight: 700 }}>Holidays</span>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                padding: '2px 7px',
                borderRadius: '6px',
                backgroundColor: 'var(--pill-bg)',
                color: 'var(--text-secondary)',
              }}
            >
              {monthHolidays.length}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {fullMoonMonthDays.length > 0 && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12px',
                  fontWeight: 700,
                  color: '#F3A85B',
                  backgroundColor: 'rgba(243, 168, 91, 0.14)',
                  border: '1px solid rgba(243, 168, 91, 0.35)',
                  borderRadius: '10px',
                  padding: '4px 9px',
                }}
              >
                <FullMoonIcon size={18} color="#F3A85B" />
                <span>{formatInspectorDate(fullMoonMonthDays[0].dateStr)}</span>
              </span>
            )}
            {isHolidaysOpen ? <ChevronUp size={16} color="var(--text-muted)" /> : <ChevronDown size={16} color="var(--text-muted)" />}
          </div>
        </button>

        {/* Compact Preview Row when collapsed or Full List when expanded */}
        {monthHolidays.length > 0 ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              marginTop: '10px',
            }}
          >
            {(isHolidaysOpen ? monthHolidays : monthHolidays.slice(0, 2)).map((h, idx) => {
              const isKhmer = h.kind === 'KHMER';
              const isMoon = h.kind === 'MOON';
              const accent = isKhmer ? '#ED6C6C' : isMoon ? '#F3A85B' : '#4A99E9';
              return (
                <button
                  key={`${h.dateStr}-${idx}`}
                  type="button"
                  onClick={() => setSelectedDay(h.dateStr)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '12px',
                    padding: '8px 10px',
                    borderRadius: '12px',
                    backgroundColor: 'var(--pill-bg)',
                    border: selectedDay === h.dateStr
                      ? `1px solid ${accent}`
                      : '1px solid var(--border-glass)',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {isKhmer ? (
                      <KhmerHolidayIcon size={28} color="#ED6C6C" />
                    ) : isMoon ? (
                      <FullMoonIcon size={28} color="#F3A85B" />
                    ) : (
                      <WorldHolidayIcon size={28} color="#4A99E9" />
                    )}
                    <span style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '13px' }}>{h.nameEn}</span>
                  </div>
                  <span
                    className="tabular-nums"
                    style={{
                      color: accent,
                      fontWeight: 700,
                      fontSize: '11px',
                    }}
                  >
                    {formatInspectorDate(h.dateStr)}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div style={{ marginTop: '8px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500 }}>
            Empty
          </div>
        )}
      </div>

      {/* TILE 1: Interactive Month Grid (24px outer radius matte card) */}
      <div
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-glass)',
          borderRadius: '24px',
          padding: '16px',
        }}
      >
        {/* Header: ChevronLeft / ChevronRight + 1-Word Month + Today Pill */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={prevMonth}
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '10px',
                backgroundColor: 'var(--pill-bg)',
                border: '1px solid var(--border-glass)',
                color: 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
              title="Previous"
            >
              <ChevronLeft size={16} />
            </button>

            <span style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
              {MONTH_NAMES[viewMonth]}
            </span>

            <button
              type="button"
              onClick={nextMonth}
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '10px',
                backgroundColor: 'var(--pill-bg)',
                border: '1px solid var(--border-glass)',
                color: 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
              title="Next"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <button
            type="button"
            onClick={handleTodayClick}
            style={{
              height: '30px',
              padding: '0 12px',
              borderRadius: '10px',
              backgroundColor: 'rgba(74, 153, 233, 0.14)',
              border: '1px solid #4A99E9',
              color: '#4A99E9',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Today
          </button>
        </div>

        {/* Weekday Header Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px', marginBottom: '6px' }}>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div
              key={day}
              style={{
                textAlign: 'center',
                fontSize: '11px',
                fontWeight: 600,
                color: 'var(--text-muted)',
                paddingBottom: '4px',
              }}
            >
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Grid Cells */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px' }}>
          {emptyLeadingCells.map((_, i) => (
            <div key={`empty-${i}`} style={{ minHeight: '54px' }} />
          ))}

          {days.map(d => {
            const isToday = d.dateStr === todayStr;
            const isSelected = d.dateStr === selectedDay;

            return (
              <button
                key={d.dateStr}
                type="button"
                onClick={() => setSelectedDay(d.dateStr)}
                style={{
                  minHeight: '54px',
                  borderRadius: '10px',
                  backgroundColor: isSelected
                    ? '#4A99E9'
                    : isToday
                    ? 'rgba(74, 153, 233, 0.14)'
                    : 'transparent',
                  border: isToday && !isSelected
                    ? '1px solid #4A99E9'
                    : '1px solid transparent',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px',
                  cursor: 'pointer',
                  padding: '4px 0',
                  position: 'relative',
                  transition: 'all 0.14s ease',
                }}
              >
                <span
                  className="tabular-nums"
                  style={{
                    fontSize: '14px',
                    fontWeight: isSelected || isToday ? 700 : 500,
                    color: isSelected
                      ? '#FFFFFF'
                      : isToday
                      ? '#4A99E9'
                      : d.dateDetails?.holiday?.isNational
                      ? '#ED6C6C'
                      : 'var(--text-primary)',
                    lineHeight: 1,
                  }}
                >
                  {d.dayNum}
                </span>

                {/* Max 2 Activity Dots (Spend + Tasks) */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px', height: '5px' }}>
                  {d.hasExpenses && (
                    <span
                      style={{
                        width: '4px',
                        height: '4px',
                        borderRadius: '50%',
                        backgroundColor: isSelected
                          ? '#FFFFFF'
                          : d.isOverAllowance
                          ? '#EC668C'
                          : '#F3A85B',
                      }}
                    />
                  )}
                  {d.hasTasks && (
                    <span
                      style={{
                        width: '4px',
                        height: '4px',
                        borderRadius: '50%',
                        backgroundColor: isSelected
                          ? 'rgba(255, 255, 255, 0.8)'
                          : d.hasPendingTasks
                          ? '#ED6C6C'
                          : '#6C7B8A',
                      }}
                    />
                  )}
                </div>

                {/* Khmer Holiday / World Holiday / Full Moon / Holy Day Marker */}
                {!isSelected && (d.dateDetails?.holiday || d.dateDetails?.worldDay || d.dateDetails?.isBuddhaDay || d.dateDetails?.culturalEvent) && (
                  <div style={{ position: 'absolute', top: '3px', right: '3px', opacity: 0.95 }}>
                    {d.dateDetails.buddhaDayName?.includes('Full Moon') ? (
                      <FullMoonIcon size={18} color="#F3A85B" />
                    ) : d.dateDetails.holiday ? (
                      <KhmerHolidayIcon size={18} color="#ED6C6C" />
                    ) : d.dateDetails.worldDay ? (
                      <WorldHolidayIcon size={18} color="#4A99E9" />
                    ) : d.dateDetails.culturalEvent ? (
                      <BenOfferingIcon size={17} />
                    ) : (
                      <BuddhaIcon size={17} color="#F3A85B" />
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* TILE 2: Day Inspector (24px outer radius matte card) */}
      <div
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-glass)',
          borderRadius: '24px',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        {/* Header: Selected ICT Date + Compact Log Button */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CalendarIcon size={16} color="#4A99E9" />
            <span style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
              {formatInspectorDate(selectedDay)}
            </span>
            {(selectedDateDetails?.holiday?.nameEn || selectedDateDetails?.worldDay?.nameEn || selectedDateDetails?.buddhaDayName) && (
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  color: selectedDateDetails.holiday ? '#ED6C6C' : selectedDateDetails.worldDay ? '#4A99E9' : '#F3A85B',
                  backgroundColor: selectedDateDetails.holiday
                    ? 'rgba(237, 108, 108, 0.14)'
                    : selectedDateDetails.worldDay
                    ? 'rgba(74, 153, 233, 0.14)'
                    : 'rgba(243, 168, 91, 0.14)',
                  padding: '3px 8px',
                  borderRadius: '8px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                {selectedDateDetails.buddhaDayName?.includes('Full Moon') ? (
                  <FullMoonIcon size={20} color="#F3A85B" />
                ) : selectedDateDetails.holiday ? (
                  <KhmerHolidayIcon size={20} color="#ED6C6C" />
                ) : selectedDateDetails.worldDay ? (
                  <WorldHolidayIcon size={20} color="#4A99E9" />
                ) : (
                  <BuddhaIcon size={20} color="#F3A85B" />
                )}
                <span>
                  {selectedDateDetails.holiday?.nameEn || selectedDateDetails.worldDay?.nameEn || selectedDateDetails.buddhaDayName}
                </span>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              if (onQuickLog) {
                onQuickLog(selectedDay);
              } else {
                setIsAddExpenseOpen(true);
              }
            }}
            style={{
              height: '32px',
              padding: '0 10px',
              borderRadius: '10px',
              backgroundColor: 'var(--pill-bg)',
              border: '1px solid var(--border-glass)',
              color: '#4A99E9',
              fontSize: '12px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              cursor: 'pointer',
            }}
          >
            <Plus size={14} strokeWidth={2.5} />
            <span>Log</span>
          </button>
        </div>

        {/* Two-Column Summary Strip (12px inner cards) */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <div
            style={{
              backgroundColor: 'var(--pill-bg)',
              borderRadius: '12px',
              border: '1px solid var(--border-glass)',
              padding: '10px 12px',
            }}
          >
            <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '2px' }}>
              Spent
            </div>
            <div className="tabular-nums" style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>
              {formatCurrency(selectedDayExpSum, currency)}
            </div>
          </div>

          <div
            style={{
              backgroundColor: 'var(--pill-bg)',
              borderRadius: '12px',
              border: '1px solid var(--border-glass)',
              padding: '10px 12px',
            }}
          >
            <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '2px' }}>
              Tasks
            </div>
            <div className="tabular-nums" style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ color: selectedDayOpenTasks > 0 ? '#ED6C6C' : 'var(--text-primary)' }}>
                {selectedDayOpenTasks} Open
              </span>
              <span style={{ color: 'var(--text-muted)', fontSize: '12px', fontWeight: 600 }}>
                {selectedDayDoneTasks} Done
              </span>
            </div>
          </div>
        </div>

        {/* Unified Feed: Day Transactions & Tasks */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {selectedDayItems.length === 0 && selectedDayTasks.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '18px 0', color: 'var(--text-muted)', fontSize: '13px', fontWeight: 500 }}>
              Empty
            </div>
          ) : (
            <>
              {/* Tasks for Selected Day */}
              {selectedDayTasks.map(task => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => toggleReminder(task.id)}
                  style={{
                    backgroundColor: 'var(--pill-bg)',
                    borderRadius: '12px',
                    border: '1px solid var(--border-glass)',
                    padding: '10px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {task.completed ? (
                      <CheckCircle2 size={16} color="#6C7B8A" />
                    ) : (
                      <Circle size={16} color="#ED6C6C" />
                    )}
                    <span
                      style={{
                        fontSize: '13px',
                        fontWeight: 600,
                        color: task.completed ? 'var(--text-muted)' : 'var(--text-primary)',
                        textDecoration: task.completed ? 'line-through' : 'none',
                      }}
                    >
                      {task.title}
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      color: task.completed ? '#6C7B8A' : '#ED6C6C',
                    }}
                  >
                    {task.dueTime || 'Task'}
                  </span>
                </button>
              ))}

              {/* Transactions for Selected Day */}
              {selectedDayItems.map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedExpenseForEdit(item)}
                  style={{
                    backgroundColor: 'var(--pill-bg)',
                    borderRadius: '12px',
                    border: '1px solid var(--border-glass)',
                    padding: '10px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(74, 153, 233, 0.14)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <CategoryIconRenderer icon={item.categoryIcon} size={14} color={item.categoryColor || '#4A99E9'} />
                    </div>
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {item.title}
                      </div>
                      {item.notes && (
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{item.notes}</div>
                      )}
                    </div>
                  </div>
                  <span className="tabular-nums" style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {formatCurrency(item.amount, currency)}
                  </span>
                </button>
              ))}
            </>
          )}
        </div>
      </div>

    </div>
  );
};
