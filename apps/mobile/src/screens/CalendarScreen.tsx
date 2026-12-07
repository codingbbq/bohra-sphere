import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutAnimation,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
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
import { CreateEventModal } from '../components/calendar/CreateEventModal';
import { SalatHorizontalBar } from '../components/calendar/SalatHorizontalBar';
import { ScheduleAgendaView } from '../components/calendar/ScheduleAgendaView';
import { YearOverviewGrid } from '../components/calendar/YearOverviewGrid';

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
    try {
      Haptics.selectionAsync();
    } catch {}

    if (cell.isoDate === selectedIsoDate) {
      toggleCollapse();
      return;
    }

    setSelectedIsoDate(cell.isoDate);
    syncCursorsToIso(cell.isoDate);
    // If day has events and user taps today/active date, smooth transition feels responsive
  };

  const handleJumpToday = () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}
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
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch {}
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

  return (
    <View style={styles.container}>
      {/* Top Action Bar: Misri/Gregorian Switcher + Today + Add Event */}
      <View style={styles.topControlsRow}>
        <View style={styles.modeTogglePill}>
          <TouchableOpacity
            onPress={() => setCalendarMode('MISRI')}
            style={[
              styles.modeSegment,
              calendarMode === 'MISRI' && styles.modeSegmentActive,
            ]}
          >
            <Text
              style={[
                styles.modeSegmentText,
                calendarMode === 'MISRI' && styles.modeSegmentTextActive,
              ]}
            >
              🌙 Misri
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setCalendarMode('GREGORIAN')}
            style={[
              styles.modeSegment,
              calendarMode === 'GREGORIAN' && styles.modeSegmentActive,
            ]}
          >
            <Text
              style={[
                styles.modeSegmentText,
                calendarMode === 'GREGORIAN' && styles.modeSegmentTextActive,
              ]}
            >
              📅 Gregorian
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.rightQuickActions}>
          {onOpenEventsHub && (
            <TouchableOpacity
              onPress={() => onOpenEventsHub(selectedIsoDate)}
              style={styles.invitesBtn}
            >
              <Text style={styles.invitesBtnText}>✉️ Invites</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity onPress={handleJumpToday} style={styles.todayBtn}>
            <Text style={styles.todayBtnText}>Today</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setShowCreateModal(true)}
            style={styles.plusBtn}
          >
            <Text style={styles.plusBtnText}>＋</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Sub-View Tabs: Month (#1/#2) | Schedule (#5) | Year (#4) */}
      <View style={styles.subViewTabs}>
        {(
          [
            { key: 'MONTH', label: 'Calendar' },
            { key: 'SCHEDULE', label: 'Schedule' },
            { key: 'YEAR', label: 'Full Year' },
          ] as const
        ).map((tab) => (
          <TouchableOpacity
            key={tab.key}
            onPress={() => setSubView(tab.key)}
            style={[styles.subTab, subView === tab.key && styles.subTabActive]}
          >
            <Text
              style={[styles.subTabText, subView === tab.key && styles.subTabTextActive]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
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
          contentContainerStyle={styles.monthScrollContent}
        >
          {/* Calendar Card (Mumineen Calendar + Collapsible Week Strip #1 & #2) */}
          <View style={styles.calendarCard}>
            {/* Month Stepper Header */}
            <View style={styles.monthNavRow}>
              <TouchableOpacity
                onPress={() => handleStepMonth(-1)}
                style={styles.monthArrowBtn}
              >
                <Text style={styles.monthArrowText}>‹</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => toggleCollapse()}
                style={styles.monthCenterTitles}
              >
                <Text style={styles.monthPrimaryTitle}>{currentMonthHeader.primary}</Text>
                <Text style={styles.monthSecondaryTitle}>
                  {currentMonthHeader.secondary}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleStepMonth(1)}
                style={styles.monthArrowBtn}
              >
                <Text style={styles.monthArrowText}>›</Text>
              </TouchableOpacity>
            </View>

            {/* Weekday Header */}
            <View style={styles.weekdaysHeader}>
              {WEEKDAY_NAMES_SHORT.map((dayName) => (
                <Text key={dayName} style={styles.weekdayHeaderCell}>
                  {dayName}
                </Text>
              ))}
            </View>

            {/* Month Grid OR Shrunk 7-Day Week Row */}
            <View style={styles.cellsGrid}>
              {visibleCells.map((cell) => {
                const isSelected = cell.isoDate === selectedIsoDate;
                const cellEvents = eventsByDate[cell.isoDate] || [];
                const hasMiqaat = cellEvents.some((e) => e.isSystemMiqaat);
                const personalDots = cellEvents.filter((e) => !e.isSystemMiqaat).slice(0, 3);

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

                return (
                  <TouchableOpacity
                    key={cell.isoDate}
                    activeOpacity={0.75}
                    onPress={() => handlePressDayCell(cell)}
                    style={[
                      styles.dayCell,
                      !cell.isCurrentMonth && !isWeekCollapsed && styles.dayCellMuted,
                      cell.isToday && !isSelected && styles.dayCellToday,
                      isSelected && styles.dayCellSelected,
                    ]}
                  >
                    <View style={styles.dayTopRow}>
                      {/* Mumineen-style golden circle badge when day has a Bohra Miqaat */}
                      {hasMiqaat ? (
                        <View
                          style={[
                            styles.miqaatRing,
                            isSelected && styles.miqaatRingOnSelected,
                          ]}
                        />
                      ) : (
                        <View style={styles.miqaatRingSpacer} />
                      )}

                      <Text
                        style={[
                          styles.primaryDayText,
                          !cell.isCurrentMonth && !isWeekCollapsed && styles.mutedText,
                          cell.isToday && !isSelected && styles.todayPrimaryText,
                          isSelected && styles.selectedPrimaryText,
                        ]}
                      >
                        {primaryLabel}
                      </Text>
                    </View>

                    <Text
                      numberOfLines={1}
                      style={[
                        styles.secondaryDayText,
                        isSelected && styles.selectedSecondaryText,
                      ]}
                    >
                      {secondaryLabel}
                    </Text>

                    {/* Personal Event Dots */}
                    <View style={styles.dotsRow}>
                      {personalDots.map((pe) => (
                        <View
                          key={pe.id}
                          style={[
                            styles.eventDot,
                            {
                              backgroundColor: isSelected
                                ? '#ffffff'
                                : pe.colorHex || '#2563eb',
                            },
                          ]}
                        />
                      ))}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Shrink / Expand Handle Bar (Reference #2) */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => toggleCollapse()}
              style={styles.collapseHandleBar}
            >
              <View style={styles.grabberPill} />
              <Text style={styles.collapseHintText}>
                {isWeekCollapsed
                  ? '▼ Show Full Month Grid'
                  : '▲ Tap selected date or here to shrink for events'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Horizontal Namaaz Times Scroll Bar (Reference #6) */}
          <SalatHorizontalBar
            slots={salatSchedule.slots}
            completedNames={completedSalatsByDate[selectedIsoDate] || {}}
            onToggleComplete={(salatName) => onToggleSalat(selectedIsoDate, salatName)}
          />

          {/* Selected Date Summary + Events Header */}
          <View style={styles.dayAgendaHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.dayAgendaTitle}>
                {selectedMisri.day} {selectedMisri.monthName} {selectedMisri.year}H
              </Text>
              <Text style={styles.dayAgendaSub}>
                {selectedGreg.day}{' '}
                {GREGORIAN_MONTHS[selectedGreg.month - 1]?.name} {selectedGreg.year} ·{' '}
                {isSyncedWithApi ? 'Synced with DB' : 'Offline Misri Engine'}
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => setShowCreateModal(true)}
              style={styles.inlineAddBtn}
            >
              <Text style={styles.inlineAddBtnText}>+ Add Event</Text>
            </TouchableOpacity>
          </View>

          {/* Events Cards for Selected Date (Reference #1 & #2 tinted cards) */}
          {selectedDayEvents.length === 0 ? (
            <View style={styles.noEventsCard}>
              <Text style={styles.noEventsEmoji}>🌙</Text>
              <Text style={styles.noEventsTitle}>No events on this day</Text>
              <Text style={styles.noEventsSub}>
                Add a Waras, Birthday, Anniversary, or Darees — tracked automatically on
                Misri & Gregorian calendars.
              </Text>
            </View>
          ) : (
            selectedDayEvents.map((ev) => {
              const theme = CARD_THEMES[ev.tag] || CARD_THEMES[CalendarEventTag.CUSTOM];
              const hasRichMiqaatDetails = Boolean(
                ev.isSystemMiqaat &&
                  (ev.description ||
                    ev.recommendedAmal ||
                    ev.linkedTasbeehId ||
                    ev.linkedZiyaratSlug),
              );
              return (
                <TouchableOpacity
                  key={ev.id}
                  activeOpacity={ev.isSystemMiqaat ? 0.85 : 1}
                  onPress={() => {
                    if (ev.isSystemMiqaat) {
                      setSelectedMiqaatDetail(ev);
                    }
                  }}
                  style={[
                    styles.eventCard,
                    { backgroundColor: theme.bg, borderColor: theme.border },
                  ]}
                >
                  <View style={styles.eventCardTop}>
                    <View style={[styles.tagBadge, { backgroundColor: theme.pillBg }]}>
                      <Text style={[styles.tagBadgeText, { color: theme.pillText }]}>
                        {ev.isSystemMiqaat ? '★ DAWAT MIQAAT' : ev.tag}
                      </Text>
                    </View>

                    <View style={styles.eventRightActions}>
                      <View style={styles.timePill}>
                        <Text style={styles.timePillText}>
                          {ev.isAllDay
                            ? 'All Day'
                            : `${ev.startTime || ''}${ev.endTime ? ` – ${ev.endTime}` : ''}`}
                        </Text>
                      </View>
                      {!ev.isSystemMiqaat && (
                        <TouchableOpacity
                          onPress={() => handleDeleteEvent(ev.id)}
                          style={styles.deleteBtn}
                        >
                          <Text style={styles.deleteBtnText}>✕</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>

                  <Text style={styles.eventCardTitle}>{ev.title}</Text>

                  {ev.subtitle || ev.location ? (
                    <Text style={styles.eventCardSub}>
                      📍 {ev.location || ev.subtitle}
                    </Text>
                  ) : null}

                  {ev.description ? (
                    <Text style={styles.eventCardNotes} numberOfLines={2}>
                      {ev.description}
                    </Text>
                  ) : null}

                  {ev.recommendedAmal ? (
                    <Text
                      style={[
                        styles.eventCardNotes,
                        { color: '#1b4d3e', fontWeight: '700', marginTop: 4 },
                      ]}
                      numberOfLines={2}
                    >
                      📿 Amal: {ev.recommendedAmal}
                    </Text>
                  ) : null}

                  {ev.notes ? <Text style={styles.eventCardNotes}>{ev.notes}</Text> : null}

                  {hasRichMiqaatDetails && (
                    <Text
                      style={{
                        fontSize: 11.5,
                        fontWeight: '800',
                        color: '#b45309',
                        marginTop: 6,
                      }}
                    >
                      Tap for full Miqaat details & Amal ›
                    </Text>
                  )}
                </TouchableOpacity>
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
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(15,23,42,0.45)',
            justifyContent: 'flex-end',
          }}
        >
          <View
            style={{
              backgroundColor: '#ffffff',
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              padding: 22,
              maxHeight: '80%',
            }}
          >
            {selectedMiqaatDetail && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 10,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '900',
                      color: '#b45309',
                      letterSpacing: 0.6,
                    }}
                  >
                    ★ DAWAT MIQAAT · {selectedMiqaatDetail.hijriFormatted}
                  </Text>
                  <TouchableOpacity
                    onPress={() => setSelectedMiqaatDetail(null)}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 999,
                      backgroundColor: '#f3f4f6',
                    }}
                  >
                    <Text style={{ fontWeight: '800', color: '#111827' }}>✕</Text>
                  </TouchableOpacity>
                </View>

                <Text
                  style={{
                    fontSize: 20,
                    fontWeight: '900',
                    color: '#1b4d3e',
                    marginBottom: 4,
                  }}
                >
                  {selectedMiqaatDetail.title}
                </Text>

                {selectedMiqaatDetail.subtitle ? (
                  <Text style={{ fontSize: 13.5, color: '#4b5563', marginBottom: 14 }}>
                    {selectedMiqaatDetail.subtitle}
                  </Text>
                ) : null}

                {selectedMiqaatDetail.description ? (
                  <View
                    style={{
                      backgroundColor: '#f8fafc',
                      borderRadius: 14,
                      padding: 14,
                      marginBottom: 12,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '800',
                        color: '#64748b',
                        marginBottom: 4,
                      }}
                    >
                      SIGNIFICANCE & CONTEXT
                    </Text>
                    <Text style={{ fontSize: 13.5, color: '#1f2937', lineHeight: 20 }}>
                      {selectedMiqaatDetail.description}
                    </Text>
                  </View>
                ) : null}

                {selectedMiqaatDetail.recommendedAmal ? (
                  <View
                    style={{
                      backgroundColor: '#f0fdf4',
                      borderWidth: 1,
                      borderColor: '#bbf7d0',
                      borderRadius: 14,
                      padding: 14,
                      marginBottom: 14,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '800',
                        color: '#166534',
                        marginBottom: 4,
                      }}
                    >
                      📿 RECOMMENDED AMAL & WAZAIF
                    </Text>
                    <Text style={{ fontSize: 13.5, color: '#14532d', lineHeight: 20 }}>
                      {selectedMiqaatDetail.recommendedAmal}
                    </Text>
                  </View>
                ) : null}

                <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                  {selectedMiqaatDetail.linkedTasbeehId && onOpenLinkedTasbeeh && (
                    <TouchableOpacity
                      onPress={() => {
                        const tId = selectedMiqaatDetail.linkedTasbeehId!;
                        setSelectedMiqaatDetail(null);
                        onOpenLinkedTasbeeh(tId);
                      }}
                      style={{
                        backgroundColor: '#1b4d3e',
                        paddingHorizontal: 16,
                        paddingVertical: 11,
                        borderRadius: 12,
                      }}
                    >
                      <Text style={{ color: '#ffffff', fontWeight: '800', fontSize: 13 }}>
                        📿 Open Linked Tasbeeh ›
                      </Text>
                    </TouchableOpacity>
                  )}

                  {selectedMiqaatDetail.linkedZiyaratSlug && onOpenZiyaratTab && (
                    <TouchableOpacity
                      onPress={() => {
                        setSelectedMiqaatDetail(null);
                        onOpenZiyaratTab();
                      }}
                      style={{
                        backgroundColor: '#fef3c7',
                        paddingHorizontal: 16,
                        paddingVertical: 11,
                        borderRadius: 12,
                      }}
                    >
                      <Text style={{ color: '#92400e', fontWeight: '800', fontSize: 13 }}>
                        🕌 View Shrine in Ziyarat ›
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Create Event Modal Sheet (Reference #3) */}
      <CreateEventModal
        visible={showCreateModal}
        selectedIsoDate={selectedIsoDate}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleCreateEvent}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 14,
    paddingTop: 12,
  },
  topControlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modeTogglePill: {
    flexDirection: 'row',
    backgroundColor: '#e5e7eb',
    borderRadius: 999,
    padding: 3,
  },
  modeSegment: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  modeSegmentActive: {
    backgroundColor: '#1b4d3e',
  },
  modeSegmentText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#4b5563',
  },
  modeSegmentTextActive: {
    color: '#ffffff',
  },
  rightQuickActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  invitesBtn: {
    backgroundColor: '#1b4d3e',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
  },
  invitesBtnText: {
    color: '#ffffff',
    fontSize: 11.5,
    fontWeight: '800',
  },
  todayBtn: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  todayBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  plusBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#f4a261',
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomColor: '#b45309',
  },
  plusBtnText: {
    color: '#1b4d3e',
    fontSize: 18,
    fontWeight: '900',
    lineHeight: 20,
  },
  subViewTabs: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 4,
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    marginBottom: 12,
  },
  subTab: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 10,
    alignItems: 'center',
  },
  subTabActive: {
    backgroundColor: '#d8f3dc',
  },
  subTabText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#6b7280',
  },
  subTabTextActive: {
    color: '#1b4d3e',
    fontWeight: '900',
  },
  monthScrollContent: {
    paddingBottom: 95,
  },
  calendarCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingTop: 12,
    paddingBottom: 8,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    marginBottom: 12,
  },
  monthNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginBottom: 10,
  },
  monthArrowBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthArrowText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1b4d3e',
    lineHeight: 24,
  },
  monthCenterTitles: {
    alignItems: 'center',
    flex: 1,
  },
  monthPrimaryTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1b4d3e',
  },
  monthSecondaryTitle: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#2d6a4f',
    marginTop: 1,
  },
  weekdaysHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
    paddingBottom: 6,
    marginBottom: 4,
  },
  weekdayHeaderCell: {
    width: '14.285%',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '800',
    color: '#6b7280',
  },
  cellsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.285%',
    minHeight: 52,
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 1,
  },
  dayCellMuted: {
    opacity: 0.35,
  },
  dayCellToday: {
    backgroundColor: '#dcfce7',
    borderWidth: 1.5,
    borderColor: '#2d6a4f',
  },
  dayCellSelected: {
    backgroundColor: '#2563eb',
    shadowColor: '#2563eb',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 2,
  },
  dayTopRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  miqaatRing: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#f59e0b',
    backgroundColor: '#fef3c7',
  },
  miqaatRingOnSelected: {
    borderColor: '#fde68a',
    backgroundColor: '#f59e0b',
  },
  miqaatRingSpacer: {
    width: 8,
    height: 8,
  },
  primaryDayText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111827',
  },
  mutedText: {
    color: '#9ca3af',
  },
  todayPrimaryText: {
    color: '#1b4d3e',
    fontWeight: '900',
  },
  selectedPrimaryText: {
    color: '#ffffff',
    fontWeight: '900',
  },
  secondaryDayText: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#6b7280',
  },
  selectedSecondaryText: {
    color: '#dbeafe',
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 3,
    height: 5,
    alignItems: 'center',
  },
  eventDot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 3,
  },
  collapseHandleBar: {
    alignItems: 'center',
    paddingTop: 6,
    paddingBottom: 2,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
    marginTop: 4,
  },
  grabberPill: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#d1d5db',
    marginBottom: 3,
  },
  collapseHintText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#9ca3af',
  },
  dayAgendaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  dayAgendaTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1b4d3e',
  },
  dayAgendaSub: {
    fontSize: 11.5,
    color: '#6b7280',
    fontWeight: '600',
    marginTop: 1,
  },
  inlineAddBtn: {
    backgroundColor: '#d8f3dc',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  inlineAddBtnText: {
    color: '#1b4d3e',
    fontSize: 12,
    fontWeight: '800',
  },
  eventCard: {
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
    borderWidth: 2,
  },
  eventCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  tagBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  tagBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  eventRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timePill: {
    backgroundColor: 'rgba(255,255,255,0.8)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  timePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#374151',
  },
  deleteBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#6b7280',
  },
  eventCardTitle: {
    fontSize: 15.5,
    fontWeight: '900',
    color: '#111827',
  },
  eventCardSub: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#4b5563',
    marginTop: 4,
  },
  eventCardNotes: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
    lineHeight: 17,
  },
  noEventsCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 22,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    alignItems: 'center',
  },
  noEventsEmoji: {
    fontSize: 26,
    marginBottom: 6,
  },
  noEventsTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1b4d3e',
  },
  noEventsSub: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 17,
  },
});
