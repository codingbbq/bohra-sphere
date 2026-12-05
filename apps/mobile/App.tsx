import React, { useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SalatName } from '@bohra-sphere/shared-types';
import {
  STARTER_TASBEEH_PRESETS,
  TasbeehCounterModal,
  TasbeehPreset,
} from './src/components/home/TasbeehCounterModal';
import { CalendarScreen } from './src/screens/CalendarScreen';
import { HabitTodoItem, HomeScreen } from './src/screens/HomeScreen';

type AppTab = 'home' | 'calendar' | 'tasbeeh' | 'ziyarat' | 'account';

const INITIAL_TODOS: HabitTodoItem[] = [
  {
    id: 'todo-1',
    title: 'Pray all 5 Faraz Namaaz',
    subtitle: '3 of 5 logged today',
    done: false,
  },
  {
    id: 'todo-2',
    title: 'Read Quran',
    subtitle: 'Surah Yasin · 10 mins',
    done: true,
  },
  {
    id: 'todo-3',
    title: 'Recite Morning Dua',
    subtitle: 'Fajr adhkar completed',
    done: true,
  },
  {
    id: 'todo-4',
    title: 'Exercise',
    subtitle: '30 mins walk / workout',
    done: false,
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [noorPoints, setNoorPoints] = useState(240);
  const [streakDays] = useState(14);

  // Starter Tasbeeh state (starts at 340 of 500 goal matching wireframe screenshot!)
  const [activeTasbeeh, setActiveTasbeeh] = useState<TasbeehPreset>(
    STARTER_TASBEEH_PRESETS[0],
  );
  const [tasbeehCount, setTasbeehCount] = useState(340);
  const [showTasbeehWindow, setShowTasbeehWindow] = useState(false);

  // Habits / To-Do state
  const [todos, setTodos] = useState<HabitTodoItem[]>(INITIAL_TODOS);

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

  const handleToggleTodo = (id: string) => {
    setTodos((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextDone = !item.done;
        if (nextDone) {
          setNoorPoints((np) => np + 5);
        }
        return { ...item, done: nextDone };
      }),
    );
  };

  const handleAddTodo = (title: string) => {
    setTodos((prev) => [
      ...prev,
      {
        id: `todo-${Date.now()}`,
        title,
        subtitle: 'Added today',
        done: false,
      },
    ]);
  };

  const handleTapTasbeeh = () => {
    setTasbeehCount((prev) => {
      const next = prev + 1;
      if (next === activeTasbeeh.goal) {
        setNoorPoints((np) => np + 25);
      }
      return next;
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f6f7f6" />

      {/* Main Tab Views */}
      <View style={styles.body}>
        {activeTab === 'home' && (
          <HomeScreen
            noorPoints={noorPoints}
            tasbeehCount={tasbeehCount}
            activeTasbeeh={activeTasbeeh}
            streakDays={streakDays}
            todos={todos}
            onToggleTodo={handleToggleTodo}
            onAddTodo={handleAddTodo}
            onOpenTasbeehWindow={() => setShowTasbeehWindow(true)}
            onOpenCalendarTab={() => setActiveTab('calendar')}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarScreen
            completedSalatsByDate={completedSalatsByDate}
            onToggleSalat={handleToggleSalat}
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
                  {tasbeehCount} / {activeTasbeeh.goal} counts · 🔥 {streakDays}-day streak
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

        {activeTab === 'ziyarat' && (
          <ScrollView contentContainerStyle={styles.placeholderScroll}>
            <Text style={styles.pageTitle}>Safar Passport & Ziyarat</Text>
            <Text style={styles.pageSub}>
              Starter preview · Upcoming Urus, worldwide Mazar locations & check-in stamps.
            </Text>

            <View style={styles.starterCard}>
              <Text style={styles.starterBadge}>SAFAR PASSPORT</Text>
              <Text style={styles.starterBigStat}>6 of 42 Ziyarats Visited</Text>
              <Text style={styles.starterDesc}>
                Raudat Tahera (Mumbai) · Saifee Masjid · Ahmedabad Mazar-e-Qutbi · Surat
              </Text>
            </View>

            <View style={styles.starterCard}>
              <Text style={styles.starterBadge}>NEXT UPCOMING URUS</Text>
              <Text style={styles.starterBigStat}>
                Urus Syedna Qutubkhan Qutbuddin Shaheed RA
              </Text>
              <Text style={styles.starterDesc}>
                27 Jumada al-Ukhra 1448H · Ahmedabad, India
              </Text>
            </View>
          </ScrollView>
        )}

        {activeTab === 'account' && (
          <ScrollView contentContainerStyle={styles.placeholderScroll}>
            <Text style={styles.pageTitle}>My Account</Text>
            <Text style={styles.pageSub}>
              Profile, Noor Points,Moulas Deedar Journal & Family Sub-profiles.
            </Text>

            <View style={styles.starterCard}>
              <Text style={styles.starterBigStat}>Idrish Bhai</Text>
              <Text style={styles.starterDesc}>
                Saifee Mahal Jamaat · Mumbai · ✨ {noorPoints} Noor Points · 🔥{' '}
                {streakDays}-day streak
              </Text>
            </View>

            <View style={styles.starterCard}>
              <Text style={styles.starterBadge}>MOULA DEEDAR JOURNAL</Text>
              <Text style={styles.starterBigStat}>12 Blessed Deedars Logged</Text>
              <Text style={styles.starterDesc}>
                Private timeline with voice & text memories (Module coming next)
              </Text>
            </View>
          </ScrollView>
        )}
      </View>

      {/* Dedicated Tasbeeh Counter Window (opens over any screen) */}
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

      {/* 5-Item Bottom Navigation Menu */}
      <View style={styles.bottomNav}>
        {(
          [
            { key: 'home', icon: '🏠', label: 'Home' },
            { key: 'calendar', icon: '📅', label: 'Calendar' },
            { key: 'tasbeeh', icon: '📿', label: 'Tasbeeh' },
            { key: 'ziyarat', icon: '🕋', label: 'Ziyarat' },
            { key: 'account', icon: '👤', label: 'Account' },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              activeOpacity={0.75}
              style={[styles.navItem, isActive && styles.navItemActive]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text style={styles.navIcon}>{tab.icon}</Text>
              <Text style={[styles.navLabel, isActive && styles.navLabelActive]}>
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
    borderTopWidth: 1.5,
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
