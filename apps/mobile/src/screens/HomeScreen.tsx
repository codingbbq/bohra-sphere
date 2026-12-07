import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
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
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 1. Greeting Header */}
        <View style={styles.greetingRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.salamText}>Assalam Walekum,</Text>
            <Text style={styles.userNameText}>Idrish 👋</Text>
            <Text style={styles.hijriSubText}>
              {todayMisri.arabicDay} · {todayMisri.day} {todayMisri.monthName}{' '}
              {todayMisri.year}H
            </Text>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
            <View style={[styles.npBadge, { marginTop: 0 }]}>
              <Text style={styles.npBadgeText}>✨ {noorPoints} NP</Text>
            </View>
            {onOpenAccountSheet && (
              <TouchableOpacity
                onPress={onOpenAccountSheet}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: '#d8f3dc',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1.5,
                  borderColor: '#1b4d3e',
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '900', color: '#1b4d3e' }}>IB</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {isAdminPreviewMode && (
          <View
            style={{
              backgroundColor: '#fef3c7',
              borderWidth: 1.5,
              borderColor: '#f59e0b',
              borderRadius: 12,
              paddingHorizontal: 12,
              paddingVertical: 8,
              marginBottom: 12,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#92400e' }}>
              🛡️ ADMIN PREVIEW ACTIVE · Showing staged preview modules
            </Text>
          </View>
        )}

        {activeNotices.map((notice) => (
          <View
            key={notice.key}
            style={{
              backgroundColor: '#fffbeb',
              borderWidth: 1,
              borderColor: '#fcd34d',
              borderRadius: 12,
              paddingHorizontal: 12,
              paddingVertical: 8,
              marginBottom: 10,
            }}
          >
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#92400e' }}>
              📢 {notice.label}: {notice.maintenanceMessage}
            </Text>
          </View>
        ))}

        {/* 2. Qaiyaam Sharif Card */}
        {showHomeCard('qaiyaam_sharif') && (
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
                Aqa Moula TUS is currently in{' '}
                {qaiyaam?.current.currentCity || 'Mumbai'}
              </Text>
              <Text style={styles.qaiyaamNextText}>
                {qaiyaam?.current.upcomingSchedule ||
                  qaiyaam?.current.programSubtitle ||
                  'Next: Waaz Mubarak · Saifee Masjid, 6:00 PM'}
              </Text>
            </View>
            <Text style={styles.qaiyaamChevron}>›</Text>
          </TouchableOpacity>
        )}

        {/* 3. Next Prayer Timing Banner */}
        {showHomeCard('prayer_times') && (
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

            <View style={styles.prayerArtworkCircle}>
              <Text style={styles.prayerArtworkEmoji}>🕌</Text>
              <Text style={styles.prayerViewAll}>All Times ›</Text>
            </View>
          </TouchableOpacity>
        )}

        {/* 4. My Habits / To-Do Widget (Connected to Full Habits Module!) */}
        {showHomeCard('habits') && (
        <View style={styles.habitsCard}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={onOpenHabitsTrackerTab}
            style={styles.habitsHeader}
          >
            <View>
              <Text style={styles.habitsTitle}>My Habits</Text>
              <Text style={styles.habitsSub}>
                {completedHabitsCount} of {habits.length} completed today
              </Text>
            </View>

            <View style={styles.streaksLinkWrap}>
              <Text style={styles.streaksLinkText}>Streaks ›</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          <View style={styles.todoListWrap}>
            {habits.map((habit) => {
              const stats = computeHabitInsights(habit, todayIso);
              const target = Math.max(1, habit.targetCount || 1);

              return (
                <View key={habit.id} style={styles.todoRow}>
                  {/* Left Checkbox or Status Indicator */}
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => {
                      try {
                        Haptics.selectionAsync();
                      } catch {}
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
                    style={[
                      styles.checkbox,
                      { borderColor: habit.colorHex },
                      stats.isCompletedToday && {
                        backgroundColor: habit.colorHex,
                      },
                    ]}
                  >
                    {stats.isCompletedToday ? (
                      <Text style={styles.checkmark}>✓</Text>
                    ) : target > 1 && stats.todayCount > 0 ? (
                      <Text style={[styles.partialNum, { color: habit.colorHex }]}>
                        {stats.todayCount}
                      </Text>
                    ) : null}
                  </TouchableOpacity>

                  {/* Middle Title & Subtitle -> Tapping opens Habit Insights! */}
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => onOpenHabitInsights(habit)}
                    style={{ flex: 1 }}
                  >
                    <View style={styles.todoTitleLine}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.todoTitle,
                          stats.isCompletedToday && styles.todoTitleDone,
                        ]}
                      >
                        {habit.icon} {habit.title}
                      </Text>
                      {stats.currentStreak > 0 && (
                        <Text style={styles.inlineStreak}>
                          🔥 {stats.currentStreak}d
                        </Text>
                      )}
                    </View>
                    {habit.subtitle ? (
                      <Text style={styles.todoSubtitle} numberOfLines={1}>
                        {habit.subtitle}
                      </Text>
                    ) : null}
                  </TouchableOpacity>

                  {/* Right Inline Counter for multi-step goals (e.g. 5/8 glasses) */}
                  {target > 1 && (
                    <View style={styles.miniCounterWrap}>
                      <Text style={styles.miniCounterText}>
                        {stats.todayCount}/{target}
                      </Text>
                      <TouchableOpacity
                        onPress={() => {
                          try {
                            Haptics.impactAsync(
                              Haptics.ImpactFeedbackStyle.Light,
                            );
                          } catch {}
                          onUpdateHabitTodayCount(habit.id, stats.todayCount + 1);
                        }}
                        style={[
                          styles.miniPlusBtn,
                          { backgroundColor: habit.colorHex },
                        ]}
                      >
                        <Text style={styles.miniPlusText}>＋</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              );
            })}
          </View>

          {/* Bottom Row: Tap hint + Circular '+' Button -> opens New Habit Page */}
          <View style={styles.habitsFooterRow}>
            <Text style={styles.habitStreakHint}>
              Tap any habit for 6-month insights
            </Text>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={onOpenNewHabitModal}
              style={styles.addHabitCircleBtn}
            >
              <Text style={styles.addHabitPlus}>＋</Text>
            </TouchableOpacity>
          </View>
        </View>
        )}

        {/* 5. Today's Tasbeeh Counter Widget */}
        {showHomeCard('tasbeeh') && (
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
        )}

        {/* 6. Events & Invitations Hub Card (Theris / Majlis / Weddings) */}
        {showHomeCard('events_invites') && (
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={onOpenEventsHub}
          style={styles.eventsHubCard}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.eventsHubTag}>
              ✉️ EVENTS & INVITATIONS · SMS / WHATSAPP
            </Text>
            <Text style={styles.eventsHubTitle}>
              Host Theris, Majlis or Wedding
            </Text>
            <Text style={styles.eventsHubSub}>
              {hostedEventsCount} hosted event{hostedEventsCount === 1 ? '' : 's'} · ✅{' '}
              {totalYesRsvps} Yes RSVP{totalYesRsvps === 1 ? '' : 's'} · Auto Map Link
            </Text>
          </View>
          <View style={styles.eventsHubPill}>
            <Text style={styles.eventsHubPillText}>Invite ›</Text>
          </View>
        </TouchableOpacity>
        )}

        {/* Optional Staged / Preview Module Cards controlled via Feature Flags */}
        {showHomeCard('dua_adrift') && (
          <View
            style={[
              styles.eventsHubCard,
              { backgroundColor: '#0e7490', borderColor: '#155e75', marginTop: 12 },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.eventsHubTag, { color: '#cffafe' }]}>
                🌊 DUA DARIYA · {moduleFlags?.dua_adrift?.isPreview ? 'ADMIN PREVIEW' : 'LIVE'}
              </Text>
              <Text style={[styles.eventsHubTitle, { color: '#ffffff' }]}>
                Anonymous Message in a Bottle
              </Text>
              <Text style={[styles.eventsHubSub, { color: '#e0f2fe' }]}>
                Cast anonymous duas across the global community ocean.
              </Text>
            </View>
          </View>
        )}

        {showHomeCard('deedar_journal') && (
          <View
            style={[
              styles.eventsHubCard,
              { backgroundColor: '#1b4d3e', borderColor: '#14532d', marginTop: 12 },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.eventsHubTag, { color: '#d8f3dc' }]}>
                📖 DEEDAR JOURNAL ·{' '}
                {moduleFlags?.deedar_journal?.isPreview ? 'ADMIN PREVIEW' : 'LIVE'}
              </Text>
              <Text style={[styles.eventsHubTitle, { color: '#ffffff' }]}>
                Private Moula Deedar Timeline
              </Text>
              <Text style={[styles.eventsHubSub, { color: '#bbf7d0' }]}>
                Strictly private spiritual reflections & anniversary reminders.
              </Text>
            </View>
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

  // My Habits Widget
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
    fontSize: 18,
    fontWeight: '900',
    color: '#1b4d3e',
  },
  habitsSub: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '600',
    marginTop: 2,
  },
  streaksLinkWrap: {
    backgroundColor: '#d8f3dc',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  streaksLinkText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1b4d3e',
  },
  divider: {
    height: 1.5,
    backgroundColor: '#f3f4f6',
    marginVertical: 12,
  },
  todoListWrap: {
    gap: 12,
  },
  todoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 3,
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
  checkmark: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '900',
  },
  partialNum: {
    fontSize: 11,
    fontWeight: '900',
  },
  todoTitleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  todoTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#1f2937',
    flexShrink: 1,
  },
  todoTitleDone: {
    color: '#9ca3af',
    textDecorationLine: 'line-through',
  },
  inlineStreak: {
    fontSize: 11,
    fontWeight: '800',
    color: '#d97706',
  },
  todoSubtitle: {
    fontSize: 11.5,
    color: '#9ca3af',
    marginTop: 1,
  },
  miniCounterWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  miniCounterText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#4b5563',
  },
  miniPlusBtn: {
    width: 24,
    height: 24,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniPlusText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '900',
  },
  habitsFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
  },
  habitStreakHint: {
    fontSize: 11.5,
    color: '#6b7280',
    fontWeight: '600',
  },
  addHabitCircleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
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

  // Tasbeeh Widget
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
  eventsHubCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 16,
    borderWidth: 2,
    borderColor: '#2d6a4f',
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  eventsHubTag: {
    fontSize: 10,
    fontWeight: '900',
    color: '#2d6a4f',
    letterSpacing: 0.5,
  },
  eventsHubTitle: {
    fontSize: 16.5,
    fontWeight: '900',
    color: '#111827',
    marginTop: 3,
  },
  eventsHubSub: {
    fontSize: 12,
    color: '#4b5563',
    marginTop: 4,
    fontWeight: '600',
  },
  eventsHubPill: {
    backgroundColor: '#1b4d3e',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 999,
  },
  eventsHubPillText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '900',
  },
});
