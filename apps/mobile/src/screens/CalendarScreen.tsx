import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutAnimation,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  UIManager,
  View,
} from 'react-native';
import {
  Calendar as CalendarIcon,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Mail,
  MapPin,
  Moon,
  Plus,
  Star,
  X,
} from 'lucide-react-native';
import {
  buildGregorianMonthGrid,
  buildMisriMonthGrid,
  buildWeekRowForDate,
  calculateFatemiTimings,
  CalendarDayCell,
  CalendarEventItem,
  CalendarEventTag,
  CreateCalendarEventPayload,
  getTodayIsoDate,
  GREGORIAN_MONTHS,
  gregorianToJdn,
  gregorianToMisri,
  jdnToGregorian,
  MISRI_MONTHS,
  misriToGregorian,
  parseIsoDate,
  SalatName,
  toArabicIndic,
  WEEKDAY_NAMES_SHORT,
} from '@bohra-sphere/shared-types';
import {
  createEventRequest,
  deleteEventRequest,
  fetchEventsForRange,
} from '../api/calendarApi';
import { CreateCalendarEventScreen } from './CreateCalendarEventScreen';
import { SalatHorizontalBar } from '../components/calendar/SalatHorizontalBar';
import { ScheduleAgendaView } from '../components/calendar/ScheduleAgendaView';
import { YearOverviewGrid } from '../components/calendar/YearOverviewGrid';
import { AppText } from '../components/ui/AppText';
import { cn } from '../components/ui/cn';
import { hapticImpactLight, hapticSelection } from '../services/haptics';
import { ICON_SIZE, TOKENS } from '../theme/tokens';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type CalendarSubView = 'MONTH' | 'SCHEDULE' | 'YEAR';

interface Props {
  completedSalatsByDate: Record<string, Record<string, boolean>>;
  onToggleSalat: (isoDate: string, salat: SalatName) => void;
  onOpenEventsHub?: (selectedIsoDate: string) => void;
  onOpenLinkedTasbeeh?: (tasbeehId: string) => void;
  onOpenZiyaratTab?: () => void;
}

const CARD_THEMES: Record<
  CalendarEventTag,
  { bg: string; border: string; pillBg: string; pillText: string }
> = {
  [CalendarEventTag.MIQAAT]: {
    bg: '#fffbeb',
    border: '#f59e0b',
    pillBg: '#fef3c7',
    pillText: '#b45309',
  },
  [CalendarEventTag.WARAS]: {
    bg: '#fff7ed',
    border: '#ea580c',
    pillBg: '#ffedd5',
    pillText: '#c2410c',
  },
  [CalendarEventTag.BIRTHDAY]: {
    bg: '#eff6ff',
    border: '#3b82f6',
    pillBg: '#dbeafe',
    pillText: '#1d4ed8',
  },
  [CalendarEventTag.ANNIVERSARY]: {
    bg: '#f5f3ff',
    border: '#8b5cf6',
    pillBg: '#ede9fe',
    pillText: '#6d28d9',
  },
  [CalendarEventTag.MAJLIS]: {
    bg: '#f0faf4',
    border: '#2d6a4f',
    pillBg: '#d8f3dc',
    pillText: '#1b4d3e',
  },
  [CalendarEventTag.CUSTOM]: {
    bg: '#f0fdfa',
    border: '#0d9488',
    pillBg: '#ccfbf1',
    pillText: '#0f766e',
  },
};

export const CalendarScreen: React.FC<Props> = ({
  completedSalatsByDate,
  onToggleSalat,
  onOpenEventsHub,
  onOpenLinkedTasbeeh,
  onOpenZiyaratTab,
}) => {
  const [selectedMiqaatDetail, setSelectedMiqaatDetail] =
    useState<CalendarEventItem | null>(null);
  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const initialMisri = useMemo(() => gregorianToMisri(todayIso), [todayIso]);
  const initialGreg = useMemo(() => parseIsoDate(todayIso), [todayIso]);

  const [calendarMode, setCalendarMode] = useState<'MISRI' | 'GREGORIAN'>('MISRI');
  const [subView, setSubView] = useState<CalendarSubView>('MONTH');
  const [isWeekCollapsed, setIsWeekCollapsed] = useState(false);

  const [selectedIsoDate, setSelectedIsoDate] = useState<string>(todayIso);
  const [cursorMisriYear, setCursorMisriYear] = useState<number>(initialMisri.year);
  const [cursorMisriMonth, setCursorMisriMonth] = useState<number>(initialMisri.month);
  const [cursorGregYear, setCursorGregYear] = useState<number>(initialGreg.year);
  const [cursorGregMonth, setCursorGregMonth] = useState<number>(initialGreg.month);

  const [events, setEvents] = useState<CalendarEventItem[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<CalendarEventItem[]>([]);
  const [isSyncedWithApi, setIsSyncedWithApi] = useState<boolean>(false);
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);

  // Build active Month Grid and collapsed Week Row
  const monthCells: CalendarDayCell[] = useMemo(() => {
    return calendarMode === 'MISRI'
      ? buildMisriMonthGrid(cursorMisriYear, cursorMisriMonth, todayIso)
      : buildGregorianMonthGrid(cursorGregYear, cursorGregMonth, todayIso);
  }, [
    calendarMode,
    cursorMisriYear,
    cursorMisriMonth,
    cursorGregYear,
    cursorGregMonth,
    todayIso,
  ]);

  const weekCells: CalendarDayCell[] = useMemo(() => {
    return buildWeekRowForDate(selectedIsoDate, calendarMode, todayIso);
  }, [selectedIsoDate, calendarMode, todayIso]);

  const visibleCells = isWeekCollapsed ? weekCells : monthCells;

  // Fetch events covering both the visible grid AND upcoming 90 days for Schedule view
  const loadEvents = useCallback(async () => {
    if (monthCells.length === 0) return;
    const gridStart = monthCells[0].isoDate;
    const gridEnd = monthCells[monthCells.length - 1].isoDate;

    const todayParts = parseIsoDate(todayIso);
    const plus90Iso = jdnToGregorian(
      gregorianToJdn(todayParts.year, todayParts.month, todayParts.day) + 90,
    ).isoDate;

    const rangeStart = gridStart < todayIso ? gridStart : todayIso;
    const rangeEnd = gridEnd > plus90Iso ? gridEnd : plus90Iso;

    const res = await fetchEventsForRange(rangeStart, rangeEnd);
    setEvents(res.events);
    setUpcomingEvents(res.events.filter((e) => e.isoDate >= todayIso));
    setIsSyncedWithApi(res.fromBackend);
  }, [monthCells, todayIso]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  // Index events by YYYY-MM-DD for O(1) lookup per day cell
  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendarEventItem[]> = {};
    for (const ev of events) {
      if (!map[ev.isoDate]) {
        map[ev.isoDate] = [];
      }
      map[ev.isoDate].push(ev);
    }
    return map;
  }, [events]);

  const selectedDayEvents = eventsByDate[selectedIsoDate] || [];
  const selectedMisri = useMemo(() => gregorianToMisri(selectedIsoDate), [selectedIsoDate]);
  const selectedGreg = useMemo(() => parseIsoDate(selectedIsoDate), [selectedIsoDate]);

  // Calculate Fatemi Namaaz timings for selected date (Mumbai coords default)
  const salatSchedule = useMemo(() => {
    return calculateFatemiTimings(19.076, 72.8777, selectedIsoDate, 5.5);
  }, [selectedIsoDate]);

  const toggleCollapse = useCallback((nextState?: boolean) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsWeekCollapsed((prev) => (nextState !== undefined ? nextState : !prev));
  }, []);

  const syncCursorsToIso = useCallback((iso: string) => {
    const m = gregorianToMisri(iso);
    const g = parseIsoDate(iso);
    setCursorMisriYear(m.year);
    setCursorMisriMonth(m.month);
    setCursorGregYear(g.year);
    setCursorGregMonth(g.month);
  }, []);

  // Reference #2: Tapping the current/selected date shrinks the calendar to week view!
  const handlePressDayCell = (cell: CalendarDayCell) => {
    hapticSelection();

    if (cell.isoDate === selectedIsoDate) {
      toggleCollapse();
      return;
    }

    setSelectedIsoDate(cell.isoDate);
    syncCursorsToIso(cell.isoDate);
    // If day has events and user taps today/active date, smooth transition feels responsive
  };

  const handleJumpToday = () => {
    hapticImpactLight();
    setSelectedIsoDate(todayIso);
    syncCursorsToIso(todayIso);
    setSubView('MONTH');
    if (isWeekCollapsed) {
      toggleCollapse(false);
    }
  };

  const handleStepMonth = (delta: number) => {
    if (calendarMode === 'MISRI') {
      let nextM = cursorMisriMonth + delta;
      let nextY = cursorMisriYear;
      if (nextM > 12) {
        nextM = 1;
        nextY += 1;
      } else if (nextM < 1) {
        nextM = 12;
        nextY -= 1;
      }
      setCursorMisriYear(nextY);
      setCursorMisriMonth(nextM);
      const firstGreg = misriToGregorian(nextY, nextM, 1);
      setCursorGregYear(firstGreg.year);
      setCursorGregMonth(firstGreg.month);
    } else {
      let nextM = cursorGregMonth + delta;
      let nextY = cursorGregYear;
      if (nextM > 12) {
        nextM = 1;
        nextY += 1;
      } else if (nextM < 1) {
        nextM = 12;
        nextY -= 1;
      }
      setCursorGregYear(nextY);
      setCursorGregMonth(nextM);
      const firstMisri = gregorianToMisri(
        `${nextY}-${String(nextM).padStart(2, '0')}-01`,
      );
      setCursorMisriYear(firstMisri.year);
      setCursorMisriMonth(firstMisri.month);
    }
  };

  const handleStepYear = (delta: number) => {
    if (calendarMode === 'MISRI') {
      setCursorMisriYear((y) => y + delta);
    } else {
      setCursorGregYear((y) => y + delta);
    }
  };

  const handleSelectMonthFromYearView = (monthNum: number) => {
    if (calendarMode === 'MISRI') {
      setCursorMisriMonth(monthNum);
      const g = misriToGregorian(cursorMisriYear, monthNum, 1);
      setSelectedIsoDate(g.isoDate);
      setCursorGregYear(g.year);
      setCursorGregMonth(g.month);
    } else {
      setCursorGregMonth(monthNum);
      const iso = `${cursorGregYear}-${String(monthNum).padStart(2, '0')}-01`;
      setSelectedIsoDate(iso);
      const m = gregorianToMisri(iso);
      setCursorMisriYear(m.year);
      setCursorMisriMonth(m.month);
    }
    setIsWeekCollapsed(false);
    setSubView('MONTH');
  };

  const handleCreateEvent = async (payload: CreateCalendarEventPayload) => {
    await createEventRequest(payload);
    await loadEvents();
  };

  const handleDeleteEvent = async (id: string) => {
    hapticImpactLight();
    await deleteEventRequest(id);
    await loadEvents();
  };

  const currentMonthHeader = useMemo(() => {
    if (calendarMode === 'MISRI') {
      const meta = MISRI_MONTHS[cursorMisriMonth - 1];
      return {
        primary: `${meta?.name ?? ''} ${cursorMisriYear}H`,
        secondary: `${meta?.arabicName ?? ''} · ${toArabicIndic(cursorMisriYear)}هـ`,
      };
    }
    const gMeta = GREGORIAN_MONTHS[cursorGregMonth - 1];
    return {
      primary: `${gMeta?.name ?? ''} ${cursorGregYear}`,
      secondary: `${selectedMisri.monthName} ${selectedMisri.year}H`,
    };
  }, [
    calendarMode,
    cursorMisriMonth,
    cursorMisriYear,
    cursorGregMonth,
    cursorGregYear,
    selectedMisri,
  ]);

  if (showCreateModal) {
    return (
      <CreateCalendarEventScreen
        selectedIsoDate={selectedIsoDate}
        onBack={() => setShowCreateModal(false)}
        onSubmit={handleCreateEvent}
      />
    );
  }

  return (
    <View className="flex-1 bg-canvas">
      {/* Row 1: Compact Misri/Greg Toggle + Contextual Today + Add */}
      <View className="flex-row items-center justify-between px-5 pt-2.5 pb-2 gap-2">
        <View className="flex-row rounded-full bg-surface border border-hairline p-0.5">
          <Pressable
            onPress={() => setCalendarMode('MISRI')}
            className={cn(
              'flex-row items-center gap-1 rounded-full px-3 py-1.5',
              calendarMode === 'MISRI' && 'bg-brand',
            )}
          >
            <Moon
              size={13}
              color={calendarMode === 'MISRI' ? TOKENS.surface : TOKENS.muted}
            />
            <AppText
              className={cn(
                'text-xs font-inter-medium',
                calendarMode === 'MISRI' ? 'text-white' : 'text-ink',
              )}
            >
              Misri
            </AppText>
          </Pressable>
          <Pressable
            onPress={() => setCalendarMode('GREGORIAN')}
            className={cn(
              'flex-row items-center gap-1 rounded-full px-3 py-1.5',
              calendarMode === 'GREGORIAN' && 'bg-brand',
            )}
          >
            <CalendarIcon
              size={13}
              color={calendarMode === 'GREGORIAN' ? TOKENS.surface : TOKENS.muted}
            />
            <AppText
              className={cn(
                'text-xs font-inter-medium',
                calendarMode === 'GREGORIAN' ? 'text-white' : 'text-ink',
              )}
            >
              Greg
            </AppText>
          </Pressable>
        </View>

        <View className="flex-row items-center gap-2">
          {subView === 'MONTH' && (
            <Pressable
              onPress={handleJumpToday}
              hitSlop={8}
              className="min-h-touch rounded-full bg-surface border border-hairline px-3 py-1.5 items-center justify-center active:opacity-75"
            >
              <AppText className="text-xs font-inter-medium text-ink">Today</AppText>
            </Pressable>
          )}

          <Pressable
            onPress={() => setShowCreateModal(true)}
            hitSlop={8}
            className="min-h-touch min-w-touch rounded-full bg-brand items-center justify-center active:opacity-80"
          >
            <Plus size={18} color={TOKENS.surface} />
          </Pressable>
        </View>
      </View>

      {/* Row 2: Unified Compact Segmented Control (Calendar | Schedule | Year) */}
      <View className="px-5 pb-2.5">
        <View className="flex-row rounded-xl bg-surface border border-hairline p-1 gap-1">
          {(
            [
              { key: 'MONTH', label: 'Calendar' },
              { key: 'SCHEDULE', label: 'Schedule' },
              { key: 'YEAR', label: 'Year' },
            ] as const
          ).map((tab) => {
            const active = subView === tab.key;
            if (showCreateModal) {
    return (
      <CreateCalendarEventScreen
        selectedIsoDate={selectedIsoDate}
        onBack={() => setShowCreateModal(false)}
        onSubmit={handleCreateEvent}
      />
    );
  }

  return (
              <Pressable
                key={tab.key}
                onPress={() => setSubView(tab.key)}
                className={cn(
                  'flex-1 rounded-lg py-2 items-center justify-center active:opacity-80',
                  active && 'bg-brand',
                )}
              >
                <AppText
                  className={cn(
                    'text-xs font-inter-medium',
                    active ? 'text-white' : 'text-muted',
                  )}
                >
                  {tab.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Main View Body */}
      {subView === 'YEAR' ? (
        <YearOverviewGrid
          calendarMode={calendarMode}
          displayYear={calendarMode === 'MISRI' ? cursorMisriYear : cursorGregYear}
          todayIso={todayIso}
          onChangeYear={handleStepYear}
          onSelectMonth={handleSelectMonthFromYearView}
        />
      ) : subView === 'SCHEDULE' ? (
        <ScheduleAgendaView
          events={upcomingEvents}
          calendarMode={calendarMode}
          onAddEvent={() => setShowCreateModal(true)}
          onSelectDateFromSchedule={(iso) => {
            setSelectedIsoDate(iso);
            syncCursorsToIso(iso);
            setSubView('MONTH');
          }}
        />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerClassName="px-5 pb-8 gap-4"
        >
          {/* Calendar Card */}
          <View className="rounded-xl bg-surface border border-hairline p-4 gap-3">
            {/* Month Stepper Header */}
            <View className="flex-row items-center justify-between">
              <Pressable
                onPress={() => handleStepMonth(-1)}
                hitSlop={8}
                className="min-h-touch min-w-touch rounded-lg bg-canvas border border-hairline items-center justify-center active:opacity-75"
              >
                <ChevronLeft size={18} color={TOKENS.ink} />
              </Pressable>

              <Pressable
                onPress={() => toggleCollapse()}
                className="flex-1 items-center px-2 active:opacity-75"
              >
                <AppText className="text-base font-inter-semibold text-ink">
                  {currentMonthHeader.primary}
                </AppText>
                <AppText className="text-xs text-muted">
                  {currentMonthHeader.secondary}
                </AppText>
              </Pressable>

              <Pressable
                onPress={() => handleStepMonth(1)}
                hitSlop={8}
                className="min-h-touch min-w-touch rounded-lg bg-canvas border border-hairline items-center justify-center active:opacity-75"
              >
                <ChevronRight size={18} color={TOKENS.ink} />
              </Pressable>
            </View>

            {/* Weekday Header */}
            <View className="flex-row">
              {WEEKDAY_NAMES_SHORT.map((dayName) => (
                <AppText
                  key={dayName}
                  className="flex-1 text-center text-xs font-inter-medium text-muted"
                >
                  {dayName}
                </AppText>
              ))}
            </View>

            {/* Month Grid OR Shrunk 7-Day Week Row */}
            <View className="flex-row flex-wrap">
              {visibleCells.map((cell) => {
                const isSelected = cell.isoDate === selectedIsoDate;
                const cellEvents = eventsByDate[cell.isoDate] || [];
                const hasMiqaat = cellEvents.some((e) => e.isSystemMiqaat);
                const personalDots = cellEvents
                  .filter((e) => !e.isSystemMiqaat)
                  .slice(0, 3);

                const primaryLabel =
                  calendarMode === 'MISRI'
                    ? `${cell.misri.arabicDay}`
                    : `${cell.gregorian.day}`;

                const secondaryLabel =
                  calendarMode === 'MISRI'
                    ? cell.gregorian.day === 1 || cell.misri.day === 1
                      ? `${cell.gregorian.day} ${cell.gregorian.monthShortName}`
                      : `${cell.gregorian.day}`
                    : cell.misri.day === 1
                      ? `١ ${cell.misri.monthShortName}`
                      : `${cell.misri.arabicDay}`;

                if (showCreateModal) {
    return (
      <CreateCalendarEventScreen
        selectedIsoDate={selectedIsoDate}
        onBack={() => setShowCreateModal(false)}
        onSubmit={handleCreateEvent}
      />
    );
  }

  return (
                  <Pressable
                    key={cell.isoDate}
                    onPress={() => handlePressDayCell(cell)}
                    style={{ width: '14.285%' }}
                    className={cn(
                      'py-2 px-1 items-center rounded-lg gap-0.5 active:opacity-75',
                      !cell.isCurrentMonth && !isWeekCollapsed && 'opacity-40',
                      cell.isToday && !isSelected && 'bg-slate-100',
                      isSelected && 'bg-brand',
                    )}
                  >
                    <View className="flex-row items-center gap-0.5">
                      {hasMiqaat ? (
                        <View
                          className={cn(
                            'w-1.5 h-1.5 rounded-full',
                            isSelected ? 'bg-white' : 'bg-cobalt',
                          )}
                        />
                      ) : null}

                      <AppText
                        className={cn(
                          'text-sm font-inter-semibold tabular-nums',
                          isSelected
                            ? 'text-white'
                            : cell.isToday
                              ? 'text-cobalt'
                              : 'text-ink',
                        )}
                      >
                        {primaryLabel}
                      </AppText>
                    </View>

                    <AppText
                      numberOfLines={1}
                      className={cn(
                        'text-xs tabular-nums',
                        isSelected ? 'text-slate-200' : 'text-muted',
                      )}
                    >
                      {secondaryLabel}
                    </AppText>

                    <View className="flex-row gap-0.5 h-1.5 items-center">
                      {personalDots.map((pe) => (
                        <View
                          key={pe.id}
                          className={cn(
                            'w-1 h-1 rounded-full',
                            isSelected ? 'bg-white' : 'bg-slate-500',
                          )}
                        />
                      ))}
                    </View>
                  </Pressable>
                );
              })}
            </View>

            {/* Shrink / Expand Handle Bar */}
            <Pressable
              onPress={() => toggleCollapse()}
              className="items-center pt-1 gap-1 active:opacity-75"
            >
              <View className="w-10 h-1 rounded-full bg-hairline" />
              <View className="flex-row items-center gap-1">
                {isWeekCollapsed ? (
                  <ChevronDown size={14} color={TOKENS.muted} />
                ) : (
                  <ChevronUp size={14} color={TOKENS.muted} />
                )}
                <AppText className="text-xs text-muted">
                  {isWeekCollapsed
                    ? 'Show Full Month Grid'
                    : 'Tap to shrink for events'}
                </AppText>
              </View>
            </Pressable>
          </View>

          {/* Horizontal Namaaz Times Scroll Bar */}
          <SalatHorizontalBar
            slots={salatSchedule.slots}
            completedNames={completedSalatsByDate[selectedIsoDate] || {}}
            onToggleComplete={(salatName) => onToggleSalat(selectedIsoDate, salatName)}
          />

          {/* Selected Date Summary + Events Header */}
          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-1">
              <AppText className="text-lg font-inter-semibold tracking-tight text-ink tabular-nums">
                {selectedMisri.day} {selectedMisri.monthName} {selectedMisri.year}H
              </AppText>
              <AppText className="text-sm text-muted tabular-nums">
                {selectedGreg.day}{' '}
                {GREGORIAN_MONTHS[selectedGreg.month - 1]?.name} {selectedGreg.year} ·{' '}
                {isSyncedWithApi ? 'Synced with DB' : 'Offline Misri Engine'}
              </AppText>
            </View>

            <Pressable
              onPress={() => setShowCreateModal(true)}
              className="min-h-touch rounded-full bg-brand px-3.5 py-2 flex-row items-center gap-1.5 active:opacity-80"
            >
              <Plus size={16} color={TOKENS.surface} />
              <AppText className="text-xs font-inter-medium text-white">
                Add Event
              </AppText>
            </Pressable>
          </View>

          {/* Events Cards for Selected Date */}
          {selectedDayEvents.length === 0 ? (
            <View className="rounded-xl bg-surface border border-hairline p-5 items-center gap-2">
              <Moon size={ICON_SIZE} color={TOKENS.muted} />
              <AppText className="text-base font-inter-medium text-ink">
                No events on this day
              </AppText>
              <AppText className="text-sm text-muted text-center">
                Add a Waras, Birthday, Anniversary, or Darees — tracked automatically on
                Misri & Gregorian calendars.
              </AppText>
            </View>
          ) : (
            selectedDayEvents.map((ev) => {
              const hasRichMiqaatDetails = Boolean(
                ev.isSystemMiqaat &&
                  (ev.description ||
                    ev.recommendedAmal ||
                    ev.linkedTasbeehId ||
                    ev.linkedZiyaratSlug),
              );
              if (showCreateModal) {
    return (
      <CreateCalendarEventScreen
        selectedIsoDate={selectedIsoDate}
        onBack={() => setShowCreateModal(false)}
        onSubmit={handleCreateEvent}
      />
    );
  }

  return (
                <Pressable
                  key={ev.id}
                  onPress={() => {
                    if (ev.isSystemMiqaat) {
                      setSelectedMiqaatDetail(ev);
                    }
                  }}
                  className="rounded-xl bg-surface border border-hairline p-4 gap-2 active:opacity-85"
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <View
                      className={cn(
                        'flex-row items-center gap-1 rounded-full px-2.5 py-1',
                        ev.isSystemMiqaat ? 'bg-emerald-50' : 'bg-slate-100',
                      )}
                    >
                      {ev.isSystemMiqaat && <Star size={12} color="#065F46" />}
                      <AppText
                        className={cn(
                          'text-xs font-inter-medium',
                          ev.isSystemMiqaat ? 'text-emerald-800' : 'text-slate-700',
                        )}
                      >
                        {ev.isSystemMiqaat ? 'Dawat Miqaat' : ev.tag}
                      </AppText>
                    </View>

                    <View className="flex-row items-center gap-2">
                      <AppText className="text-xs font-inter-medium text-muted tabular-nums">
                        {ev.isAllDay
                          ? 'All Day'
                          : `${ev.startTime || ''}${ev.endTime ? ` – ${ev.endTime}` : ''}`}
                      </AppText>
                      {!ev.isSystemMiqaat && (
                        <Pressable
                          onPress={() => handleDeleteEvent(ev.id)}
                          hitSlop={8}
                          className="min-h-touch min-w-touch items-center justify-center rounded-full active:opacity-75"
                        >
                          <X size={16} color={TOKENS.muted} />
                        </Pressable>
                      )}
                    </View>
                  </View>

                  <AppText className="text-base font-inter-medium text-ink">
                    {ev.title}
                  </AppText>

                  {ev.subtitle || ev.location ? (
                    <View className="flex-row items-center gap-1.5">
                      <MapPin size={14} color={TOKENS.muted} />
                      <AppText className="text-sm text-muted flex-1">
                        {ev.location || ev.subtitle}
                      </AppText>
                    </View>
                  ) : null}

                  {ev.description ? (
                    <AppText className="text-sm text-muted" numberOfLines={2}>
                      {ev.description}
                    </AppText>
                  ) : null}

                  {ev.recommendedAmal ? (
                    <AppText
                      className="text-sm font-inter-medium text-ink"
                      numberOfLines={2}
                    >
                      Amal: {ev.recommendedAmal}
                    </AppText>
                  ) : null}

                  {ev.notes ? (
                    <AppText className="text-sm text-muted">{ev.notes}</AppText>
                  ) : null}

                  {hasRichMiqaatDetails && (
                    <View className="flex-row items-center gap-1 pt-1">
                      <AppText className="text-xs font-inter-medium text-ink">
                        Tap for full Miqaat details & Amal
                      </AppText>
                      <ChevronRight size={14} color={TOKENS.muted} />
                    </View>
                  )}
                </Pressable>
              );
            })
          )}
        </ScrollView>
      )}

      {/* Admin-Enriched Miqaat Detail Sheet */}
      <Modal
        visible={!!selectedMiqaatDetail}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedMiqaatDetail(null)}
      >
        <View className="flex-1 bg-ink/40 justify-end">
          <View className="bg-surface rounded-t-3xl p-5 max-h-[80%]">
            {selectedMiqaatDetail && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View className="flex-row items-center justify-between mb-3">
                  <View className="flex-row items-center gap-1.5">
                    <Star size={14} color="#065F46" />
                    <AppText className="text-xs font-inter-medium uppercase tracking-wider text-emerald-800">
                      Dawat Miqaat · {selectedMiqaatDetail.hijriFormatted}
                    </AppText>
                  </View>
                  <Pressable
                    onPress={() => setSelectedMiqaatDetail(null)}
                    hitSlop={8}
                    className="min-h-touch min-w-touch rounded-full bg-canvas border border-hairline items-center justify-center"
                  >
                    <X size={18} color={TOKENS.ink} />
                  </Pressable>
                </View>

                <AppText className="text-xl font-inter-semibold text-ink mb-1">
                  {selectedMiqaatDetail.title}
                </AppText>

                {selectedMiqaatDetail.subtitle ? (
                  <AppText className="text-sm text-muted mb-4">
                    {selectedMiqaatDetail.subtitle}
                  </AppText>
                ) : null}

                {selectedMiqaatDetail.description ? (
                  <View className="rounded-xl bg-canvas border border-hairline p-4 mb-3 gap-1">
                    <AppText className="text-xs font-inter-medium uppercase tracking-wider text-muted">
                      Significance & Context
                    </AppText>
                    <AppText className="text-sm text-ink leading-relaxed">
                      {selectedMiqaatDetail.description}
                    </AppText>
                  </View>
                ) : null}

                {selectedMiqaatDetail.recommendedAmal ? (
                  <View className="rounded-xl bg-emerald-50 border border-hairline p-4 mb-4 gap-1">
                    <AppText className="text-xs font-inter-medium uppercase tracking-wider text-emerald-800">
                      Recommended Amal & Wazaif
                    </AppText>
                    <AppText className="text-sm text-emerald-900 leading-relaxed">
                      {selectedMiqaatDetail.recommendedAmal}
                    </AppText>
                  </View>
                ) : null}

                <View className="flex-row gap-3 flex-wrap">
                  {selectedMiqaatDetail.linkedTasbeehId && onOpenLinkedTasbeeh && (
                    <Pressable
                      onPress={() => {
                        const tId = selectedMiqaatDetail.linkedTasbeehId!;
                        setSelectedMiqaatDetail(null);
                        onOpenLinkedTasbeeh(tId);
                      }}
                      className="min-h-touch rounded-xl bg-brand px-4 py-2.5 flex-row items-center gap-1.5 active:opacity-80"
                    >
                      <AppText className="text-sm font-inter-medium text-white">
                        Open Linked Tasbeeh
                      </AppText>
                      <ChevronRight size={16} color={TOKENS.surface} />
                    </Pressable>
                  )}

                  {selectedMiqaatDetail.linkedZiyaratSlug && onOpenZiyaratTab && (
                    <Pressable
                      onPress={() => {
                        setSelectedMiqaatDetail(null);
                        onOpenZiyaratTab();
                      }}
                      className="min-h-touch rounded-xl bg-canvas border border-hairline px-4 py-2.5 flex-row items-center gap-1.5 active:opacity-80"
                    >
                      <AppText className="text-sm font-inter-medium text-ink">
                        View Shrine in Ziyarat
                      </AppText>
                      <ChevronRight size={16} color={TOKENS.ink} />
                    </Pressable>
                  )}
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

    </View>
  );
};

