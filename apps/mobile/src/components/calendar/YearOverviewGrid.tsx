import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  buildGregorianMonthGrid,
  buildMisriMonthGrid,
  GREGORIAN_MONTHS,
  MISRI_MONTHS,
  SYSTEM_MIQAATS,
  toArabicIndic,
} from '@bohra-sphere/shared-types';

interface Props {
  calendarMode: 'MISRI' | 'GREGORIAN';
  displayYear: number;
  todayIso: string;
  onChangeYear: (delta: number) => void;
  onSelectMonth: (month: number) => void;
}

const MINI_WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export const YearOverviewGrid: React.FC<Props> = ({
  calendarMode,
  displayYear,
  todayIso,
  onChangeYear,
  onSelectMonth,
}) => {
  const months =
    calendarMode === 'MISRI'
      ? MISRI_MONTHS.map((m) => ({
          number: m.number,
          title: m.shortName,
          subtitle: m.arabicName,
        }))
      : GREGORIAN_MONTHS.map((m) => ({
          number: m.number,
          title: m.name,
          subtitle: '',
        }));

  return (
    <View style={styles.container}>
      {/* Year Stepper */}
      <View style={styles.yearBar}>
        <TouchableOpacity style={styles.stepBtn} onPress={() => onChangeYear(-1)}>
          <Text style={styles.stepBtnText}>‹</Text>
        </TouchableOpacity>

        <View style={styles.yearTitleWrap}>
          <Text style={styles.yearTitle}>
            {calendarMode === 'MISRI'
              ? `${displayYear}H  ·  ${toArabicIndic(displayYear)}هـ`
              : `${displayYear}`}
          </Text>
          <Text style={styles.yearSubtitle}>
            {calendarMode === 'MISRI' ? 'Fatemi / Misri Annual Overview' : 'Gregorian Annual Overview'}
          </Text>
        </View>

        <TouchableOpacity style={styles.stepBtn} onPress={() => onChangeYear(1)}>
          <Text style={styles.stepBtnText}>›</Text>
        </TouchableOpacity>
      </View>

      {/* 2-Column 12-Month Grid (Reference #4) */}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.grid}>
        {months.map((m) => {
          const cells =
            calendarMode === 'MISRI'
              ? buildMisriMonthGrid(displayYear, m.number, todayIso)
              : buildGregorianMonthGrid(displayYear, m.number, todayIso);

          return (
            <TouchableOpacity
              key={m.number}
              activeOpacity={0.8}
              style={styles.monthCard}
              onPress={() => onSelectMonth(m.number)}
            >
              <View style={styles.monthHeaderRow}>
                <Text style={styles.monthName} numberOfLines={1}>
                  {m.title}
                </Text>
                {m.subtitle ? (
                  <Text style={styles.monthArabic} numberOfLines={1}>
                    {m.subtitle}
                  </Text>
                ) : null}
              </View>

              <View style={styles.weekdayRow}>
                {MINI_WEEKDAYS.map((w, idx) => (
                  <Text key={idx} style={styles.weekdayLetter}>
                    {w}
                  </Text>
                ))}
              </View>

              <View style={styles.daysWrap}>
                {cells.map((cell, idx) => {
                  const dayNum =
                    calendarMode === 'MISRI' ? cell.misri.day : cell.gregorian.day;
                  const hasMajorMiqaat =
                    cell.isCurrentMonth &&
                    SYSTEM_MIQAATS.some(
                      (mq) =>
                        mq.hijriMonth === cell.misri.month &&
                        mq.hijriDay === cell.misri.day &&
                        mq.importance === 'MAJOR',
                    );

                  return (
                    <View
                      key={`${cell.isoDate}-${idx}`}
                      style={[
                        styles.miniDayCell,
                        cell.isToday && cell.isCurrentMonth && styles.miniDayToday,
                        !cell.isToday && hasMajorMiqaat && styles.miniDayMiqaat,
                      ]}
                    >
                      {cell.isCurrentMonth ? (
                        <Text
                          style={[
                            styles.miniDayText,
                            cell.isToday && styles.miniDayTextToday,
                            !cell.isToday && hasMajorMiqaat && styles.miniDayTextMiqaat,
                          ]}
                        >
                          {dayNum}
                        </Text>
                      ) : (
                        <Text style={styles.miniDayEmpty}> </Text>
                      )}
                    </View>
                  );
                })}
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  yearBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    marginBottom: 12,
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#f0faf4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1b4d3e',
    lineHeight: 24,
  },
  yearTitleWrap: {
    alignItems: 'center',
  },
  yearTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#1b4d3e',
  },
  yearSubtitle: {
    fontSize: 11,
    color: '#6b7280',
    fontWeight: '600',
    marginTop: 1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingBottom: 90,
  },
  monthCard: {
    width: '48.5%',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 10,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#e5e7eb',
  },
  monthHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  monthName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1b4d3e',
    flexShrink: 1,
  },
  monthArabic: {
    fontSize: 10,
    color: '#2d6a4f',
    fontWeight: '700',
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  weekdayLetter: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 8.5,
    fontWeight: '800',
    color: '#9ca3af',
  },
  daysWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  miniDayCell: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 99,
  },
  miniDayToday: {
    backgroundColor: '#2563eb',
  },
  miniDayMiqaat: {
    borderWidth: 1,
    borderColor: '#f4a261',
    backgroundColor: '#fffbeb',
  },
  miniDayText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#374151',
  },
  miniDayTextToday: {
    color: '#ffffff',
    fontWeight: '900',
  },
  miniDayTextMiqaat: {
    color: '#b45309',
    fontWeight: '800',
  },
  miniDayEmpty: {
    fontSize: 8,
  },
});
