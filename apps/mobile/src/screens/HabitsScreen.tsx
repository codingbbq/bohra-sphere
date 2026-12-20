import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Check, Flame, Minus, Plus } from 'lucide-react-native';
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

const WEEKDAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export const HabitsScreen: React.FC<Props> = ({
  habits,
  isSyncedWithApi,
  onOpenNewHabit,
  onSelectHabitForInsights,
  onUpdateTodayCount,
}) => {
  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | HabitCategory>('ALL');

  const visibleHabits = useMemo(() => {
    if (categoryFilter === 'ALL') return habits;
    return habits.filter((h) => h.category === categoryFilter);
  }, [habits, categoryFilter]);

  const completedTodayTotal = useMemo(() => {
    return habits.filter((h) => computeHabitInsights(h, todayIso).isCompletedToday)
      .length;
  }, [habits, todayIso]);

  return (
    <View className="flex-1 bg-canvas px-5 pt-3">
      {/* Compact Summary + Add Button */}
      <View className="flex-row items-center justify-between mb-3">
        <AppText className="text-sm text-muted tabular-nums">
          {habits.length} Active · {completedTodayTotal} Completed ·{' '}
          {isSyncedWithApi ? 'Synced' : 'Offline'}
        </AppText>

        <Pressable
          onPress={onOpenNewHabit}
          hitSlop={8}
          className="min-h-touch min-w-touch rounded-full bg-brand items-center justify-center active:opacity-80"
        >
          <Plus size={18} color={TOKENS.surface} />
        </Pressable>
      </View>

      {/* Category Filter Pills */}
      <View className="flex-row gap-2 mb-4">
        {(
          [
            { key: 'ALL', label: 'All' },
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
                'flex-1 rounded-full py-2 border items-center justify-center active:opacity-80',
                active
                  ? 'bg-brand border-brand'
                  : 'bg-surface border-hairline',
              )}
            >
              <AppText
                className={cn(
                  'text-xs font-inter-medium',
                  active ? 'text-white' : 'text-ink',
                )}
              >
                {f.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {/* Habit Cards List */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="gap-3 pb-8"
      >
        {visibleHabits.map((habit) => {
          const stats = computeHabitInsights(habit, todayIso);
          const heatmapCols = buildHabitHeatmapColumns(habit, 1, todayIso);
          const currentWeek = heatmapCols[heatmapCols.length - 1] ?? [];
          const target = Math.max(1, habit.targetCount || 1);

          return (
            <Pressable
              key={habit.id}
              onPress={() => onSelectHabitForInsights(habit)}
              className="rounded-xl bg-surface border border-hairline p-4 gap-3 active:opacity-90"
            >
              {/* Card Top Row */}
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

                {target > 1 ? (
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

              {/* Single-Row 7-Day Weekly Strip */}
              <View className="flex-row justify-between gap-1.5 pt-1">
                {currentWeek.map((cell, idx) => {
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
                    <View key={cell.isoDate} className="flex-1 items-center gap-1">
                      <AppText className="text-xs text-muted">
                        {WEEKDAY_LABELS[idx] ?? ''}
                      </AppText>
                      <View
                        className={cn(
                          'w-full h-2.5 rounded-sm',
                          intensityClass,
                          cell.isFuture && 'opacity-25',
                        )}
                      />
                    </View>
                  );
                })}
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
