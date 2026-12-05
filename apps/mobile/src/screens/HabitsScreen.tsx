import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  buildHabitHeatmapColumns,
  computeHabitInsights,
  getTodayIsoDate,
  HabitCategory,
  HabitItem,
} from '@bohra-sphere/shared-types';

interface Props {
  habits: HabitItem[];
  isSyncedWithApi: boolean;
  onOpenNewHabit: () => void;
  onSelectHabitForInsights: (habit: HabitItem) => void;
  onUpdateTodayCount: (habitId: string, nextCount: number) => void;
  onDeleteHabit: (habitId: string) => void;
}

function hexWithOpacity(hex: string, alphaHex: string): string {
  if (hex.startsWith('#') && hex.length === 7) {
    return `${hex}${alphaHex}`;
  }
  return hex;
}

export const HabitsScreen: React.FC<Props> = ({
  habits,
  isSyncedWithApi,
  onOpenNewHabit,
  onSelectHabitForInsights,
  onUpdateTodayCount,
  onDeleteHabit,
}) => {
  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | HabitCategory>('ALL');
  const [manageMode, setManageMode] = useState(false);

  const visibleHabits = useMemo(() => {
    if (categoryFilter === 'ALL') return habits;
    return habits.filter((h) => h.category === categoryFilter);
  }, [habits, categoryFilter]);

  const completedTodayTotal = useMemo(() => {
    return habits.filter((h) => computeHabitInsights(h, todayIso).isCompletedToday)
      .length;
  }, [habits, todayIso]);

  return (
    <View style={styles.screen}>
      {/* Top Header matching Wireframe a169e982.png */}
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>My Habits</Text>
          <Text style={styles.subtitle}>
            {habits.length} Active · {completedTodayTotal} Completed Today ·{' '}
            {isSyncedWithApi ? 'DB Synced' : 'Offline Mode'}
          </Text>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity onPress={onOpenNewHabit} style={styles.headerCircleBtn}>
            <Text style={styles.headerPlus}>＋</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setManageMode((m) => !m)}
            style={[
              styles.headerCircleBtn,
              manageMode && { backgroundColor: '#ef4444' },
            ]}
          >
            <Text style={styles.headerEdit}>✎</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Category Filter Pills */}
      <View style={styles.filterRow}>
        {(
          [
            { key: 'ALL', label: 'All Habits' },
            { key: HabitCategory.AMAL, label: '🕌 Deeni & Amal' },
            { key: HabitCategory.HEALTH, label: '💪 Health & Daily' },
          ] as const
        ).map((f) => {
          const active = categoryFilter === f.key;
          return (
            <TouchableOpacity
              key={f.key}
              onPress={() => setCategoryFilter(f.key)}
              style={[styles.filterPill, active && styles.filterPillActive]}
            >
              <Text
                style={[styles.filterPillText, active && styles.filterPillTextActive]}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Habit Heatmap Cards List */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {visibleHabits.map((habit) => {
          const stats = computeHabitInsights(habit, todayIso);
          const heatmapCols = buildHabitHeatmapColumns(habit, 18, todayIso);
          const target = Math.max(1, habit.targetCount || 1);

          return (
            <TouchableOpacity
              key={habit.id}
              activeOpacity={0.85}
              onPress={() => onSelectHabitForInsights(habit)}
              style={styles.habitCard}
            >
              {/* Card Top Row: Icon + Title/Sub on left, Stepper or Checkbox on right */}
              <View style={styles.cardTopRow}>
                <View style={styles.iconWrap}>
                  <Text style={styles.iconEmoji}>{habit.icon}</Text>
                </View>

                <View style={{ flex: 1, paddingRight: 8 }}>
                  <View style={styles.titleBadgeRow}>
                    <Text style={styles.habitName} numberOfLines={1}>
                      {habit.title}
                    </Text>
                    {stats.currentStreak > 0 && (
                      <Text style={styles.streakMini}>🔥 {stats.currentStreak}d</Text>
                    )}
                  </View>
                  <Text style={styles.habitSub} numberOfLines={1}>
                    {habit.subtitle || `${habit.goalPeriod || 'Daily'} goal`}
                  </Text>
                </View>

                {manageMode ? (
                  <TouchableOpacity
                    onPress={() => onDeleteHabit(habit.id)}
                    style={styles.deleteBtn}
                  >
                    <Text style={styles.deleteBtnText}>Delete</Text>
                  </TouchableOpacity>
                ) : target > 1 ? (
                  /* Numeric Stepper matching "Drink water [-] 5/8 [+]" in a169e982.png */
                  <View style={styles.stepperWrap}>
                    <TouchableOpacity
                      onPress={() => {
                        try {
                          Haptics.selectionAsync();
                        } catch {}
                        onUpdateTodayCount(
                          habit.id,
                          Math.max(0, stats.todayCount - 1),
                        );
                      }}
                      style={styles.minusBox}
                    >
                      <Text style={styles.minusText}>−</Text>
                    </TouchableOpacity>

                    <Text style={styles.countProgress}>
                      {stats.todayCount}
                      <Text style={styles.countTarget}>/{target}</Text>
                    </Text>

                    <TouchableOpacity
                      onPress={() => {
                        try {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        } catch {}
                        onUpdateTodayCount(habit.id, stats.todayCount + 1);
                      }}
                      style={[
                        styles.plusBox,
                        { backgroundColor: habit.colorHex },
                      ]}
                    >
                      <Text style={styles.plusText}>＋</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  /* Simple Check-off Box matching "Running [✓]" & "Reading [ ]" in a169e982.png */
                  <TouchableOpacity
                    onPress={() => {
                      try {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      } catch {}
                      onUpdateTodayCount(
                        habit.id,
                        stats.isCompletedToday ? 0 : 1,
                      );
                    }}
                    style={[
                      styles.checkSquare,
                      stats.isCompletedToday && {
                        backgroundColor: habit.colorHex,
                        borderColor: habit.colorHex,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.checkTick,
                        !stats.isCompletedToday && { opacity: 0.4 },
                      ]}
                    >
                      ✓
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* 7-Row x 18-Week Glowing Colored Contribution Heatmap */}
              <View style={styles.heatmapMatrix}>
                {heatmapCols.map((col, wIdx) => (
                  <View key={wIdx} style={styles.heatCol}>
                    {col.map((cell) => {
                      let sqColor = '#1e293b';
                      if (cell.intensity === 1)
                        sqColor = hexWithOpacity(habit.colorHex, '44');
                      else if (cell.intensity === 2)
                        sqColor = hexWithOpacity(habit.colorHex, '77');
                      else if (cell.intensity === 3)
                        sqColor = hexWithOpacity(habit.colorHex, 'bb');
                      else if (cell.intensity === 4) sqColor = habit.colorHex;

                      return (
                        <View
                          key={cell.isoDate}
                          style={[
                            styles.heatSquare,
                            { backgroundColor: sqColor },
                            cell.isFuture && { opacity: 0.25 },
                          ]}
                        />
                      );
                    })}
                  </View>
                ))}
              </View>
            </TouchableOpacity>
          );
        })}

        {/* Bottom Add Habit Card Prompt */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onOpenNewHabit}
          style={styles.newHabitPrompt}
        >
          <Text style={styles.newHabitPromptText}>＋ Create New Habit or Amal</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0b1120',
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    color: '#f8fafc',
    fontSize: 27,
    fontWeight: '900',
  },
  subtitle: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 10,
  },
  headerCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#172036',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerPlus: {
    color: '#f8fafc',
    fontSize: 19,
    fontWeight: '800',
    lineHeight: 21,
  },
  headerEdit: {
    color: '#cbd5e1',
    fontSize: 16,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#131d33',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  filterPillActive: {
    backgroundColor: '#2d6a4f',
    borderColor: '#52b788',
  },
  filterPillText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '700',
  },
  filterPillTextActive: {
    color: '#ffffff',
    fontWeight: '800',
  },
  scrollContent: {
    paddingBottom: 96,
  },
  habitCard: {
    backgroundColor: '#131d33',
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  iconEmoji: {
    fontSize: 19,
  },
  titleBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  habitName: {
    color: '#f8fafc',
    fontSize: 16.5,
    fontWeight: '800',
    flexShrink: 1,
  },
  streakMini: {
    color: '#fbbf24',
    fontSize: 11.5,
    fontWeight: '800',
  },
  habitSub: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 2,
  },
  stepperWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  minusBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  minusText: {
    color: '#cbd5e1',
    fontSize: 15,
    fontWeight: '800',
  },
  countProgress: {
    color: '#f8fafc',
    fontSize: 18,
    fontWeight: '900',
  },
  countTarget: {
    color: '#64748b',
    fontSize: 12.5,
    fontWeight: '700',
  },
  plusBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '900',
  },
  checkSquare: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1.8,
    borderColor: '#475569',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkTick: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '900',
  },
  deleteBtn: {
    backgroundColor: '#ef4444',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  deleteBtnText: {
    color: '#ffffff',
    fontSize: 11.5,
    fontWeight: '800',
  },
  heatmapMatrix: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  heatCol: {
    gap: 3.5,
  },
  heatSquare: {
    width: 12.5,
    height: 12.5,
    borderRadius: 3,
  },
  newHabitPrompt: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#334155',
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 4,
  },
  newHabitPromptText: {
    color: '#94a3b8',
    fontSize: 13.5,
    fontWeight: '800',
  },
});
