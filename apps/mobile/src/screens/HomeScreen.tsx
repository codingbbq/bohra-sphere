import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import {
  BookOpen,
  Check,
  ChevronRight,
  Clock,
  Flame,
  Mail,
  Megaphone,
  Moon,
  Plus,
  Shield,
  Sparkles,
  Waves,
} from 'lucide-react-native';
import {
  calculateFatemiTimings,
  ClientResolvedModuleFlag,
  computeHabitInsights,
  FeatureModuleKey,
  getTodayIsoDate,
  gregorianToMisri,
  HabitItem,
  PublicQaiyaamOverview,
} from '@bohra-sphere/shared-types';
import { NoorTrailModal } from '../components/home/NoorTrailModal';
import { TasbeehPreset } from '../components/home/TasbeehCounterModal';
import { AppText } from '../components/ui/AppText';
import { cn } from '../components/ui/cn';
import { hapticImpactLight, hapticSelection } from '../services/haptics';
import { ICON_SIZE, TOKENS } from '../theme/tokens';

interface Props {
  noorPoints: number;
  tasbeehCount: number;
  activeTasbeeh: TasbeehPreset;
  streakDays: number;
  habits: HabitItem[];
  moduleFlags?: Record<FeatureModuleKey, ClientResolvedModuleFlag>;
  isAdminPreviewMode?: boolean;
  qaiyaam?: PublicQaiyaamOverview;
  onUpdateHabitTodayCount: (habitId: string, nextCount: number) => void;
  onOpenNewHabitModal: () => void;
  onOpenHabitsTrackerTab: () => void;
  onOpenHabitInsights: (habit: HabitItem) => void;
  onOpenTasbeehWindow: () => void;
  onOpenCalendarTab: () => void;
  hostedEventsCount: number;
  totalYesRsvps: number;
  onOpenEventsHub: () => void;
  onOpenAccountSheet?: () => void;
}

const WEEKLY_PAST_BARS = [0.38, 0.62, 0.28, 0.78, 0.52, 0.44];
const MINI_HEATMAP = [1, 2, 3, 1, 4, 3, 2, 3, 4, 1, 3, 4];

export const HomeScreen: React.FC<Props> = ({
  noorPoints,
  tasbeehCount,
  activeTasbeeh,
  streakDays,
  habits,
  moduleFlags,
  isAdminPreviewMode = false,
  qaiyaam,
  onUpdateHabitTodayCount,
  onOpenNewHabitModal,
  onOpenHabitsTrackerTab,
  onOpenHabitInsights,
  onOpenTasbeehWindow,
  onOpenCalendarTab,
  hostedEventsCount,
  totalYesRsvps,
  onOpenEventsHub,
  onOpenAccountSheet,
}) => {
  const [showNoorTrail, setShowNoorTrail] = useState(false);

  const showHomeCard = (key: FeatureModuleKey) =>
    moduleFlags ? moduleFlags[key]?.showOnHome !== false : true;

  const activeNotices = useMemo(() => {
    if (!moduleFlags) return [];
    return Object.values(moduleFlags).filter(
      (m) => m.maintenanceMessage && m.maintenanceMessage.trim().length > 0,
    );
  }, [moduleFlags]);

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

  const completedHabitsCount = useMemo(() => {
    return habits.filter((h) => computeHabitInsights(h, todayIso).isCompletedToday)
      .length;
  }, [habits, todayIso]);

  const todayBarRatio = Math.max(0.2, Math.min(1, tasbeehCount / activeTasbeeh.goal));

  return (
    <View className="flex-1 bg-canvas">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="px-5 pt-4 pb-8 gap-4"
      >
        {/* 1. Greeting Header */}
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1">
            <AppText className="text-sm text-muted">Assalam Walekum,</AppText>
            <AppText className="text-2xl font-inter-semibold tracking-tight text-ink mt-0.5">
              Idrish
            </AppText>
            <AppText className="text-sm text-muted tabular-nums mt-0.5">
              {todayMisri.arabicDay} · {todayMisri.day} {todayMisri.monthName}{' '}
              {todayMisri.year}H
            </AppText>
          </View>

          <View className="flex-row items-center gap-2 pt-1">
            <View className="flex-row items-center gap-1.5 rounded-full bg-surface border border-hairline px-3 py-1.5">
              <Sparkles size={14} color={TOKENS.muted} />
              <AppText className="text-xs font-inter-semibold text-ink tabular-nums">
                {noorPoints} NP
              </AppText>
            </View>
            {onOpenAccountSheet && (
              <Pressable
                onPress={onOpenAccountSheet}
                hitSlop={8}
                className="min-h-touch min-w-touch rounded-full bg-surface border border-hairline items-center justify-center active:opacity-75"
              >
                <AppText className="text-xs font-inter-semibold text-ink">
                  IB
                </AppText>
              </Pressable>
            )}
          </View>
        </View>

        {isAdminPreviewMode && (
          <View className="rounded-xl bg-slate-100 border border-hairline px-3.5 py-2.5 flex-row items-center gap-2">
            <Shield size={16} color={TOKENS.ink} />
            <AppText className="text-xs font-inter-medium text-ink flex-1">
              ADMIN PREVIEW ACTIVE · Showing staged preview modules
            </AppText>
          </View>
        )}

        {activeNotices.map((notice) => (
          <View
            key={notice.key}
            className="rounded-xl bg-slate-100 border border-hairline px-3.5 py-2.5 flex-row items-center gap-2"
          >
            <Megaphone size={16} color={TOKENS.muted} />
            <AppText className="text-xs font-inter-medium text-ink flex-1">
              {notice.label}: {notice.maintenanceMessage}
            </AppText>
          </View>
        ))}

        {/* 2. Qaiyaam Sharif Card */}
        {showHomeCard('qaiyaam_sharif') && (
          <Pressable
            onPress={() => setShowNoorTrail(true)}
            className="rounded-xl bg-surface border border-hairline p-4 flex-row items-center justify-between gap-3 active:opacity-85"
          >
            <View className="flex-1 gap-1">
              <View className="flex-row items-center gap-1.5">
                <Moon size={14} color={TOKENS.muted} />
                <AppText className="text-xs font-inter-medium uppercase tracking-wider text-muted">
                  Qaiyaam Sharif
                </AppText>
              </View>
              <AppText className="text-base font-inter-medium text-ink">
                Aqa Moula TUS is currently in{' '}
                {qaiyaam?.current.currentCity || 'Mumbai'}
              </AppText>
              <AppText className="text-sm text-muted" numberOfLines={1}>
                {qaiyaam?.current.upcomingSchedule ||
                  qaiyaam?.current.programSubtitle ||
                  'Next: Waaz Mubarak · Saifee Masjid, 6:00 PM'}
              </AppText>
            </View>
            <ChevronRight size={ICON_SIZE} color={TOKENS.muted} />
          </Pressable>
        )}

        {/* 3. Next Prayer Timing Banner */}
        {showHomeCard('prayer_times') && (
          <Pressable
            onPress={onOpenCalendarTab}
            className="rounded-xl bg-surface border border-hairline p-4 flex-row items-center justify-between gap-3 active:opacity-85"
          >
            <View className="flex-1 gap-1">
              <AppText className="text-xs font-inter-medium uppercase tracking-wider text-muted">
                Next Namaaz · Mumbai
              </AppText>
              <AppText className="text-lg font-inter-semibold text-ink">
                {salat.nextSalat.label}
              </AppText>
              <AppText className="text-sm text-muted tabular-nums">
                {salat.nextSalat.time12h} · {countdownFormatted}
              </AppText>
            </View>

            <View className="items-end gap-1.5">
              <Clock size={ICON_SIZE} color={TOKENS.muted} />
              <AppText className="text-xs font-inter-medium text-ink">
                All Times
              </AppText>
            </View>
          </Pressable>
        )}

        {/* 4. My Habits / To-Do Widget */}
        {showHomeCard('habits') && (
          <View className="rounded-xl bg-surface border border-hairline p-4 gap-3">
            <Pressable
              onPress={onOpenHabitsTrackerTab}
              className="flex-row items-center justify-between active:opacity-75"
            >
              <View>
                <AppText className="text-lg font-inter-semibold tracking-tight text-ink">
                  My Habits
                </AppText>
                <AppText className="text-sm text-muted tabular-nums">
                  {completedHabitsCount} of {habits.length} completed today
                </AppText>
              </View>

              <View className="flex-row items-center gap-1">
                <AppText className="text-xs font-inter-medium text-ink">
                  Streaks
                </AppText>
                <ChevronRight size={16} color={TOKENS.muted} />
              </View>
            </Pressable>

            <View className="h-px bg-hairline" />

            <View className="gap-2.5">
              {habits.map((habit) => {
                const stats = computeHabitInsights(habit, todayIso);
                const target = Math.max(1, habit.targetCount || 1);

                return (
                  <View
                    key={habit.id}
                    className="flex-row items-center justify-between gap-3"
                  >
                    <Pressable
                      onPress={() => {
                        hapticSelection();
                        if (target === 1) {
                          onUpdateHabitTodayCount(
                            habit.id,
                            stats.isCompletedToday ? 0 : 1,
                          );
                        } else {
                          const next =
                            stats.todayCount >= target ? 0 : stats.todayCount + 1;
                          onUpdateHabitTodayCount(habit.id, next);
                        }
                      }}
                      hitSlop={8}
                      className={cn(
                        'min-h-touch min-w-touch rounded-lg border items-center justify-center active:opacity-75',
                        stats.isCompletedToday
                          ? 'bg-brand border-brand'
                          : 'bg-canvas border-hairline',
                      )}
                    >
                      {stats.isCompletedToday ? (
                        <Check size={18} color={TOKENS.surface} />
                      ) : target > 1 && stats.todayCount > 0 ? (
                        <AppText className="text-xs font-inter-semibold text-ink tabular-nums">
                          {stats.todayCount}
                        </AppText>
                      ) : null}
                    </Pressable>

                    <Pressable
                      onPress={() => onOpenHabitInsights(habit)}
                      className="flex-1 py-1 active:opacity-75"
                    >
                      <View className="flex-row items-center gap-2">
                        <AppText
                          numberOfLines={1}
                          className={cn(
                            'text-base font-inter-medium flex-shrink',
                            stats.isCompletedToday
                              ? 'text-muted line-through'
                              : 'text-ink',
                          )}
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
                      {habit.subtitle ? (
                        <AppText className="text-sm text-muted" numberOfLines={1}>
                          {habit.subtitle}
                        </AppText>
                      ) : null}
                    </Pressable>

                    {target > 1 && (
                      <View className="flex-row items-center gap-2">
                        <AppText className="text-xs font-inter-medium text-muted tabular-nums">
                          {stats.todayCount}/{target}
                        </AppText>
                        <Pressable
                          onPress={() => {
                            hapticImpactLight();
                            onUpdateHabitTodayCount(habit.id, stats.todayCount + 1);
                          }}
                          hitSlop={8}
                          className="min-h-touch min-w-touch rounded-lg bg-brand items-center justify-center active:opacity-80"
                        >
                          <Plus size={16} color={TOKENS.surface} />
                        </Pressable>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>

            <View className="flex-row items-center justify-between pt-1">
              <AppText className="text-xs text-muted">
                Tap any habit for 6-month insights
              </AppText>
              <Pressable
                onPress={onOpenNewHabitModal}
                hitSlop={8}
                className="min-h-touch min-w-touch rounded-full bg-canvas border border-hairline items-center justify-center active:opacity-75"
              >
                <Plus size={18} color={TOKENS.ink} />
              </Pressable>
            </View>
          </View>
        )}

        {/* 5. Today's Tasbeeh Counter Widget */}
        {showHomeCard('tasbeeh') && (
          <Pressable
            onPress={onOpenTasbeehWindow}
            className="rounded-xl bg-surface border border-hairline p-4 gap-3 active:opacity-85"
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <Flame size={ICON_SIZE} color={TOKENS.muted} />
                <AppText className="text-lg font-inter-semibold tracking-tight text-ink">
                  Today's tasbeeh
                </AppText>
              </View>
              <View className="flex-row items-center gap-1">
                <AppText className="text-xs font-inter-medium text-ink">
                  Open
                </AppText>
                <ChevronRight size={16} color={TOKENS.muted} />
              </View>
            </View>

            <AppText className="text-sm text-muted">{activeTasbeeh.title}</AppText>

            <View className="flex-row items-end justify-between">
              <View>
                <AppText className="text-2xl font-inter-semibold text-ink tabular-nums">
                  {tasbeehCount}
                </AppText>
                <AppText className="text-xs text-muted tabular-nums">
                  of {activeTasbeeh.goal} goal
                </AppText>
              </View>

              <View className="flex-row items-end gap-1.5">
                {WEEKLY_PAST_BARS.map((ratio, idx) => (
                  <View
                    key={idx}
                    style={{ height: Math.round(ratio * 48) }}
                    className="w-2.5 rounded-sm bg-slate-200"
                  />
                ))}
                <View
                  style={{ height: Math.round(todayBarRatio * 48) }}
                  className="w-2.5 rounded-sm bg-brand"
                />
              </View>
            </View>

            <View className="h-px bg-hairline" />

            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-1">
                {MINI_HEATMAP.map((lvl, idx) => (
                  <View
                    key={idx}
                    className={cn(
                      'w-2.5 h-2.5 rounded-sm',
                      lvl === 4
                        ? 'bg-brand'
                        : lvl === 3
                          ? 'bg-slate-600'
                          : lvl === 2
                            ? 'bg-slate-400'
                            : 'bg-slate-200',
                    )}
                  />
                ))}
              </View>
              <AppText className="text-xs font-inter-medium text-muted tabular-nums">
                {streakDays}-day streak
              </AppText>
            </View>
          </Pressable>
        )}

        {/* 6. Events & Invitations Hub Card */}
        {showHomeCard('events_invites') && (
          <Pressable
            onPress={onOpenEventsHub}
            className="rounded-xl bg-surface border border-hairline p-4 flex-row items-center justify-between gap-3 active:opacity-85"
          >
            <View className="flex-1 gap-1">
              <View className="flex-row items-center gap-1.5">
                <Mail size={14} color={TOKENS.muted} />
                <AppText className="text-xs font-inter-medium uppercase tracking-wider text-muted">
                  Events & Invitations
                </AppText>
              </View>
              <AppText className="text-base font-inter-medium text-ink">
                Host Theris, Majlis or Wedding
              </AppText>
              <AppText className="text-sm text-muted tabular-nums">
                {hostedEventsCount} hosted · {totalYesRsvps} Yes RSVPs
              </AppText>
            </View>
            <View className="rounded-full bg-brand px-3.5 py-2">
              <AppText className="text-xs font-inter-medium text-white">
                Invite
              </AppText>
            </View>
          </Pressable>
        )}

        {/* Optional Staged / Preview Module Cards controlled via Feature Flags */}
        {showHomeCard('dua_adrift') && (
          <View className="rounded-xl bg-surface border border-hairline p-4 gap-1">
            <View className="flex-row items-center gap-1.5">
              <Waves size={14} color={TOKENS.muted} />
              <AppText className="text-xs font-inter-medium uppercase tracking-wider text-muted">
                Dua Dariya · {moduleFlags?.dua_adrift?.isPreview ? 'Admin Preview' : 'Live'}
              </AppText>
            </View>
            <AppText className="text-base font-inter-medium text-ink">
              Anonymous Message in a Bottle
            </AppText>
            <AppText className="text-sm text-muted">
              Cast anonymous duas across the global community ocean.
            </AppText>
          </View>
        )}

        {showHomeCard('deedar_journal') && (
          <View className="rounded-xl bg-surface border border-hairline p-4 gap-1">
            <View className="flex-row items-center gap-1.5">
              <BookOpen size={14} color={TOKENS.muted} />
              <AppText className="text-xs font-inter-medium uppercase tracking-wider text-muted">
                Deedar Journal ·{' '}
                {moduleFlags?.deedar_journal?.isPreview ? 'Admin Preview' : 'Live'}
              </AppText>
            </View>
            <AppText className="text-base font-inter-medium text-ink">
              Private Moula Deedar Timeline
            </AppText>
            <AppText className="text-sm text-muted">
              Strictly private spiritual reflections & anniversary reminders.
            </AppText>
          </View>
        )}
      </ScrollView>

      <NoorTrailModal
        visible={showNoorTrail}
        onClose={() => setShowNoorTrail(false)}
        qaiyaam={qaiyaam}
      />
    </View>
  );
};
