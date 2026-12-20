import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Minus,
  Plus,
  Trash2,
} from 'lucide-react-native';
import {
  buildGregorianMonthGrid,
  buildHabitHeatmapColumns,
  computeHabitInsights,
  getTodayIsoDate,
  GREGORIAN_MONTHS,
  HabitItem,
  parseIsoDate,
} from '@bohra-sphere/shared-types';
import { AppText } from '../components/ui/AppText';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { cn } from '../components/ui/cn';
import { hapticImpactLight, hapticSelection } from '../services/haptics';
import { ICON_SIZE, TOKENS } from '../theme/tokens';

interface Props {
  habit: HabitItem;
  onBack: () => void;
  onUpdateDateCount: (
    habitId: string,
    isoDate: string,
    nextCount: number,
  ) => void;
  onDeleteHabit: (habitId: string) => void;
}

const WEEKDAY_HEADERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export const HabitDetailScreen: React.FC<Props> = ({
  habit,
  onBack,
  onUpdateDateCount,
  onDeleteHabit,
}) => {
  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const initialParts = useMemo(() => parseIsoDate(todayIso), [todayIso]);

  const [calYear, setCalYear] = useState(initialParts.year);
  const [calMonth, setCalMonth] = useState(initialParts.month);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const stats = useMemo(
    () => computeHabitInsights(habit, todayIso),
    [habit, todayIso],
  );
  const heatmapCols = useMemo(
    () => buildHabitHeatmapColumns(habit, 18, todayIso),
    [habit, todayIso],
  );
  const monthGrid = useMemo(
    () => buildGregorianMonthGrid(calYear, calMonth, todayIso),
    [calYear, calMonth, todayIso],
  );

  const target = Math.max(1, habit.targetCount || 1);
  const monthLabel = `${GREGORIAN_MONTHS[calMonth - 1]?.name ?? ''} ${calYear}`;

  const stepMonth = (delta: number) => {
    hapticSelection();
    let nextMonth = calMonth + delta;
    let nextYear = calYear;
    if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    } else if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    setCalMonth(nextMonth);
    setCalYear(nextYear);
  };

  return (
    <View className="flex-1 bg-canvas">
      {/* Top Header */}
      <View className="flex-row items-center justify-between px-5 pt-3 pb-3 gap-3">
        <Pressable
          onPress={onBack}
          hitSlop={8}
          className="min-h-touch min-w-touch rounded-full bg-surface border border-hairline items-center justify-center active:opacity-75"
        >
          <ArrowLeft size={ICON_SIZE} color={TOKENS.ink} />
        </Pressable>

        <View className="flex-1">
          <AppText
            className="text-lg font-inter-semibold tracking-tight text-ink"
            numberOfLines={1}
          >
            {habit.title}
          </AppText>
          <AppText className="text-xs text-muted" numberOfLines={1}>
            {habit.subtitle || `${habit.goalPeriod || 'Daily'} goal`}
          </AppText>
        </View>

        <Pressable
          onPress={() => setShowDeleteConfirm(true)}
          hitSlop={8}
          className="min-h-touch min-w-touch rounded-full bg-surface border border-hairline items-center justify-center active:opacity-75"
        >
          <Trash2 size={18} color={TOKENS.muted} />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="px-5 pb-10 gap-4"
      >
        {/* Today's Progress Card */}
        <View className="rounded-xl bg-surface border border-hairline p-4 flex-row items-center justify-between gap-3">
          <View className="flex-1">
            <AppText className="text-xs font-inter-medium uppercase tracking-wider text-muted">
              Today's Progress
            </AppText>
            <AppText className="text-xl font-inter-semibold text-ink tabular-nums mt-0.5">
              {stats.todayCount} / {target}{' '}
              <AppText className="text-sm font-normal text-muted">
                {habit.unitLabel || 'times'}
              </AppText>
            </AppText>
          </View>

          {target > 1 ? (
            <View className="flex-row items-center gap-2">
              <Pressable
                onPress={() => {
                  hapticSelection();
                  onUpdateDateCount(
                    habit.id,
                    todayIso,
                    Math.max(0, stats.todayCount - 1),
                  );
                }}
                hitSlop={8}
                className="min-h-touch min-w-touch rounded-lg bg-canvas border border-hairline items-center justify-center active:opacity-75"
              >
                <Minus size={16} color={TOKENS.ink} />
              </Pressable>

              <Pressable
                onPress={() => {
                  hapticImpactLight();
                  onUpdateDateCount(habit.id, todayIso, stats.todayCount + 1);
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
                onUpdateDateCount(
                  habit.id,
                  todayIso,
                  stats.isCompletedToday ? 0 : 1,
                );
              }}
              hitSlop={8}
              className={cn(
                'min-h-touch px-4 rounded-xl border flex-row items-center gap-1.5 active:opacity-80',
                stats.isCompletedToday
                  ? 'bg-brand border-brand'
                  : 'bg-canvas border-hairline',
              )}
            >
              <Check
                size={16}
                color={stats.isCompletedToday ? TOKENS.surface : TOKENS.muted}
              />
              <AppText
                className={cn(
                  'text-xs font-inter-medium',
                  stats.isCompletedToday ? 'text-white' : 'text-ink',
                )}
              >
                {stats.isCompletedToday ? 'Completed' : 'Mark Done'}
              </AppText>
            </Pressable>
          )}
        </View>

        {/* Stats Row */}
        <View className="flex-row gap-3">
          <View className="flex-1 rounded-xl bg-surface border border-hairline p-4 gap-1">
            <View className="flex-row items-center gap-1">
              <Flame size={14} color={TOKENS.muted} />
              <AppText className="text-xs font-inter-medium uppercase tracking-wider text-muted">
                Current
              </AppText>
            </View>
            <AppText className="text-2xl font-inter-semibold text-ink tabular-nums">
              {stats.currentStreak}d
            </AppText>
          </View>

          <View className="flex-1 rounded-xl bg-surface border border-hairline p-4 gap-1">
            <AppText className="text-xs font-inter-medium uppercase tracking-wider text-muted">
              Best
            </AppText>
            <AppText className="text-2xl font-inter-semibold text-ink tabular-nums">
              {stats.bestStreak}d
            </AppText>
          </View>

          <View className="flex-1 rounded-xl bg-surface border border-hairline p-4 gap-1">
            <AppText className="text-xs font-inter-medium uppercase tracking-wider text-muted">
              Today
            </AppText>
            <AppText className="text-2xl font-inter-semibold text-ink tabular-nums">
              {stats.todayCount}
            </AppText>
          </View>
        </View>

        {/* Multi-Month 18-Week Consistency Heatmap */}
        <View className="rounded-xl bg-surface border border-hairline p-4 gap-3">
          <AppText className="text-xs font-inter-medium uppercase tracking-wider text-muted">
            18-Week Consistency
          </AppText>
          <View className="flex-row justify-between">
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
        </View>

        {/* Individual Month Heatmap */}
        <View className="rounded-xl bg-surface border border-hairline p-4 gap-3">
          <View className="flex-row items-center justify-between">
            <Pressable
              onPress={() => stepMonth(-1)}
              hitSlop={8}
              className="min-h-touch min-w-touch rounded-lg bg-canvas border border-hairline items-center justify-center active:opacity-75"
            >
              <ChevronLeft size={18} color={TOKENS.ink} />
            </Pressable>

            <AppText className="text-sm font-inter-semibold text-ink">
              {monthLabel}
            </AppText>

            <Pressable
              onPress={() => stepMonth(1)}
              hitSlop={8}
              className="min-h-touch min-w-touch rounded-lg bg-canvas border border-hairline items-center justify-center active:opacity-75"
            >
              <ChevronRight size={18} color={TOKENS.ink} />
            </Pressable>
          </View>

          <View className="flex-row">
            {WEEKDAY_HEADERS.map((d, idx) => (
              <AppText
                key={idx}
                className="flex-1 text-center text-xs font-inter-medium text-muted"
              >
                {d}
              </AppText>
            ))}
          </View>

          <View className="flex-row flex-wrap">
            {monthGrid.map((cell, idx) => {
              const count = habit.logsByDate?.[cell.isoDate] ?? 0;
              const isCompleted = count >= target;
              const isPartial = count > 0 && count < target;

              return (
                <Pressable
                  key={`${cell.isoDate}-${idx}`}
                  disabled={!cell.isCurrentMonth}
                  onPress={() => {
                    if (!cell.isCurrentMonth) return;
                    hapticSelection();
                    const next = isCompleted ? 0 : target;
                    onUpdateDateCount(habit.id, cell.isoDate, next);
                  }}
                  style={{ width: '14.285%' }}
                  className={cn(
                    'py-2 items-center justify-center rounded-lg',
                    !cell.isCurrentMonth && 'opacity-0',
                    cell.isCurrentMonth && isCompleted && 'bg-brand',
                    cell.isCurrentMonth && isPartial && 'bg-slate-200',
                    cell.isCurrentMonth &&
                      !isCompleted &&
                      !isPartial &&
                      cell.isToday &&
                      'bg-slate-100',
                  )}
                >
                  <AppText
                    className={cn(
                      'text-xs font-inter-medium tabular-nums',
                      isCompleted ? 'text-white' : 'text-ink',
                    )}
                  >
                    {cell.gregorian.day}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={showDeleteConfirm}
        title="Delete Habit"
        message={`Are you sure you want to delete "${habit.title}"? This action cannot be undone.`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
        onCancel={() => setShowDeleteConfirm(false)}
        onConfirm={() => {
          setShowDeleteConfirm(false);
          onDeleteHabit(habit.id);
          onBack();
        }}
      />
    </View>
  );
};
