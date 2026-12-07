import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AppState,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  AdminUserProfile,
  CommunityEventItem,
  CreateCommunityEventPayload,
  CreateHabitPayload,
  CreateZiyaratVisitPayload,
  DispatchInvitesPayload,
  getTodayIsoDate,
  HabitItem,
  ImportGuestInput,
  PublicQaiyaamOverview,
  ResolvedClientFeatureFlagsResponse,
  SalatName,
  WORLDWIDE_ZIYARATS,
  ZiyaratSite,
  ZiyaratVisitLog,
} from '@bohra-sphere/shared-types';
import {
  adminMobileLoginRequest,
  clearMobileAdminToken,
  fetchPublicQaiyaamRequest,
  fetchResolvedFeatureFlagsRequest,
  fetchTasbeehPresetsRequest,
  getInitialOfflineFeatureFlags,
  getInitialOfflineQaiyaam,
  getMobileAdminToken,
  restoreMobileAdminSession,
} from './src/api/appConfigApi';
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
  fetchZiyaratSitesRequest,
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
  const [tasbeehPresets, setTasbeehPresets] = useState<TasbeehPreset[]>(
    STARTER_TASBEEH_PRESETS,
  );
  const [activeTasbeeh, setActiveTasbeeh] = useState<TasbeehPreset>(
    STARTER_TASBEEH_PRESETS[0],
  );
  const [tasbeehCount, setTasbeehCount] = useState(340);
  const [showTasbeehWindow, setShowTasbeehWindow] = useState(false);

  // Live Admin Portal Config, Feature Flags & Qaiyaam Sharif state
  const [adminProfile, setAdminProfile] = useState<AdminUserProfile | null>(null);
  const [adminEmailInput, setAdminEmailInput] = useState('admin@bohrasphere.com');
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [adminAuthLoading, setAdminAuthLoading] = useState(false);
  const [adminAuthMessage, setAdminAuthMessage] = useState<string | null>(null);
  const [featureFlags, setFeatureFlags] = useState<ResolvedClientFeatureFlagsResponse>(
    () => getInitialOfflineFeatureFlags(false),
  );
  const [qaiyaamOverview, setQaiyaamOverview] = useState<PublicQaiyaamOverview>(() =>
    getInitialOfflineQaiyaam(),
  );
  const [ziyaratSites, setZiyaratSites] = useState<ZiyaratSite[]>(() => [
    ...WORLDWIDE_ZIYARATS,
  ]);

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
    const [visitsRes, sitesRes] = await Promise.all([
      fetchZiyaratVisitsRequest(),
      fetchZiyaratSitesRequest(),
    ]);
    setZiyaratVisits(visitsRes.visits);
    setZiyaratSites(sitesRes.sites);
  }, []);

  const loadCommunityEvents = useCallback(async () => {
    const res = await fetchCommunityEventsRequest();
    setCommunityEvents(res.events);
    setEventsSynced(res.fromBackend);
  }, []);

  const loadLiveAdminConfigs = useCallback(async (explicitToken?: string | null) => {
    const token =
      explicitToken !== undefined ? explicitToken : await getMobileAdminToken();
    const [flagsRes, qaiyaamRes, tasbeehRes, sitesRes] = await Promise.all([
      fetchResolvedFeatureFlagsRequest(token),
      fetchPublicQaiyaamRequest(),
      fetchTasbeehPresetsRequest(),
      fetchZiyaratSitesRequest(),
    ]);
    setFeatureFlags(flagsRes);
    setQaiyaamOverview(qaiyaamRes);
    setTasbeehPresets(tasbeehRes.presets);
    setActiveTasbeeh((prev) => {
      const match = tasbeehRes.presets.find((p) => p.id === prev.id);
      return match ?? tasbeehRes.featuredPreset;
    });
    setZiyaratSites(sitesRes.sites);
  }, []);

  useEffect(() => {
    loadHabits();
    loadZiyaratVisits();
    loadCommunityEvents();

    void (async () => {
      const restored = await restoreMobileAdminSession();
      if (restored) {
        setAdminProfile(restored.admin);
        await loadLiveAdminConfigs(restored.token);
      } else {
        await loadLiveAdminConfigs(null);
      }
    })();

    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void loadLiveAdminConfigs();
      }
    });
    return () => sub.remove();
  }, [loadHabits, loadZiyaratVisits, loadCommunityEvents, loadLiveAdminConfigs]);

  useEffect(() => {
    if (activeTab !== 'home' && !featureFlags.modules[activeTab]?.showTab) {
      setActiveTab('home');
    }
  }, [activeTab, featureFlags]);

  const handleAdminMobileSignIn = async () => {
    setAdminAuthLoading(true);
    setAdminAuthMessage(null);
    try {
      const res = await adminMobileLoginRequest(adminEmailInput, adminPasswordInput);
      setAdminProfile(res.admin);
      setAdminPasswordInput('');
      await loadLiveAdminConfigs(res.token);
      setAdminAuthMessage('Admin Preview Mode unlocked! Staged modules are now visible.');
    } catch (err) {
      setAdminAuthMessage((err as Error).message);
    } finally {
      setAdminAuthLoading(false);
    }
  };

  const handleAdminMobileSignOut = async () => {
    await clearMobileAdminToken();
    setAdminProfile(null);
    setAdminAuthMessage('Signed out of Admin Preview Mode.');
    await loadLiveAdminConfigs(null);
  };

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
      <StatusBar style={isDarkTab ? 'light' : 'dark'} />

      {/* Main Tab Views */}
      <View style={styles.body}>
        {activeTab === 'home' && (
          <HomeScreen
            noorPoints={noorPoints}
            tasbeehCount={tasbeehCount}
            activeTasbeeh={activeTasbeeh}
            streakDays={streakDays}
            habits={habits}
            moduleFlags={featureFlags.modules}
            isAdminPreviewMode={featureFlags.isAdminSession}
            qaiyaam={qaiyaamOverview}
            onUpdateHabitTodayCount={(habitId, nextCount) =>
              handleUpdateHabitDateCount(habitId, todayIso, nextCount)
            }
            onOpenNewHabitModal={() => setShowNewHabitModal(true)}
            onOpenHabitsTrackerTab={() => {
              if (featureFlags.modules.habits?.showTab) {
                setActiveTab('habits');
              }
            }}
            onOpenHabitInsights={(habit) => setSelectedHabitIdForInsights(habit.id)}
            onOpenTasbeehWindow={() => setShowTasbeehWindow(true)}
            onOpenCalendarTab={() => {
              if (featureFlags.modules.calendar?.showTab) {
                setActiveTab('calendar');
              }
            }}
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
            onOpenLinkedTasbeeh={(tasbeehId) => {
              const found = tasbeehPresets.find((p) => p.id === tasbeehId);
              if (found) {
                setActiveTasbeeh(found);
                setTasbeehCount(0);
              }
              setShowTasbeehWindow(true);
            }}
            onOpenZiyaratTab={() => {
              if (featureFlags.modules.ziyarat?.showTab) {
                setActiveTab('ziyarat');
              }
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
            sites={ziyaratSites}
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
              <View style={{ flex: 1 }}>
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

            {tasbeehPresets.map((preset) => {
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
        presets={tasbeehPresets}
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
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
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

              {featureFlags.modules.ziyarat?.showTab && (
                <TouchableOpacity
                  onPress={() => {
                    setShowAccountSheet(false);
                    setActiveTab('ziyarat');
                  }}
                  style={styles.starterCard}
                >
                  <Text style={styles.starterBadge}>SAFAR PASSPORT</Text>
                  <Text style={styles.starterBigStat}>
                    {uniqueMazarsVisited} of {ziyaratSites.length} Global Mazars
                    Visited ›
                  </Text>
                  <Text style={styles.starterDesc}>
                    {ziyaratVisits.length} total visits logged · Tap to view stamps &
                    badges
                  </Text>
                </TouchableOpacity>
              )}

              {/* Admin Preview Mode & Live Config Sync Card */}
              <View
                style={[
                  styles.starterCard,
                  adminProfile
                    ? { borderColor: '#f59e0b', backgroundColor: '#fffbeb' }
                    : undefined,
                ]}
              >
                <Text style={styles.starterBadge}>
                  🛡️ ADMIN PREVIEW MODE (SECURE STORE JWT)
                </Text>
                {adminProfile ? (
                  <>
                    <Text style={styles.starterBigStat}>
                      {adminProfile.displayName} ({adminProfile.role})
                    </Text>
                    <Text style={styles.starterDesc}>
                      Signed in as {adminProfile.email}. Staged ADMIN_PREVIEW modules from
                      /admin are unlocked on this device.
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                      <TouchableOpacity
                        onPress={() => void loadLiveAdminConfigs()}
                        style={{
                          backgroundColor: '#1b4d3e',
                          paddingHorizontal: 14,
                          paddingVertical: 10,
                          borderRadius: 12,
                        }}
                      >
                        <Text style={{ color: '#ffffff', fontWeight: '800', fontSize: 12.5 }}>
                          ↻ Sync Admin Config
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => void handleAdminMobileSignOut()}
                        style={{
                          backgroundColor: '#fee2e2',
                          paddingHorizontal: 14,
                          paddingVertical: 10,
                          borderRadius: 12,
                        }}
                      >
                        <Text style={{ color: '#991b1b', fontWeight: '800', fontSize: 12.5 }}>
                          Sign Out
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </>
                ) : (
                  <>
                    <Text style={styles.starterBigStat}>Test Staged Admin Modules</Text>
                    <Text style={styles.starterDesc}>
                      Sign in with your /admin credentials to preview ADMIN_PREVIEW feature
                      flags on your phone.
                    </Text>
                    <TextInput
                      value={adminEmailInput}
                      onChangeText={setAdminEmailInput}
                      autoCapitalize="none"
                      keyboardType="email-address"
                      placeholder="admin@bohrasphere.com"
                      placeholderTextColor="#9ca3af"
                      style={{
                        borderWidth: 1.5,
                        borderColor: '#d1d5db',
                        borderRadius: 10,
                        paddingHorizontal: 12,
                        paddingVertical: 9,
                        marginTop: 10,
                        backgroundColor: '#ffffff',
                        fontSize: 13.5,
                      }}
                    />
                    <TextInput
                      value={adminPasswordInput}
                      onChangeText={setAdminPasswordInput}
                      secureTextEntry
                      placeholder="Admin password"
                      placeholderTextColor="#9ca3af"
                      style={{
                        borderWidth: 1.5,
                        borderColor: '#d1d5db',
                        borderRadius: 10,
                        paddingHorizontal: 12,
                        paddingVertical: 9,
                        marginTop: 8,
                        backgroundColor: '#ffffff',
                        fontSize: 13.5,
                      }}
                    />
                    <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                      <TouchableOpacity
                        disabled={adminAuthLoading}
                        onPress={() => void handleAdminMobileSignIn()}
                        style={{
                          backgroundColor: '#1b4d3e',
                          paddingHorizontal: 16,
                          paddingVertical: 10,
                          borderRadius: 12,
                        }}
                      >
                        <Text style={{ color: '#ffffff', fontWeight: '800', fontSize: 12.5 }}>
                          {adminAuthLoading ? 'Signing In...' : 'Unlock Admin Preview'}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => void loadLiveAdminConfigs()}
                        style={{
                          backgroundColor: '#e5e7eb',
                          paddingHorizontal: 14,
                          paddingVertical: 10,
                          borderRadius: 12,
                        }}
                      >
                        <Text style={{ color: '#111827', fontWeight: '800', fontSize: 12.5 }}>
                          ↻ Refresh Flags
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </>
                )}
                {adminAuthMessage ? (
                  <Text
                    style={{
                      marginTop: 8,
                      fontSize: 12,
                      fontWeight: '700',
                      color: '#1b4d3e',
                    }}
                  >
                    {adminAuthMessage}
                  </Text>
                ) : null}
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {/* Dynamic Bottom Navigation Menu driven by Feature Flags */}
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
        )
          .filter(
            (tab) =>
              tab.key === 'home' || featureFlags.modules[tab.key]?.showTab !== false,
          )
          .map((tab) => {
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
