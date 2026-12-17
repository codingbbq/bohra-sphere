import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import {
  Check,
  Flame,
  Minus,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react-native';
import {
  buildHabitHeatmapColumns,
  computeHabitInsights,
  getTodayIsoDate,
  HabitCategory,
  HabitItem,
} from '@bohra-sphere/shared-types';
import { AppText } from '../components/ui/AppText';
import { cn } from '../components/ui/cn';
import { hapticImpactLight, hapticSelection } from '../services/haptics';
import { ICON_SIZE, TOKENS } from '../theme/tokens';

interface Props {
  habits: HabitItem[];
  isSyncedWithApi: boolean;
  onOpenNewHabit: () => void;
  onSelectHabitForInsights: (habit: HabitItem) => void;
  onUpdateTodayCount: (habitId: string, nextCount: number) => void;
  onDeleteHabit: (habitId: string) => void;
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
    <View className="flex-1 bg-canvas px-5 pt-4">
      {/* Top Header */}
      <View className="flex-row items-center justify-between mb-4">
        <View className="flex-1 pr-3">
          <AppText className="text-2xl font-inter-semibold tracking-tight text-ink">
            My Habits
          </AppText>
          <AppText className="text-sm text-muted tabular-nums mt-0.5">
            {habits.length} Active · {completedTodayTotal} Completed Today ·{' '}
            {isSyncedWithApi ? 'DB Synced' : 'Offline Mode'}
          </AppText>
        </View>

        <View className="flex-row items-center gap-2">
          <Pressable
            onPress={onOpenNewHabit}
            hitSlop={8}
            className="min-h-touch min-w-touch rounded-full bg-surface border border-hairline items-center justify-center active:opacity-75"
          >
            <Plus size={ICON_SIZE} color={TOKENS.ink} />
          </Pressable>

          <Pressable
            onPress={() => setManageMode((m) => !m)}
            hitSlop={8}
            className={cn(
              'min-h-touch min-w-touch rounded-full border items-center justify-center active:opacity-75',
              manageMode
                ? 'bg-brand border-brand'
                : 'bg-surface border-hairline',
            )}
          >
            <Pencil
              size={18}
              color={manageMode ? TOKENS.surface : TOKENS.muted}
            />
          </Pressable>
        </View>
      </View>

      {/* Category Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="flex-grow-0 mb-4"
        contentContainerClassName="flex-row gap-2"
      >
        {(
          [
            { key: 'ALL', label: 'All Habits' },
            { key: HabitCategory.AMAL, label: 'Deeni & Amal' },
            { key: HabitCategory.HEALTH, label: 'Health & Daily' },
          ] as const
        ).map((f) => {
          const active = categoryFilter === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => setCategoryFilter(f.key)}
              className={cn(
                'min-h-touch rounded-full px-3.5 py-1.5 border items-center justify-center active:opacity-80',
                active
                  ? 'bg-brand border-brand'
                  : 'bg-surface border-hairline',
              )}
            >
              <AppText
                className={cn(
                  'text-sm font-inter-medium',
                  active ? 'text-white' : 'text-ink',
                )}
              >
                {f.label}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Habit Heatmap Cards List */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="gap-4 pb-8"
      >
        {visibleHabits.map((habit) => {
          const stats = computeHabitInsights(habit, todayIso);
          const heatmapCols = buildHabitHeatmapColumns(habit, 18, todayIso);
          const target = Math.max(1, habit.targetCount || 1);

          return (
            <Pressable
              key={habit.id}
              onPress={() => onSelectHabitForInsights(habit)}
              className="rounded-xl bg-surface border border-hairline p-4 gap-3 active:opacity-90"
            >
              {/* Card Top Row: Title/Sub on left, Stepper or Checkbox on right */}
              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-1">
                  <View className="flex-row items-center gap-2">
                    <AppText
                      className="text-base font-inter-medium text-ink flex-shrink"
                      numberOfLines={1}
                    >
                      {habit.title}
                    </AppText>
                    {stats.currentStreak > 0 && (
                      <View className="flex-row items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5">
                        <Flame size={12} color="#065F46" />
                        <AppText className="text-xs font-inter-medium text-emerald-800 tabular-nums">
                          {stats.currentStreak}d
                        </AppText>
                      </View>
                    )}
                  </View>
                  <AppText className="text-sm text-muted mt-0.5" numberOfLines={1}>
                    {habit.subtitle || `${habit.goalPeriod || 'Daily'} goal`}
                  </AppText>
                </View>

                {manageMode ? (
                  <Pressable
                    onPress={() => onDeleteHabit(habit.id)}
                    hitSlop={8}
                    className="min-h-touch px-3 rounded-lg bg-slate-100 border border-hairline flex-row items-center gap-1.5 active:opacity-75"
                  >
                    <Trash2 size={16} color={TOKENS.ink} />
                    <AppText className="text-xs font-inter-medium text-ink">
                      Delete
                    </AppText>
                  </Pressable>
                ) : target > 1 ? (
                  <View className="flex-row items-center gap-2">
                    <Pressable
                      onPress={() => {
                        hapticSelection();
                        onUpdateTodayCount(
                          habit.id,
                          Math.max(0, stats.todayCount - 1),
                        );
                      }}
                      hitSlop={8}
                      className="min-h-touch min-w-touch rounded-lg bg-canvas border border-hairline items-center justify-center active:opacity-75"
                    >
                      <Minus size={16} color={TOKENS.ink} />
                    </Pressable>

                    <AppText className="text-sm font-inter-semibold text-ink tabular-nums min-w-touch text-center">
                      {stats.todayCount}
                      <AppText className="text-muted font-normal">/{target}</AppText>
                    </AppText>

                    <Pressable
                      onPress={() => {
                        hapticImpactLight();
                        onUpdateTodayCount(habit.id, stats.todayCount + 1);
                      }}
                      hitSlop={8}
                      className="min-h-touch min-w-touch rounded-lg bg-brand items-center justify-center active:opacity-80"
                    >
                      <Plus size={16} color={TOKENS.surface} />
                    </Pressable>
                  </View>
                ) : (
                  <Pressable
                    onPress={() => {
                      hapticImpactLight();
                      onUpdateTodayCount(
                        habit.id,
                        stats.isCompletedToday ? 0 : 1,
                      );
                    }}
                    hitSlop={8}
                    className={cn(
                      'min-h-touch min-w-touch rounded-lg border items-center justify-center active:opacity-80',
                      stats.isCompletedToday
                        ? 'bg-brand border-brand'
                        : 'bg-canvas border-hairline',
                    )}
                  >
                    <Check
                      size={18}
                      color={stats.isCompletedToday ? TOKENS.surface : TOKENS.muted}
                    />
                  </Pressable>
                )}
              </View>

              {/* 7-Row x 18-Week Contribution Heatmap */}
              <View className="flex-row justify-between pt-1">
                {heatmapCols.map((col, wIdx) => (
                  <View key={wIdx} className="flex-col gap-1">
                    {col.map((cell) => {
                      const intensityClass =
                        cell.intensity === 4
                          ? 'bg-brand'
                          : cell.intensity === 3
                            ? 'bg-slate-600'
                            : cell.intensity === 2
                              ? 'bg-slate-400'
                              : cell.intensity === 1
                                ? 'bg-slate-200'
                                : 'bg-canvas border border-hairline';

                      return (
                        <View
                          key={cell.isoDate}
                          className={cn(
                            'w-2.5 h-2.5 rounded-sm',
                            intensityClass,
                            cell.isFuture && 'opacity-25',
                          )}
                        />
                      );
                    })}
                  </View>
                ))}
              </View>
            </Pressable>
          );
        })}

        {/* Bottom Add Habit Card Prompt */}
        <Pressable
          onPress={onOpenNewHabit}
          className="min-h-touch rounded-xl bg-surface border border-hairline p-4 flex-row items-center justify-center gap-2 active:opacity-80"
        >
          <Plus size={ICON_SIZE} color={TOKENS.muted} />
          <AppText className="text-sm font-inter-medium text-ink">
            Create New Habit or Amal
          </AppText>
        </Pressable>
      </ScrollView>
    </View>
  );
};
