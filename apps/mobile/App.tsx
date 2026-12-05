import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Modal,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  CommunityEventItem,
  CreateCommunityEventPayload,
  CreateHabitPayload,
  CreateZiyaratVisitPayload,
  DispatchInvitesPayload,
  getTodayIsoDate,
  HabitItem,
  ImportGuestInput,
  SalatName,
  WORLDWIDE_ZIYARATS,
  ZiyaratVisitLog,
} from '@bohra-sphere/shared-types';
import {
  createCommunityEventRequest,
  deleteCommunityEventRequest,
  dispatchEventInvitesRequest,
  fetchCommunityEventsRequest,
  getInitialOfflineEvents,
  importEventGuestsRequest,
} from './src/api/eventsApi';
import {
  createHabitRequest,
  deleteHabitRequest,
  fetchHabitsRequest,
  getInitialOfflineHabits,
  logHabitDateRequest,
} from './src/api/habitsApi';
import {
  createZiyaratVisitRequest,
  deleteZiyaratVisitRequest,
  fetchZiyaratVisitsRequest,
  getInitialOfflineZiyaratVisits,
} from './src/api/ziyaratApi';
import { EventsHubModal } from './src/components/events/EventsHubModal';
import { HabitDetailModal } from './src/components/habits/HabitDetailModal';
import { NewHabitModal } from './src/components/habits/NewHabitModal';
import {
  STARTER_TASBEEH_PRESETS,
  TasbeehCounterModal,
  TasbeehPreset,
} from './src/components/home/TasbeehCounterModal';
import { CalendarScreen } from './src/screens/CalendarScreen';
import { HabitsScreen } from './src/screens/HabitsScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { ZiyaratScreen } from './src/screens/ZiyaratScreen';

type AppTab = 'home' | 'calendar' | 'habits' | 'ziyarat' | 'tasbeeh';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [noorPoints, setNoorPoints] = useState(390);
  const [streakDays] = useState(14);
  const [showAccountSheet, setShowAccountSheet] = useState(false);
  const todayIso = useMemo(() => getTodayIsoDate(), []);

  // Tasbeeh state
  const [activeTasbeeh, setActiveTasbeeh] = useState<TasbeehPreset>(
    STARTER_TASBEEH_PRESETS[0],
  );
  const [tasbeehCount, setTasbeehCount] = useState(340);
  const [showTasbeehWindow, setShowTasbeehWindow] = useState(false);

  // Habits & To-Do Module state
  const [habits, setHabits] = useState<HabitItem[]>(() => getInitialOfflineHabits());
  const [habitsSynced, setHabitsSynced] = useState(false);
  const [showNewHabitModal, setShowNewHabitModal] = useState(false);
  const [selectedHabitIdForInsights, setSelectedHabitIdForInsights] = useState<
    string | null
  >(null);

  // Ziyarat & Safar Passport state
  const [ziyaratVisits, setZiyaratVisits] = useState<ZiyaratVisitLog[]>(() =>
    getInitialOfflineZiyaratVisits(),
  );

  // Community Events (Madlis / Darees / Invites) state
  const [communityEvents, setCommunityEvents] = useState<CommunityEventItem[]>(() =>
    getInitialOfflineEvents(),
  );
  const [eventsSynced, setEventsSynced] = useState(false);
  const [showEventsHub, setShowEventsHub] = useState(false);
  const [eventsDefaultDateIso, setEventsDefaultDateIso] = useState<string | undefined>(
    undefined,
  );

  const loadHabits = useCallback(async () => {
    const res = await fetchHabitsRequest();
    setHabits(res.habits);
    setHabitsSynced(res.fromBackend);
  }, []);

  const loadZiyaratVisits = useCallback(async () => {
    const res = await fetchZiyaratVisitsRequest();
    setZiyaratVisits(res.visits);
  }, []);

  const loadCommunityEvents = useCallback(async () => {
    const res = await fetchCommunityEventsRequest();
    setCommunityEvents(res.events);
    setEventsSynced(res.fromBackend);
  }, []);

  useEffect(() => {
    loadHabits();
    loadZiyaratVisits();
    loadCommunityEvents();
  }, [loadHabits, loadZiyaratVisits, loadCommunityEvents]);

  const activeInsightHabit = useMemo(
    () => habits.find((h) => h.id === selectedHabitIdForInsights) || null,
    [habits, selectedHabitIdForInsights],
  );

  const totalYesRsvps = useMemo(
    () => communityEvents.reduce((sum, ev) => sum + (ev.stats?.yesCount || 0), 0),
    [communityEvents],
  );

  // Prayer logs shared with Calendar screen
  const [completedSalatsByDate, setCompletedSalatsByDate] = useState<
    Record<string, Record<string, boolean>>
  >({});

  const handleToggleSalat = (isoDate: string, salat: SalatName) => {
    setCompletedSalatsByDate((prev) => {
      const currentDay = prev[isoDate] || {};
      const nextDone = !currentDay[salat];
      if (nextDone) {
        setNoorPoints((np) => np + 5);
      }
      return {
        ...prev,
        [isoDate]: {
          ...currentDay,
          [salat]: nextDone,
        },
      };
    });
  };

  const handleUpdateHabitDateCount = useCallback(
    (habitId: string, isoDate: string, nextCount: number) => {
      const clamped = Math.max(0, nextCount);
      setHabits((prev) =>
        prev.map((h) => {
          if (h.id !== habitId) return h;
          const prevVal = h.logsByDate[isoDate] || 0;
          const target = Math.max(1, h.targetCount || 1);
          if (prevVal < target && clamped >= target) {
            setNoorPoints((np) => np + 10);
          }
          const updatedLogs = { ...h.logsByDate };
          if (clamped === 0) {
            delete updatedLogs[isoDate];
          } else {
            updatedLogs[isoDate] = clamped;
          }
          return { ...h, logsByDate: updatedLogs };
        }),
      );
      logHabitDateRequest(habitId, isoDate, clamped);
    },
    [],
  );

  const handleCreateHabit = useCallback(async (payload: CreateHabitPayload) => {
    const created = await createHabitRequest(payload);
    setHabits((prev) => [...prev, created]);
  }, []);

  const handleDeleteHabit = useCallback((habitId: string) => {
    setHabits((prev) => prev.filter((h) => h.id !== habitId));
    deleteHabitRequest(habitId);
  }, []);

  const handleLogZiyaratVisit = useCallback(
    async (payload: CreateZiyaratVisitPayload) => {
      const created = await createZiyaratVisitRequest(payload);
      setZiyaratVisits((prev) => [created, ...prev]);
      setNoorPoints((np) => np + created.noorPointsEarned);
    },
    [],
  );

  const handleDeleteZiyaratVisit = useCallback((visitId: string) => {
    setZiyaratVisits((prev) => prev.filter((v) => v.id !== visitId));
    deleteZiyaratVisitRequest(visitId);
  }, []);

  const handleCreateCommunityEvent = useCallback(
    async (payload: CreateCommunityEventPayload) => {
      const res = await createCommunityEventRequest(payload);
      setCommunityEvents((prev) => [res.event, ...prev]);
      setNoorPoints((np) => np + 20);
      return res.event;
    },
    [],
  );

  const handleDeleteCommunityEvent = useCallback(async (eventId: string) => {
    setCommunityEvents((prev) => prev.filter((e) => e.id !== eventId));
    await deleteCommunityEventRequest(eventId);
  }, []);

  const handleImportEventGuests = useCallback(
    async (event: CommunityEventItem, guests: ImportGuestInput[]) => {
      const updated = await importEventGuestsRequest(event, guests);
      setCommunityEvents((prev) =>
        prev.map((e) => (e.id === updated.id ? updated : e)),
      );
      return updated;
    },
    [],
  );

  const handleDispatchEventInvites = useCallback(
    async (event: CommunityEventItem, payload: DispatchInvitesPayload) => {
      const out = await dispatchEventInvitesRequest(event, payload);
      setCommunityEvents((prev) =>
        prev.map((e) => (e.id === out.updatedEvent.id ? out.updatedEvent : e)),
      );
      return out;
    },
    [],
  );

  const handleTapTasbeeh = () => {
    setTasbeehCount((prev) => {
      const next = prev + 1;
      if (next === activeTasbeeh.goal) {
        setNoorPoints((np) => np + 25);
      }
      return next;
    });
  };

  const isDarkTab = activeTab === 'habits';
  const uniqueMazarsVisited = new Set(ziyaratVisits.map((v) => v.siteId)).size;

  return (
    <SafeAreaView
      style={[
        styles.container,
        isDarkTab && { backgroundColor: '#0b1120' },
        activeTab === 'ziyarat' && { backgroundColor: '#ffffff' },
      ]}
    >
      <StatusBar
        barStyle={isDarkTab ? 'light-content' : 'dark-content'}
        backgroundColor={
          isDarkTab ? '#0b1120' : activeTab === 'ziyarat' ? '#ffffff' : '#f6f7f6'
        }
      />

      {/* Main Tab Views */}
      <View style={styles.body}>
        {activeTab === 'home' && (
          <HomeScreen
            noorPoints={noorPoints}
            tasbeehCount={tasbeehCount}
            activeTasbeeh={activeTasbeeh}
            streakDays={streakDays}
            habits={habits}
            onUpdateHabitTodayCount={(habitId, nextCount) =>
              handleUpdateHabitDateCount(habitId, todayIso, nextCount)
            }
            onOpenNewHabitModal={() => setShowNewHabitModal(true)}
            onOpenHabitsTrackerTab={() => setActiveTab('habits')}
            onOpenHabitInsights={(habit) => setSelectedHabitIdForInsights(habit.id)}
            onOpenTasbeehWindow={() => setShowTasbeehWindow(true)}
            onOpenCalendarTab={() => setActiveTab('calendar')}
            hostedEventsCount={communityEvents.length}
            totalYesRsvps={totalYesRsvps}
            onOpenEventsHub={() => {
              setEventsDefaultDateIso(undefined);
              setShowEventsHub(true);
            }}
            onOpenAccountSheet={() => setShowAccountSheet(true)}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarScreen
            completedSalatsByDate={completedSalatsByDate}
            onToggleSalat={handleToggleSalat}
            onOpenEventsHub={(isoDate) => {
              setEventsDefaultDateIso(isoDate);
              setShowEventsHub(true);
            }}
          />
        )}

        {activeTab === 'habits' && (
          <HabitsScreen
            habits={habits}
            isSyncedWithApi={habitsSynced}
            onOpenNewHabit={() => setShowNewHabitModal(true)}
            onSelectHabitForInsights={(habit) =>
              setSelectedHabitIdForInsights(habit.id)
            }
            onUpdateTodayCount={(habitId, nextCount) =>
              handleUpdateHabitDateCount(habitId, todayIso, nextCount)
            }
            onDeleteHabit={handleDeleteHabit}
          />
        )}

        {activeTab === 'ziyarat' && (
          <ZiyaratScreen
            visits={ziyaratVisits}
            onLogVisit={handleLogZiyaratVisit}
            onDeleteVisit={handleDeleteZiyaratVisit}
          />
        )}

        {activeTab === 'tasbeeh' && (
          <ScrollView contentContainerStyle={styles.placeholderScroll}>
            <Text style={styles.pageTitle}>Tasbeeh Library</Text>
            <Text style={styles.pageSub}>
              Pick a tasbeeh below or open the distraction-free counter window.
            </Text>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setShowTasbeehWindow(true)}
              style={styles.launchCounterHero}
            >
              <View>
                <Text style={styles.launchHeroTag}>ACTIVE TASBEEH</Text>
                <Text style={styles.launchHeroTitle}>{activeTasbeeh.title}</Text>
                <Text style={styles.launchHeroProgress}>
                  {tasbeehCount} / {activeTasbeeh.goal} counts · 🔥 {streakDays}-day
                  streak
                </Text>
              </View>
              <View style={styles.openPill}>
                <Text style={styles.openPillText}>OPEN ›</Text>
              </View>
            </TouchableOpacity>

            {STARTER_TASBEEH_PRESETS.map((preset) => {
              const selected = preset.id === activeTasbeeh.id;
              return (
                <TouchableOpacity
                  key={preset.id}
                  onPress={() => {
                    setActiveTasbeeh(preset);
                    setTasbeehCount(0);
                    setShowTasbeehWindow(true);
                  }}
                  style={[styles.presetCard, selected && styles.presetCardSelected]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.presetTitle}>{preset.title}</Text>
                    <Text style={styles.presetSub}>{preset.subtitle}</Text>
                    <Text style={styles.presetMeta}>
                      {preset.occasion} · Goal: {preset.goal}×
                    </Text>
                  </View>
                  {selected && (
                    <View style={styles.currentChip}>
                      <Text style={styles.currentChipText}>Current</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}
      </View>

      {/* Modals */}
      <NewHabitModal
        visible={showNewHabitModal}
        onClose={() => setShowNewHabitModal(false)}
        onSave={handleCreateHabit}
      />

      <HabitDetailModal
        visible={!!activeInsightHabit}
        habit={activeInsightHabit}
        onClose={() => setSelectedHabitIdForInsights(null)}
        onUpdateDateCount={handleUpdateHabitDateCount}
        onDeleteHabit={handleDeleteHabit}
      />

      <TasbeehCounterModal
        visible={showTasbeehWindow}
        onClose={() => setShowTasbeehWindow(false)}
        activeTasbeeh={activeTasbeeh}
        onSelectTasbeeh={(preset) => {
          setActiveTasbeeh(preset);
          setTasbeehCount(0);
        }}
        currentCount={tasbeehCount}
        onTapCount={handleTapTasbeeh}
        onResetCount={() => setTasbeehCount(0)}
        streakDays={streakDays}
      />

      <EventsHubModal
        visible={showEventsHub}
        events={communityEvents}
        isSyncedWithApi={eventsSynced}
        defaultCreateDateIso={eventsDefaultDateIso}
        onClose={() => setShowEventsHub(false)}
        onRefreshEvents={loadCommunityEvents}
        onCreateEvent={handleCreateCommunityEvent}
        onDeleteEvent={handleDeleteCommunityEvent}
        onImportGuests={handleImportEventGuests}
        onDispatchInvites={handleDispatchEventInvites}
      />

      {/* Account Quick Sheet */}
      <Modal
        visible={showAccountSheet}
        animationType="slide"
        onRequestClose={() => setShowAccountSheet(false)}
      >
        <SafeAreaView style={styles.accountModal}>
          <View style={styles.accountHeader}>
            <Text style={styles.pageTitle}>My Account</Text>
            <TouchableOpacity
              onPress={() => setShowAccountSheet(false)}
              style={styles.closeBtn}
            >
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
            <View style={styles.starterCard}>
              <Text style={styles.starterBigStat}>Idrish Bhai</Text>
              <Text style={styles.starterDesc}>
                Saifee Mahal Jamaat · Mumbai · ✨ {noorPoints} Noor Points · 🔥{' '}
                {streakDays}-day streak
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => {
                setShowAccountSheet(false);
                setActiveTab('ziyarat');
              }}
              style={styles.starterCard}
            >
              <Text style={styles.starterBadge}>SAFAR PASSPORT</Text>
              <Text style={styles.starterBigStat}>
                {uniqueMazarsVisited} of {WORLDWIDE_ZIYARATS.length} Global Mazars
                Visited ›
              </Text>
              <Text style={styles.starterDesc}>
                {ziyaratVisits.length} total visits logged · Tap to view stamps &
                badges
              </Text>
            </TouchableOpacity>

            <View style={styles.starterCard}>
              <Text style={styles.starterBadge}>MOULA DEEDAR JOURNAL</Text>
              <Text style={styles.starterBigStat}>12 Blessed Deedars Logged</Text>
              <Text style={styles.starterDesc}>
                Private timeline with voice & text memories (Coming next)
              </Text>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* 5-Item Bottom Navigation Menu */}
      <View
        style={[
          styles.bottomNav,
          isDarkTab && {
            backgroundColor: '#0f172a',
            borderTopColor: '#1e293b',
          },
        ]}
      >
        {(
          [
            { key: 'home', icon: '🏠', label: 'Home' },
            { key: 'calendar', icon: '📅', label: 'Calendar' },
            { key: 'habits', icon: '✅', label: 'Habits' },
            { key: 'ziyarat', icon: '🕋', label: 'Ziyarat' },
            { key: 'tasbeeh', icon: '📿', label: 'Tasbeeh' },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              activeOpacity={0.75}
              style={[
                styles.navItem,
                isActive && styles.navItemActive,
                isActive && isDarkTab && { borderTopColor: '#34d399' },
              ]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text style={styles.navIcon}>{tab.icon}</Text>
              <Text
                style={[
                  styles.navLabel,
                  isActive && styles.navLabelActive,
                  isDarkTab && { color: isActive ? '#34d399' : '#64748b' },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f6f7f6',
  },
  body: {
    flex: 1,
  },
  placeholderScroll: {
    padding: 18,
    paddingBottom: 96,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#1b4d3e',
  },
  pageSub: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 4,
    marginBottom: 16,
    lineHeight: 19,
  },
  launchCounterHero: {
    backgroundColor: '#1b4d3e',
    borderRadius: 20,
    padding: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  launchHeroTag: {
    fontSize: 10,
    fontWeight: '800',
    color: '#95d5b2',
    letterSpacing: 0.7,
  },
  launchHeroTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: '#ffffff',
    marginTop: 3,
  },
  launchHeroProgress: {
    fontSize: 12.5,
    color: '#d8f3dc',
    marginTop: 4,
    fontWeight: '600',
  },
  openPill: {
    backgroundColor: '#f4a261',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  openPillText: {
    color: '#1b4d3e',
    fontSize: 12,
    fontWeight: '900',
  },
  presetCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 16,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  presetCardSelected: {
    borderColor: '#1b4d3e',
  },
  presetTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
  },
  presetSub: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 3,
  },
  presetMeta: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#2d6a4f',
    marginTop: 5,
  },
  currentChip: {
    backgroundColor: '#d8f3dc',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  currentChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1b4d3e',
  },
  accountModal: {
    flex: 1,
    backgroundColor: '#f6f7f6',
    padding: 20,
  },
  accountHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#111827',
  },
  starterCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 18,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    marginBottom: 12,
  },
  starterBadge: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#d97706',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  starterBigStat: {
    fontSize: 17,
    fontWeight: '900',
    color: '#111827',
  },
  starterDesc: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 5,
    lineHeight: 19,
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 68,
    paddingBottom: 4,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navItemActive: {
    borderTopWidth: 3,
    borderTopColor: '#1b4d3e',
  },
  navIcon: {
    fontSize: 18,
  },
  navLabel: {
    fontSize: 10.5,
    color: '#9ca3af',
    fontWeight: '700',
    marginTop: 2,
  },
  navLabelActive: {
    color: '#1b4d3e',
    fontWeight: '900',
  },
});
