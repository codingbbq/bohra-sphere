import './global.css';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState, BackHandler, Pressable, View } from 'react-native';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
} from '@expo-google-fonts/inter';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import {
  Calendar as CalendarIcon,
  CalendarCheck,
  House,
  MapPin,
} from 'lucide-react-native';
import { cssInterop } from 'nativewind';
import {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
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
  RsvpStatus,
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
import { HabitDetailScreen } from './src/screens/HabitDetailScreen';
import { NewHabitScreen } from './src/screens/NewHabitScreen';
import {
  STARTER_TASBEEH_PRESETS,
  TasbeehPreset,
} from './src/components/home/TasbeehCounterModal';
import { AppText } from './src/components/ui/AppText';
import { ScreenHeader } from './src/components/ui/ScreenHeader';
import { cn } from './src/components/ui/cn';
import { AccountScreen } from './src/screens/AccountScreen';
import { CalendarScreen } from './src/screens/CalendarScreen';
import { CreateEventScreen } from './src/screens/CreateEventScreen';
import { EventComposeMessageScreen } from './src/screens/EventComposeMessageScreen';
import { EventDashboardScreen } from './src/screens/EventDashboardScreen';
import { EventPickContactsScreen } from './src/screens/EventPickContactsScreen';
import { EventsListScreen } from './src/screens/EventsListScreen';
import { HabitsScreen } from './src/screens/HabitsScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { TasbeehCounterScreen } from './src/screens/TasbeehCounterScreen';
import { TasbeehLibraryScreen } from './src/screens/TasbeehLibraryScreen';
import { ZiyaratLogVisitScreen } from './src/screens/ZiyaratLogVisitScreen';
import { ZiyaratScreen } from './src/screens/ZiyaratScreen';
import { ZiyaratSiteDetailScreen } from './src/screens/ZiyaratSiteDetailScreen';
import { hapticSelection } from './src/services/haptics';
import { ICON_SIZE, TOKENS } from './src/theme/tokens';

cssInterop(SafeAreaView, { className: 'style' });

type PrimaryTab = 'home' | 'calendar' | 'events' | 'ziyarat';

type AppRoute =
  | { name: PrimaryTab }
  | { name: 'habits' }
  | { name: 'new-habit' }
  | { name: 'habit-detail' }
  | { name: 'tasbeeh' }
  | { name: 'tasbeeh-counter' }
  | { name: 'account' }
  | { name: 'event-create'; defaultIsoDate?: string; origin: PrimaryTab }
  | { name: 'event-detail'; eventId: string }
  | {
      name: 'event-contacts';
      eventId: string;
      fromWizard?: boolean;
      onlyPending?: boolean;
    }
  | {
      name: 'event-compose';
      eventId: string;
      selectedGuestIds: string[];
      fromWizard?: boolean;
    }
  | { name: 'ziyarat-detail'; siteId: string }
  | { name: 'ziyarat-log-visit'; siteId: string };

const TOP_LEVEL_TABS = new Set<AppRoute['name']>([
  'home',
  'calendar',
  'events',
  'ziyarat',
]);

function AppContent(): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const [route, setRoute] = useState<AppRoute>({ name: 'home' });
  const [noorPoints, setNoorPoints] = useState(390);
  const [streakDays] = useState(14);
  const todayIso = useMemo(() => getTodayIsoDate(), []);

  // Tasbeeh state
  const [tasbeehPresets, setTasbeehPresets] = useState<TasbeehPreset[]>(
    STARTER_TASBEEH_PRESETS,
  );
  const [activeTasbeeh, setActiveTasbeeh] = useState<TasbeehPreset>(
    STARTER_TASBEEH_PRESETS[0],
  );
  const [tasbeehCount, setTasbeehCount] = useState(340);

  // Admin Portal Config, Feature Flags & Qaiyaam Sharif state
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
  const [bookmarkedSiteIds, setBookmarkedSiteIds] = useState<Record<string, boolean>>(
    {},
  );

  // Habits state
  const [habits, setHabits] = useState<HabitItem[]>(() => getInitialOfflineHabits());
  const [habitsSynced, setHabitsSynced] = useState(false);
  const [selectedHabitIdForInsights, setSelectedHabitIdForInsights] = useState<
    string | null
  >(null);

  // Ziyarat & Safar Passport state
  const [ziyaratVisits, setZiyaratVisits] = useState<ZiyaratVisitLog[]>(() =>
    getInitialOfflineZiyaratVisits(),
  );

  // Community Events & Invitations state
  const [communityEvents, setCommunityEvents] = useState<CommunityEventItem[]>(() =>
    getInitialOfflineEvents(),
  );
  const [eventsSynced, setEventsSynced] = useState(false);

  // Prayer logs shared with Calendar screen
  const [completedSalatsByDate, setCompletedSalatsByDate] = useState<
    Record<string, Record<string, boolean>>
  >({});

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
    void loadHabits();
    void loadZiyaratVisits();
    void loadCommunityEvents();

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

    const pollInterval = setInterval(() => {
      if (AppState.currentState === 'active') {
        void loadLiveAdminConfigs();
      }
    }, 10000);

    return () => {
      sub.remove();
      clearInterval(pollInterval);
    };
  }, [loadHabits, loadZiyaratVisits, loadCommunityEvents, loadLiveAdminConfigs]);

  // Pop stack pages on Android hardware back button
  const handleNavigateBack = useCallback((): boolean => {
    switch (route.name) {
      case 'event-create':
        setRoute({ name: route.origin });
        return true;
      case 'event-detail':
        setRoute({ name: 'events' });
        return true;
      case 'event-contacts':
        setRoute({ name: 'event-detail', eventId: route.eventId });
        return true;
      case 'event-compose':
        if (route.fromWizard) {
          setRoute({
            name: 'event-contacts',
            eventId: route.eventId,
            fromWizard: true,
          });
        } else {
          setRoute({ name: 'event-detail', eventId: route.eventId });
        }
        return true;
      case 'ziyarat-log-visit':
        setRoute({ name: 'ziyarat-detail', siteId: route.siteId });
        return true;
      case 'ziyarat-detail':
        setRoute({ name: 'ziyarat' });
        return true;
      case 'habits':
      case 'tasbeeh':
      case 'account':
        setRoute({ name: 'home' });
        return true;
      default:
        return false;
    }
  }, [route]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', handleNavigateBack);
    return () => sub.remove();
  }, [handleNavigateBack]);

  const handleAdminMobileSignIn = async () => {
    setAdminAuthLoading(true);
    setAdminAuthMessage(null);
    try {
      const res = await adminMobileLoginRequest(adminEmailInput, adminPasswordInput);
      setAdminProfile(res.admin);
      setAdminPasswordInput('');
      await loadLiveAdminConfigs(res.token);
      setAdminAuthMessage('Admin Preview Mode unlocked.');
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

  const uniqueMazarsVisited = useMemo(
    () => new Set(ziyaratVisits.map((v) => v.siteId)).size,
    [ziyaratVisits],
  );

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
      void logHabitDateRequest(habitId, isoDate, clamped);
    },
    [],
  );

  const handleCreateHabit = useCallback(async (payload: CreateHabitPayload) => {
    const created = await createHabitRequest(payload);
    setHabits((prev) => [...prev, created]);
  }, []);

  const handleDeleteHabit = useCallback((habitId: string) => {
    setHabits((prev) => prev.filter((h) => h.id !== habitId));
    void deleteHabitRequest(habitId);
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
    void deleteZiyaratVisitRequest(visitId);
  }, []);

  const handleToggleBookmarkSite = useCallback((siteId: string) => {
    setBookmarkedSiteIds((prev) => ({ ...prev, [siteId]: !prev[siteId] }));
  }, []);

  const handleCreateCommunityEvent = useCallback(
    async (payload: CreateCommunityEventPayload) => {
      const res = await createCommunityEventRequest(payload);
      setCommunityEvents((prev) => [res.event, ...prev]);
      setNoorPoints((np) => np + 25);
      return res.event;
    },
    [],
  );

  const handleDeleteCommunityEvent = useCallback(async (eventId: string) => {
    setCommunityEvents((prev) => prev.filter((e) => e.id !== eventId));
    setRoute({ name: 'events' });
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

  // Resolve active entities for detail/sub-pages
  const activeEvent = useMemo(() => {
    if (
      route.name === 'event-detail' ||
      route.name === 'event-contacts' ||
      route.name === 'event-compose'
    ) {
      return communityEvents.find((e) => e.id === route.eventId) || null;
    }
    return null;
  }, [route, communityEvents]);

  const activeZiyaratSite = useMemo(() => {
    if (route.name === 'ziyarat-detail' || route.name === 'ziyarat-log-visit') {
      return ziyaratSites.find((s) => s.id === route.siteId) || null;
    }
    return null;
  }, [route, ziyaratSites]);

  // Persistent 4-Tab Bar visibility (only on top-level tabs)
  const showBottomTabBar = TOP_LEVEL_TABS.has(route.name);
  const isDarkPage = route.name === 'habits';

  const visibleBottomTabs = useMemo(() => {
    const allTabs: ReadonlyArray<{
      key: PrimaryTab;
      label: string;
      Icon: React.ComponentType<{ size?: number; color?: string }>;
      enabled: boolean;
    }> = [
      { key: 'home', label: 'Home', Icon: House, enabled: true },
      {
        key: 'calendar',
        label: 'Calendar',
        Icon: CalendarIcon,
        enabled: featureFlags.modules.calendar?.visible !== false,
      },
      {
        key: 'events',
        label: 'Events',
        Icon: CalendarCheck,
        enabled: featureFlags.modules.events_invites?.visible !== false,
      },
      {
        key: 'ziyarat',
        label: 'Ziyarat',
        Icon: MapPin,
        enabled: featureFlags.modules.ziyarat?.visible !== false,
      },
    ];
    return allTabs.filter((t) => t.enabled);
  }, [featureFlags]);

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      className={cn('flex-1 flex-col', isDarkPage ? 'bg-slate-950' : 'bg-canvas')}
    >
      <StatusBar style={isDarkPage ? 'light' : 'dark'} />

      {/* Main Routed Page Body */}
      <View className="flex-1">
        {route.name === 'home' ? (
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
            onOpenNewHabitModal={() => setRoute({ name: 'new-habit' })}
            onOpenHabitsTrackerTab={() => {
              if (featureFlags.modules.habits?.visible !== false) {
                setRoute({ name: 'habits' });
              }
            }}
            onOpenHabitInsights={(habit) => {
              setSelectedHabitIdForInsights(habit.id);
              setRoute({ name: 'habit-detail' });
            }}
            onOpenTasbeehWindow={() => {
              if (featureFlags.modules.tasbeeh?.visible !== false) {
                setRoute({ name: 'tasbeeh' });
              } else {
                setRoute({ name: 'tasbeeh-counter' });
              }
            }}
            onOpenCalendarTab={() => {
              if (featureFlags.modules.calendar?.visible !== false) {
                setRoute({ name: 'calendar' });
              }
            }}
            hostedEventsCount={communityEvents.length}
            totalYesRsvps={totalYesRsvps}
            onOpenEventsHub={() => setRoute({ name: 'events' })}
            onOpenAccountSheet={() => setRoute({ name: 'account' })}
          />
        ) : null}

        {route.name === 'calendar' ? (
          <CalendarScreen
            completedSalatsByDate={completedSalatsByDate}
            onToggleSalat={handleToggleSalat}
            onOpenEventsHub={(isoDate) =>
              setRoute({
                name: 'event-create',
                defaultIsoDate: isoDate,
                origin: 'calendar',
              })
            }
            onOpenLinkedTasbeeh={(tasbeehId) => {
              const found = tasbeehPresets.find((p) => p.id === tasbeehId);
              if (found) {
                setActiveTasbeeh(found);
                setTasbeehCount(0);
              }
              setRoute({ name: 'tasbeeh-counter' });
            }}
            onOpenZiyaratTab={() => {
              if (featureFlags.modules.ziyarat?.visible !== false) {
                setRoute({ name: 'ziyarat' });
              }
            }}
          />
        ) : null}

        {/* Events & Messaging Individual Pages */}
        {route.name === 'events' ? (
          <EventsListScreen
            events={communityEvents}
            isSyncedWithApi={eventsSynced}
            onRefreshEvents={loadCommunityEvents}
            onOpenCreateEvent={() =>
              setRoute({ name: 'event-create', origin: 'events' })
            }
            onOpenEventDetail={(ev) =>
              setRoute({ name: 'event-detail', eventId: ev.id })
            }
          />
        ) : null}

        {route.name === 'event-create' ? (
          <CreateEventScreen
            defaultIsoDate={route.defaultIsoDate}
            onBack={() => setRoute({ name: route.origin })}
            onCreateEvent={handleCreateCommunityEvent}
            onContinueToContacts={(created) =>
              setRoute({
                name: 'event-contacts',
                eventId: created.id,
                fromWizard: true,
              })
            }
          />
        ) : null}

        {route.name === 'event-detail' && activeEvent ? (
          <EventDashboardScreen
            event={activeEvent}
            onBack={() => setRoute({ name: 'events' })}
            onRefreshEvents={loadCommunityEvents}
            onOpenPickContacts={(opts) =>
              setRoute({
                name: 'event-contacts',
                eventId: activeEvent.id,
                fromWizard: false,
                onlyPending: opts?.onlyPending,
              })
            }
            onOpenComposeMessage={(opts) => {
              const targetIds = activeEvent.guests
                .filter((g) =>
                  opts?.onlyPending ? g.rsvpStatus === RsvpStatus.PENDING : true,
                )
                .map((g) => g.id);
              setRoute({
                name: 'event-compose',
                eventId: activeEvent.id,
                selectedGuestIds: targetIds,
                fromWizard: false,
              });
            }}
            onDeleteEvent={handleDeleteCommunityEvent}
          />
        ) : null}

        {route.name === 'event-contacts' && activeEvent ? (
          <EventPickContactsScreen
            event={activeEvent}
            fromWizard={route.fromWizard}
            onlyPendingInitial={route.onlyPending}
            onBack={() =>
              setRoute({ name: 'event-detail', eventId: activeEvent.id })
            }
            onSkipToDashboard={() =>
              setRoute({ name: 'event-detail', eventId: activeEvent.id })
            }
            onImportGuests={(guests) =>
              handleImportEventGuests(activeEvent, guests)
            }
            onContinueToCompose={(updatedEvent, selectedIds) =>
              setRoute({
                name: 'event-compose',
                eventId: updatedEvent.id,
                selectedGuestIds: selectedIds,
                fromWizard: route.fromWizard,
              })
            }
          />
        ) : null}

        {route.name === 'event-compose' && activeEvent ? (
          <EventComposeMessageScreen
            event={activeEvent}
            selectedGuestIds={route.selectedGuestIds}
            fromWizard={route.fromWizard}
            onBack={() => {
              if (route.fromWizard) {
                setRoute({
                  name: 'event-contacts',
                  eventId: activeEvent.id,
                  fromWizard: true,
                });
              } else {
                setRoute({ name: 'event-detail', eventId: activeEvent.id });
              }
            }}
            onOpenPickContacts={() =>
              setRoute({
                name: 'event-contacts',
                eventId: activeEvent.id,
                fromWizard: route.fromWizard,
              })
            }
            onOpenDashboard={() =>
              setRoute({ name: 'event-detail', eventId: activeEvent.id })
            }
            onDispatchInvites={(payload) =>
              handleDispatchEventInvites(activeEvent, payload)
            }
          />
        ) : null}

        {/* Ziyarat Individual Pages */}
        {route.name === 'ziyarat' ? (
          <ZiyaratScreen
            sites={ziyaratSites}
            visits={ziyaratVisits}
            onOpenSiteDetail={(site) =>
              setRoute({ name: 'ziyarat-detail', siteId: site.id })
            }
            onDeleteVisit={handleDeleteZiyaratVisit}
          />
        ) : null}

        {route.name === 'ziyarat-detail' && activeZiyaratSite ? (
          <ZiyaratSiteDetailScreen
            site={activeZiyaratSite}
            visitsForSite={ziyaratVisits.filter(
              (v) => v.siteId === activeZiyaratSite.id,
            )}
            isBookmarked={!!bookmarkedSiteIds[activeZiyaratSite.id]}
            onToggleBookmark={handleToggleBookmarkSite}
            onBack={() => setRoute({ name: 'ziyarat' })}
            onOpenLogVisit={(site) =>
              setRoute({ name: 'ziyarat-log-visit', siteId: site.id })
            }
            onDeleteVisit={handleDeleteZiyaratVisit}
          />
        ) : null}

        {route.name === 'ziyarat-log-visit' && activeZiyaratSite ? (
          <ZiyaratLogVisitScreen
            site={activeZiyaratSite}
            onBack={() =>
              setRoute({ name: 'ziyarat-detail', siteId: activeZiyaratSite.id })
            }
            onSubmitVisit={handleLogZiyaratVisit}
          />
        ) : null}

        {/* Non-Tab Modules Opened as Normal Pages from Home */}
        {route.name === 'habits' ? (
          <View className="flex-1 flex-col bg-slate-950">
            <ScreenHeader
              title="Daily Habits"
              subtitle="Streaks & 6-month consistency"
              onBack={() => setRoute({ name: 'home' })}
            />
            <View className="flex-1">
              <HabitsScreen
                habits={habits}
                isSyncedWithApi={habitsSynced}
                onOpenNewHabit={() => setRoute({ name: 'new-habit' })}
                onSelectHabitForInsights={(habit) => {
                  setSelectedHabitIdForInsights(habit.id);
                  setRoute({ name: 'habit-detail' });
                }}
                onUpdateTodayCount={(habitId, nextCount) =>
                  handleUpdateHabitDateCount(habitId, todayIso, nextCount)
                }
                onDeleteHabit={handleDeleteHabit}
              />
            </View>
          </View>
        ) : null}

        {route.name === 'tasbeeh' ? (
          <TasbeehLibraryScreen
            presets={tasbeehPresets}
            activeTasbeeh={activeTasbeeh}
            tasbeehCount={tasbeehCount}
            streakDays={streakDays}
            onOpenCounter={() => setRoute({ name: 'tasbeeh-counter' })}
            onSelectPreset={(preset) => {
              setActiveTasbeeh(preset);
              setTasbeehCount(0);
              setRoute({ name: 'tasbeeh-counter' });
            }}
            onBack={() => setRoute({ name: 'home' })}
          />
        ) : null}

        {route.name === 'tasbeeh-counter' ? (
          <TasbeehCounterScreen
            onBack={() => setRoute({ name: 'tasbeeh' })}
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
        ) : null}

        {route.name === 'new-habit' ? (
          <NewHabitScreen
            onBack={() => setRoute({ name: 'habits' })}
            onSave={handleCreateHabit}
          />
        ) : null}

        {route.name === 'habit-detail' && activeInsightHabit ? (
          <HabitDetailScreen
            habit={activeInsightHabit}
            onBack={() => {
              setSelectedHabitIdForInsights(null);
              setRoute({ name: 'habits' });
            }}
            onUpdateDateCount={handleUpdateHabitDateCount}
            onDeleteHabit={handleDeleteHabit}
          />
        ) : null}

        {route.name === 'account' ? (
          <AccountScreen
            noorPoints={noorPoints}
            streakDays={streakDays}
            uniqueMazarsVisited={uniqueMazarsVisited}
            totalMazars={ziyaratSites.length}
            totalZiyaratVisits={ziyaratVisits.length}
            showZiyaratLink={featureFlags.modules.ziyarat?.visible !== false}
            showHabitsLink={featureFlags.modules.habits?.visible !== false}
            showTasbeehLink={featureFlags.modules.tasbeeh?.visible !== false}
            adminProfile={adminProfile}
            adminEmailInput={adminEmailInput}
            adminPasswordInput={adminPasswordInput}
            adminAuthLoading={adminAuthLoading}
            adminAuthMessage={adminAuthMessage}
            onChangeAdminEmail={setAdminEmailInput}
            onChangeAdminPassword={setAdminPasswordInput}
            onAdminSignIn={handleAdminMobileSignIn}
            onAdminSignOut={handleAdminMobileSignOut}
            onSyncAdminConfigs={() => loadLiveAdminConfigs()}
            onOpenZiyarat={() => setRoute({ name: 'ziyarat' })}
            onOpenHabits={() => setRoute({ name: 'habits' })}
            onOpenTasbeeh={() => setRoute({ name: 'tasbeeh' })}
            onBack={() => setRoute({ name: 'home' })}
          />
        ) : null}
      </View>

      {/* Remaining Scoped Modals (Habits & Distraction-Free Tasbeeh Counter) */}
      {/* Persistent 4-Tab Bottom Navigation Bar (Visible on Top-Level Pages Only) */}
      {showBottomTabBar ? (
        <View
          className="flex-row border-t border-hairline bg-surface pt-1.5"
          style={{ paddingBottom: Math.max(insets.bottom, 8) }}
        >
          {visibleBottomTabs.map(({ key, label, Icon }) => {
            const active = route.name === key;
            return (
              <Pressable
                key={key}
                onPress={() => {
                  hapticSelection();
                  setRoute({ name: key });
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                className="min-h-touch flex-1 flex-col items-center justify-center gap-1"
              >
                <Icon
                  size={ICON_SIZE}
                  color={active ? TOKENS.ink : TOKENS.muted}
                />
                <AppText
                  weight="medium"
                  className={cn('text-xs', active ? 'text-ink' : 'text-muted')}
                >
                  {label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </SafeAreaView>
  );
}

export default function App(): React.JSX.Element {
  useFonts({
    Inter: Inter_400Regular,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    AlKanz: require('./assets/fonts/kanz-al-marjaan-webfont.ttf'),
  });

  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}
