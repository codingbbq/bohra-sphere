import React, { useMemo, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  buildGregorianMonthGrid,
  buildHabitHeatmapColumns,
  computeHabitInsights,
  getTodayIsoDate,
  GREGORIAN_MONTHS,
  HabitItem,
  parseIsoDate,
} from '@bohra-sphere/shared-types';

interface Props {
  visible: boolean;
  habit: HabitItem | null;
  onClose: () => void;
  onUpdateDateCount: (habitId: string, isoDate: string, nextCount: number) => void;
  onDeleteHabit: (habitId: string) => void;
}

const MONTH_MONDAY_HEADERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function hexWithOpacity(hex: string, alphaHex: string): string {
  if (hex.startsWith('#') && hex.length === 7) {
    return `${hex}${alphaHex}`;
  }
  return hex;
}

export const HabitDetailModal: React.FC<Props> = ({
  visible,
  habit,
  onClose,
  onUpdateDateCount,
  onDeleteHabit,
}) => {
  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const initialParts = useMemo(() => parseIsoDate(todayIso), [todayIso]);
  const [calYear, setCalYear] = useState(initialParts.year);
  const [calMonth, setCalMonth] = useState(initialParts.month);

  if (!habit) return null;

  const stats = computeHabitInsights(habit, todayIso);
  const heatmapCols = buildHabitHeatmapColumns(habit, 20, todayIso);
  const target = Math.max(1, habit.targetCount || 1);

  // Build Monday-first monthly calendar grid matching Wireframe 9b919a9c.png
  const rawSunGrid = buildGregorianMonthGrid(calYear, calMonth, todayIso);
  // Shift Sunday-first grid into Monday-first cells
  const currentMonthOnly = rawSunGrid.filter((c) => c.isCurrentMonth);
  const firstDayWeekdaySun0 = currentMonthOnly[0]?.weekday ?? 0;
  const leadingEmptyCount = (firstDayWeekdaySun0 + 6) % 7;

  const last6MonthLabels: string[] = [];
  for (let i = 5; i >= 0; i--) {
    const mIdx = (((initialParts.month - 1 - i) % 12) + 12) % 12;
    last6MonthLabels.push(GREGORIAN_MONTHS[mIdx].shortName);
  }

  const handleStepMonth = (delta: number) => {
    let m = calMonth + delta;
    let y = calYear;
    if (m > 12) {
      m = 1;
      y += 1;
    } else if (m < 1) {
      m = 12;
      y -= 1;
    }
    setCalYear(y);
    setCalMonth(m);
  };

  const handleToggleDayTile = (isoDate: string) => {
    try {
      Haptics.selectionAsync();
    } catch {}
    const existing = habit.logsByDate[isoDate] || 0;
    const nextVal = existing >= target ? 0 : target;
    onUpdateDateCount(habit.id, isoDate, nextVal);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.screen}>
        {/* Top Header matching 9b919a9c.png */}
        <View style={styles.topHeader}>
          <TouchableOpacity onPress={onClose} style={styles.circleBtn}>
            <Text style={styles.backChevron}>‹</Text>
          </TouchableOpacity>

          <View style={styles.titleCenter}>
            <Text style={styles.habitEmoji}>{habit.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.habitTitle} numberOfLines={1}>
                {habit.title}
              </Text>
              {habit.subtitle ? (
                <Text style={styles.habitSub} numberOfLines={1}>
                  {habit.subtitle}
                </Text>
              ) : null}
            </View>
          </View>

          <TouchableOpacity
            onPress={() => {
              onDeleteHabit(habit.id);
              onClose();
            }}
            style={styles.circleBtn}
          >
            <Text style={styles.trashText}>🗑️</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Today Progress Card */}
          <View style={styles.todayCard}>
            <View>
              <Text style={styles.todayTitle}>Today</Text>
              <Text style={styles.todaySub}>
                {target > 1
                  ? `${stats.todayCount}/${target} ${habit.unitLabel || ''}`
                  : stats.isCompletedToday
                    ? 'Completed today ✓'
                    : 'Not completed yet'}
              </Text>
            </View>

            {target > 1 ? (
              <View style={styles.stepperRow}>
                <TouchableOpacity
                  onPress={() => {
                    try {
                      Haptics.selectionAsync();
                    } catch {}
                    onUpdateDateCount(
                      habit.id,
                      todayIso,
                      Math.max(0, stats.todayCount - 1),
                    );
                  }}
                  style={styles.minusBtn}
                >
                  <Text style={styles.minusBtnText}>−</Text>
                </TouchableOpacity>

                <Text style={styles.stepperCount}>
                  {stats.todayCount}
                  <Text style={styles.stepperTarget}>/{target}</Text>
                </Text>

                <TouchableOpacity
                  onPress={() => {
                    try {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    } catch {}
                    onUpdateDateCount(habit.id, todayIso, stats.todayCount + 1);
                  }}
                  style={[styles.plusBtn, { backgroundColor: habit.colorHex }]}
                >
                  <Text style={styles.plusBtnText}>＋</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => {
                  try {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  } catch {}
                  onUpdateDateCount(
                    habit.id,
                    todayIso,
                    stats.isCompletedToday ? 0 : 1,
                  );
                }}
                style={[
                  styles.checkBigBtn,
                  stats.isCompletedToday && {
                    backgroundColor: habit.colorHex,
                    borderColor: habit.colorHex,
                  },
                ]}
              >
                <Text style={styles.checkBigText}>✓</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* 4 Insight Stat Tiles Row (Current Streak, Best Streak, 30-Day Rate, Daily Avg) */}
          <View style={styles.statsGrid}>
            <View style={styles.statTile}>
              <Text style={[styles.statValue, { color: '#fbbf24' }]}>
                {stats.currentStreak}
              </Text>
              <Text style={styles.statLabel}>CURRENT{'\n'}STREAK</Text>
            </View>

            <View style={styles.statTile}>
              <Text style={[styles.statValue, { color: '#93c5fd' }]}>
                {stats.bestStreak}
              </Text>
              <Text style={styles.statLabel}>BEST{'\n'}STREAK</Text>
            </View>

            <View style={styles.statTile}>
              <Text style={[styles.statValue, { color: '#34d399' }]}>
                {stats.thirtyDayRatePercent}%
              </Text>
              <Text style={styles.statLabel}>30-DAY{'\n'}RATE</Text>
            </View>

            <View style={styles.statTile}>
              <Text
                numberOfLines={1}
                style={[styles.statValue, { color: '#fb7185', fontSize: 17 }]}
              >
                {stats.dailyAverage}
              </Text>
              <Text style={styles.statLabel}>DAILY{'\n'}AVERAGE</Text>
            </View>
          </View>

          {/* Activity 6-Month Intensity Grid */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Activity</Text>
            <Text style={styles.sectionSubtitle}>
              Last 20 weeks · intensity = % of daily goal
            </Text>

            <View style={styles.monthsLabelsRow}>
              {last6MonthLabels.map((m, idx) => (
                <Text key={idx} style={styles.monthSmallLabel}>
                  {m}
                </Text>
              ))}
            </View>

            <View style={styles.heatmapColumnsWrap}>
              {heatmapCols.map((col, wIdx) => (
                <View key={wIdx} style={styles.heatmapCol}>
                  {col.map((cell) => {
                    let cellBg = '#1e293b';
                    if (cell.intensity === 1)
                      cellBg = hexWithOpacity(habit.colorHex, '44');
                    else if (cell.intensity === 2)
                      cellBg = hexWithOpacity(habit.colorHex, '77');
                    else if (cell.intensity === 3)
                      cellBg = hexWithOpacity(habit.colorHex, 'bb');
                    else if (cell.intensity === 4) cellBg = habit.colorHex;

                    return (
                      <View
                        key={cell.isoDate}
                        style={[
                          styles.heatDot,
                          { backgroundColor: cellBg },
                          cell.isFuture && { opacity: 0.25 },
                        ]}
                      />
                    );
                  })}
                </View>
              ))}
            </View>

            <View style={styles.legendRow}>
              <Text style={styles.legendText}>Less</Text>
              <View style={[styles.legendSquare, { backgroundColor: '#1e293b' }]} />
              <View
                style={[
                  styles.legendSquare,
                  { backgroundColor: hexWithOpacity(habit.colorHex, '66') },
                ]}
              />
              <View
                style={[styles.legendSquare, { backgroundColor: habit.colorHex }]}
              />
              <Text style={styles.legendText}>More</Text>
            </View>
          </View>

          {/* Monthly Completion Calendar (Tap any day to toggle/backfill!) */}
          <View style={styles.sectionCard}>
            <View style={styles.calHeaderRow}>
              <Text style={styles.calMonthTitle}>
                {GREGORIAN_MONTHS[calMonth - 1]?.name} {calYear}
              </Text>
              <View style={styles.calArrows}>
                <TouchableOpacity
                  onPress={() => handleStepMonth(-1)}
                  style={styles.calArrowBtn}
                >
                  <Text style={styles.calArrowText}>‹</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleStepMonth(1)}
                  style={styles.calArrowBtn}
                >
                  <Text style={styles.calArrowText}>›</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.calWeekRow}>
              {MONTH_MONDAY_HEADERS.map((d, idx) => (
                <Text key={idx} style={styles.calWeekLabel}>
                  {d}
                </Text>
              ))}
            </View>

            <View style={styles.calTilesWrap}>
              {Array.from({ length: leadingEmptyCount }).map((_, idx) => (
                <View key={`empty-${idx}`} style={styles.calTileEmpty} />
              ))}

              {currentMonthOnly.map((cell) => {
                const count = habit.logsByDate[cell.isoDate] || 0;
                const ratio = Math.min(1, count / target);
                let tileBg = '#1e293b';
                if (ratio >= 1) tileBg = habit.colorHex;
                else if (ratio >= 0.5)
                  tileBg = hexWithOpacity(habit.colorHex, '99');
                else if (ratio > 0)
                  tileBg = hexWithOpacity(habit.colorHex, '55');

                return (
                  <TouchableOpacity
                    key={cell.isoDate}
                    activeOpacity={0.75}
                    onPress={() => handleToggleDayTile(cell.isoDate)}
                    style={styles.calTileOuter}
                  >
                    <View
                      style={[
                        styles.calTileInner,
                        { backgroundColor: tileBg },
                        cell.isToday && styles.calTileTodayBorder,
                      ]}
                    >
                      <Text
                        style={[
                          styles.calTileNumber,
                          ratio > 0 && styles.calTileNumberCompleted,
                        ]}
                      >
                        {cell.gregorian.day}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={styles.tapBackfillHint}>
              Tip: Tap any date above to log or backfill past completions
            </Text>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0b1120',
    paddingTop: 48,
    paddingHorizontal: 16,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  circleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#172036',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backChevron: {
    color: '#f8fafc',
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 26,
  },
  trashText: {
    fontSize: 15,
  },
  titleCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
  },
  habitEmoji: {
    fontSize: 24,
  },
  habitTitle: {
    color: '#f8fafc',
    fontSize: 18,
    fontWeight: '800',
  },
  habitSub: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  todayCard: {
    backgroundColor: '#131d33',
    borderRadius: 20,
    padding: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  todayTitle: {
    color: '#f8fafc',
    fontSize: 18,
    fontWeight: '800',
  },
  todaySub: {
    color: '#94a3b8',
    fontSize: 13,
    marginTop: 3,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  minusBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  minusBtnText: {
    color: '#cbd5e1',
    fontSize: 16,
    fontWeight: '800',
  },
  stepperCount: {
    color: '#f8fafc',
    fontSize: 22,
    fontWeight: '900',
  },
  stepperTarget: {
    color: '#64748b',
    fontSize: 14,
    fontWeight: '700',
  },
  plusBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusBtnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '900',
  },
  checkBigBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#475569',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBigText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '900',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  statTile: {
    flex: 1,
    backgroundColor: '#131d33',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '900',
    marginBottom: 5,
  },
  statLabel: {
    color: '#94a3b8',
    fontSize: 9.5,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 13,
  },
  sectionCard: {
    backgroundColor: '#131d33',
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
  },
  sectionTitle: {
    color: '#f8fafc',
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  sectionSubtitle: {
    color: '#94a3b8',
    fontSize: 11.5,
    textAlign: 'center',
    marginTop: 2,
    marginBottom: 12,
  },
  monthsLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    marginBottom: 6,
  },
  monthSmallLabel: {
    color: '#64748b',
    fontSize: 10.5,
    fontWeight: '700',
  },
  heatmapColumnsWrap: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  heatmapCol: {
    gap: 3.5,
  },
  heatDot: {
    width: 11.5,
    height: 11.5,
    borderRadius: 3,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 5,
    marginTop: 10,
  },
  legendText: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '600',
  },
  legendSquare: {
    width: 10,
    height: 10,
    borderRadius: 2.5,
  },
  calHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  calMonthTitle: {
    color: '#f8fafc',
    fontSize: 17,
    fontWeight: '800',
  },
  calArrows: {
    flexDirection: 'row',
    gap: 8,
  },
  calArrowBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  calArrowText: {
    color: '#e2e8f0',
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 22,
  },
  calWeekRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  calWeekLabel: {
    width: '14.285%',
    textAlign: 'center',
    color: '#64748b',
    fontSize: 11,
    fontWeight: '700',
  },
  calTilesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calTileEmpty: {
    width: '14.285%',
    aspectRatio: 1,
  },
  calTileOuter: {
    width: '14.285%',
    aspectRatio: 1,
    padding: 3,
  },
  calTileInner: {
    flex: 1,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calTileTodayBorder: {
    borderWidth: 2,
    borderColor: '#f8fafc',
  },
  calTileNumber: {
    color: '#64748b',
    fontSize: 12.5,
    fontWeight: '800',
  },
  calTileNumberCompleted: {
    color: '#ffffff',
  },
  tapBackfillHint: {
    color: '#64748b',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 10,
  },
});
