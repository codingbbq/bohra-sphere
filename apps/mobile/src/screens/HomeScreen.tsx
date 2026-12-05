import React, { useMemo, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  calculateFatemiTimings,
  getTodayIsoDate,
  gregorianToMisri,
} from '@bohra-sphere/shared-types';
import { NoorTrailModal } from '../components/home/NoorTrailModal';
import { TasbeehPreset } from '../components/home/TasbeehCounterModal';

export interface HabitTodoItem {
  id: string;
  title: string;
  subtitle?: string;
  done: boolean;
}

interface Props {
  noorPoints: number;
  tasbeehCount: number;
  activeTasbeeh: TasbeehPreset;
  streakDays: number;
  todos: HabitTodoItem[];
  onToggleTodo: (id: string) => void;
  onAddTodo: (title: string) => void;
  onOpenTasbeehWindow: () => void;
  onOpenCalendarTab: () => void;
}

const WEEKLY_PAST_BARS = [0.38, 0.62, 0.28, 0.78, 0.52, 0.44];
const MINI_HEATMAP = [1, 2, 3, 1, 4, 3, 2, 3, 4, 1, 3, 4];

export const HomeScreen: React.FC<Props> = ({
  noorPoints,
  tasbeehCount,
  activeTasbeeh,
  streakDays,
  todos,
  onToggleTodo,
  onAddTodo,
  onOpenTasbeehWindow,
  onOpenCalendarTab,
}) => {
  const [showNoorTrail, setShowNoorTrail] = useState(false);
  const [showAddTodoModal, setShowAddTodoModal] = useState(false);
  const [newTodoText, setNewTodoText] = useState('');

  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const todayMisri = useMemo(() => gregorianToMisri(todayIso), [todayIso]);
  const salat = useMemo(
    () => calculateFatemiTimings(19.076, 72.8777, todayIso, 5.5),
    [todayIso],
  );

  const countdownFormatted = useMemo(() => {
    const mins = salat.nextSalat.countdownMinutes;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h > 0) {
      return `${h} hr ${m} min remaining`;
    }
    return `${m} min remaining`;
  }, [salat.nextSalat.countdownMinutes]);

  const completedTodosCount = todos.filter((t) => t.done).length;
  const todayBarRatio = Math.max(0.2, Math.min(1, tasbeehCount / activeTasbeeh.goal));

  const handleCreateTodo = () => {
    if (!newTodoText.trim()) return;
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {}
    onAddTodo(newTodoText.trim());
    setNewTodoText('');
    setShowAddTodoModal(false);
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 1. Greeting Header ("Assalam Walekum / Idrish" from Wireframe) */}
        <View style={styles.greetingRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.salamText}>Assalam Walekum,</Text>
            <Text style={styles.userNameText}>Idrish 👋</Text>
            <Text style={styles.hijriSubText}>
              {todayMisri.arabicDay} · {todayMisri.day} {todayMisri.monthName}{' '}
              {todayMisri.year}H
            </Text>
          </View>

          <View style={styles.npBadge}>
            <Text style={styles.npBadgeText}>✨ {noorPoints} NP</Text>
          </View>
        </View>

        {/* 2. Qaiyaam Sharif Card (Wireframe bab27443.png -> opens Noor Trail) */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setShowNoorTrail(true)}
          style={styles.qaiyaamCard}
        >
          <View style={{ flex: 1 }}>
            <View style={styles.qaiyaamTopLine}>
              <Text style={styles.qaiyaamCrescent}>🌙</Text>
              <Text style={styles.qaiyaamTag}>Qaiyaam Sharif</Text>
            </View>
            <Text style={styles.qaiyaamCityTitle}>
              Aqa Moula TUS is currently in Mumbai
            </Text>
            <Text style={styles.qaiyaamNextText}>
              Next: Waaz Mubarak · Saifee Masjid, 6:00 PM
            </Text>
          </View>
          <Text style={styles.qaiyaamChevron}>›</Text>
        </TouchableOpacity>

        {/* 3. Next Prayer Timing Banner (Wireframe 4a35bb99.png warm sunset card) */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={onOpenCalendarTab}
          style={styles.prayerBanner}
        >
          <View style={{ flex: 1 }}>
            <View style={styles.prayerPill}>
              <Text style={styles.prayerPillText}>NEXT NAMAAZ · MUMBAI</Text>
            </View>
            <Text style={styles.prayerLabel}>{salat.nextSalat.label}</Text>
            <Text style={styles.prayerClock}>{salat.nextSalat.time12h}</Text>
            <Text style={styles.prayerCountdown}>{countdownFormatted}</Text>
          </View>

          {/* Decorative Mosque / Dome Emblem */}
          <View style={styles.prayerArtworkCircle}>
            <Text style={styles.prayerArtworkEmoji}>🕌</Text>
            <Text style={styles.prayerViewAll}>All Times ›</Text>
          </View>
        </TouchableOpacity>

        {/* 4. My Habits / To-Do Widget (Wireframe "My Habits" card with checkboxes & + FAB) */}
        <View style={styles.habitsCard}>
          <View style={styles.habitsHeader}>
            <View>
              <Text style={styles.habitsTitle}>My Habits & To-Do</Text>
              <Text style={styles.habitsSub}>
                {completedTodosCount} of {todos.length} completed today
              </Text>
            </View>
            <View style={styles.habitsProgressBadge}>
              <Text style={styles.habitsProgressText}>
                {todos.length > 0
                  ? `${Math.round((completedTodosCount / todos.length) * 100)}%`
                  : '0%'}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.todoListWrap}>
            {todos.map((item) => (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.75}
                onPress={() => {
                  try {
                    Haptics.selectionAsync();
                  } catch {}
                  onToggleTodo(item.id);
                }}
                style={styles.todoRow}
              >
                <View style={[styles.checkbox, item.done && styles.checkboxDone]}>
                  {item.done && <Text style={styles.checkmark}>✓</Text>}
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[styles.todoTitle, item.done && styles.todoTitleDone]}
                  >
                    {item.title}
                  </Text>
                  {item.subtitle ? (
                    <Text style={styles.todoSubtitle}>{item.subtitle}</Text>
                  ) : null}
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Bottom-right + Add Habit circular button matching Wireframe */}
          <View style={styles.habitsFooterRow}>
            <Text style={styles.habitStreakHint}>+5 NP per habit completed</Text>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setShowAddTodoModal(true)}
              style={styles.addHabitCircleBtn}
            >
              <Text style={styles.addHabitPlus}>＋</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 5. Today's Tasbeeh Counter Widget (Wireframe a8d625c5.png -> opens Tasbeeh Window) */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={onOpenTasbeehWindow}
          style={styles.tasbeehWidget}
        >
          <View style={styles.tasbeehTopRow}>
            <View style={styles.tasbeehLabelWrap}>
              <Text style={styles.flameEmoji}>🔥</Text>
              <Text style={styles.tasbeehWidgetTitle}>Today's tasbeeh</Text>
            </View>
            <Text style={styles.openLink}>Open ›</Text>
          </View>

          <Text style={styles.activeTasbeehSub}>{activeTasbeeh.title}</Text>

          <View style={styles.tasbeehMidRow}>
            <View>
              <Text style={styles.tasbeehBigCount}>{tasbeehCount}</Text>
              <Text style={styles.tasbeehGoalText}>of {activeTasbeeh.goal} goal</Text>
            </View>

            {/* 7-Bar Weekly Activity Chart */}
            <View style={styles.barsChartRow}>
              {WEEKLY_PAST_BARS.map((ratio, idx) => (
                <View
                  key={idx}
                  style={[styles.barPast, { height: Math.round(ratio * 52) }]}
                />
              ))}
              <View
                style={[styles.barToday, { height: Math.round(todayBarRatio * 52) }]}
              />
            </View>
          </View>

          <View style={styles.divider} />

          {/* Bottom Mini Heatmap + Streak */}
          <View style={styles.tasbeehBottomRow}>
            <View style={styles.miniHeatmapRow}>
              {MINI_HEATMAP.map((lvl, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.heatSquare,
                    lvl === 1 && { backgroundColor: '#e6f4ea' },
                    lvl === 2 && { backgroundColor: '#95d5b2' },
                    lvl === 3 && { backgroundColor: '#52b788' },
                    lvl === 4 && { backgroundColor: '#235d44' },
                  ]}
                />
              ))}
            </View>
            <Text style={styles.streakDaysLabel}>{streakDays}-day streak</Text>
          </View>
        </TouchableOpacity>
      </ScrollView>

      {/* Qaiyaam Sharif -> Noor Trail Modal */}
      <NoorTrailModal
        visible={showNoorTrail}
        onClose={() => setShowNoorTrail(false)}
      />

      {/* Quick Add Habit / To-Do Modal */}
      <Modal
        visible={showAddTodoModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAddTodoModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add Habit / To-Do</Text>
            <TextInput
              value={newTodoText}
              onChangeText={setNewTodoText}
              placeholder="e.g., Read 1 Ruku Quran, Morning Walk..."
              placeholderTextColor="#9ca3af"
              autoFocus
              style={styles.modalInput}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setShowAddTodoModal(false)}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleCreateTodo} style={styles.saveBtn}>
                <Text style={styles.saveBtnText}>Add Item</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 96,
  },
  greetingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  salamText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#2d6a4f',
  },
  userNameText: {
    fontSize: 27,
    fontWeight: '900',
    color: '#111827',
    marginTop: 1,
  },
  hijriSubText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6b7280',
    marginTop: 3,
  },
  npBadge: {
    backgroundColor: '#1b4d3e',
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    marginTop: 4,
  },
  npBadgeText: {
    color: '#f4a261',
    fontSize: 13,
    fontWeight: '800',
  },

  // Qaiyaam Sharif Card
  qaiyaamCard: {
    backgroundColor: '#fff9ed',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 2,
    borderColor: '#f59e0b',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  qaiyaamTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  qaiyaamCrescent: {
    fontSize: 13,
  },
  qaiyaamTag: {
    fontSize: 12,
    fontWeight: '800',
    color: '#92400e',
  },
  qaiyaamCityTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#111827',
  },
  qaiyaamNextText: {
    fontSize: 12.5,
    color: '#78350f',
    marginTop: 3,
    fontWeight: '600',
  },
  qaiyaamChevron: {
    fontSize: 24,
    fontWeight: '700',
    color: '#b45309',
    paddingLeft: 8,
  },

  // Next Prayer Timing Card
  prayerBanner: {
    backgroundColor: '#ea580c',
    borderRadius: 22,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    borderBottomWidth: 4,
    borderBottomColor: '#9a3412',
  },
  prayerPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    marginBottom: 6,
  },
  prayerPillText: {
    color: '#fff7ed',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  prayerLabel: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: '800',
  },
  prayerClock: {
    color: '#ffffff',
    fontSize: 34,
    fontWeight: '900',
    marginTop: 1,
  },
  prayerCountdown: {
    color: '#ffedd5',
    fontSize: 12.5,
    fontWeight: '700',
    marginTop: 4,
  },
  prayerArtworkCircle: {
    width: 82,
    height: 82,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  prayerArtworkEmoji: {
    fontSize: 32,
  },
  prayerViewAll: {
    color: '#ffffff',
    fontSize: 10.5,
    fontWeight: '800',
    marginTop: 4,
  },

  // My Habits / To-Do Card
  habitsCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 16,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    marginBottom: 14,
  },
  habitsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  habitsTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#1b4d3e',
  },
  habitsSub: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '600',
    marginTop: 2,
  },
  habitsProgressBadge: {
    backgroundColor: '#d8f3dc',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  habitsProgressText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#1b4d3e',
  },
  divider: {
    height: 1.5,
    backgroundColor: '#f3f4f6',
    marginVertical: 12,
  },
  todoListWrap: {
    gap: 10,
  },
  todoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: '#2d6a4f',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
  checkboxDone: {
    backgroundColor: '#2d6a4f',
  },
  checkmark: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '900',
  },
  todoTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#1f2937',
  },
  todoTitleDone: {
    color: '#9ca3af',
    textDecorationLine: 'line-through',
  },
  todoSubtitle: {
    fontSize: 11.5,
    color: '#9ca3af',
    marginTop: 1,
  },
  habitsFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  habitStreakHint: {
    fontSize: 11.5,
    color: '#6b7280',
    fontWeight: '600',
  },
  addHabitCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2d6a4f',
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 3,
    borderBottomColor: '#1b4d3e',
  },
  addHabitPlus: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '900',
    lineHeight: 22,
  },

  // Today's Tasbeeh Widget (Wireframe a8d625c5.png)
  tasbeehWidget: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 16,
    borderWidth: 2,
    borderColor: '#235d44',
  },
  tasbeehTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tasbeehLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  flameEmoji: {
    fontSize: 16,
  },
  tasbeehWidgetTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#111827',
  },
  openLink: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#235d44',
  },
  activeTasbeehSub: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '600',
    marginTop: 3,
    marginBottom: 8,
  },
  tasbeehMidRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 4,
  },
  tasbeehBigCount: {
    fontSize: 38,
    fontWeight: '900',
    color: '#1b4d3e',
    lineHeight: 42,
  },
  tasbeehGoalText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6b7280',
  },
  barsChartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    height: 54,
  },
  barPast: {
    width: 18,
    borderRadius: 5,
    backgroundColor: '#d8f3dc',
  },
  barToday: {
    width: 22,
    borderRadius: 5,
    backgroundColor: '#235d44',
  },
  tasbeehBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  miniHeatmapRow: {
    flexDirection: 'row',
    gap: 4,
  },
  heatSquare: {
    width: 11,
    height: 11,
    borderRadius: 3,
    backgroundColor: '#e5e7eb',
  },
  streakDaysLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#4b5563',
  },

  // Add Todo Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17,24,39,0.45)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#1b4d3e',
    marginBottom: 12,
  },
  modalInput: {
    backgroundColor: '#f9fafb',
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 14,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#f3f4f6',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4b5563',
  },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#2d6a4f',
  },
  saveBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
});
