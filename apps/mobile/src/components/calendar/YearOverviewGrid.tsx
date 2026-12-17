import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import {
  buildGregorianMonthGrid,
  buildMisriMonthGrid,
  GREGORIAN_MONTHS,
  MISRI_MONTHS,
  SYSTEM_MIQAATS,
  toArabicIndic,
} from '@bohra-sphere/shared-types';
import { AppText } from '../ui/AppText';
import { cn } from '../ui/cn';
import { TOKENS } from '../../theme/tokens';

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
    <View className="flex-1 px-5">
      {/* Year Stepper */}
      <View className="flex-row items-center justify-between rounded-xl bg-surface border border-hairline px-3 py-2.5 mb-4">
        <Pressable
          onPress={() => onChangeYear(-1)}
          hitSlop={8}
          className="min-h-touch min-w-touch rounded-lg bg-canvas border border-hairline items-center justify-center active:opacity-75"
        >
          <ChevronLeft size={18} color={TOKENS.ink} />
        </Pressable>

        <View className="items-center">
          <AppText className="text-lg font-inter-semibold text-ink tabular-nums">
            {calendarMode === 'MISRI'
              ? `${displayYear}H  ·  ${toArabicIndic(displayYear)}هـ`
              : `${displayYear}`}
          </AppText>
          <AppText className="text-xs text-muted">
            {calendarMode === 'MISRI'
              ? 'Fatemi / Misri Annual Overview'
              : 'Gregorian Annual Overview'}
          </AppText>
        </View>

        <Pressable
          onPress={() => onChangeYear(1)}
          hitSlop={8}
          className="min-h-touch min-w-touch rounded-lg bg-canvas border border-hairline items-center justify-center active:opacity-75"
        >
          <ChevronRight size={18} color={TOKENS.ink} />
        </Pressable>
      </View>

      {/* 2-Column 12-Month Grid */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="flex-row flex-wrap justify-between gap-y-3 pb-8"
      >
        {months.map((m) => {
          const cells =
            calendarMode === 'MISRI'
              ? buildMisriMonthGrid(displayYear, m.number, todayIso)
              : buildGregorianMonthGrid(displayYear, m.number, todayIso);

          return (
            <Pressable
              key={m.number}
              onPress={() => onSelectMonth(m.number)}
              style={{ width: '48.5%' }}
              className="rounded-xl bg-surface border border-hairline p-3 gap-2 active:opacity-85"
            >
              <View className="flex-row items-center justify-between gap-1">
                <AppText
                  className="text-sm font-inter-semibold text-ink flex-1"
                  numberOfLines={1}
                >
                  {m.title}
                </AppText>
                {m.subtitle ? (
                  <AppText
                    className="font-kanz text-sm text-muted"
                    numberOfLines={1}
                  >
                    {m.subtitle}
                  </AppText>
                ) : null}
              </View>

              <View className="flex-row">
                {MINI_WEEKDAYS.map((w, idx) => (
                  <AppText
                    key={idx}
                    className="flex-1 text-center text-xs font-inter-medium text-muted"
                  >
                    {w}
                  </AppText>
                ))}
              </View>

              <View className="flex-row flex-wrap">
                {cells.map((cell, idx) => {
                  const dayLabel =
                    calendarMode === 'MISRI'
                      ? cell.misri.arabicDay
                      : String(cell.gregorian.day);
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
                      style={{ width: '14.285%' }}
                      className={cn(
                        'py-0.5 items-center justify-center rounded',
                        cell.isToday && cell.isCurrentMonth && 'bg-brand',
                        !cell.isToday && hasMajorMiqaat && 'bg-emerald-50',
                      )}
                    >
                      {cell.isCurrentMonth ? (
                        <AppText
                          className={cn(
                            'text-xs tabular-nums',
                            calendarMode === 'MISRI' && 'font-kanz',
                            cell.isToday
                              ? 'text-white font-inter-semibold'
                              : hasMajorMiqaat
                                ? 'text-emerald-800 font-inter-semibold'
                                : 'text-ink',
                          )}
                        >
                          {dayLabel}
                        </AppText>
                      ) : (
                        <AppText className="text-xs"> </AppText>
                      )}
                    </View>
                  );
                })}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
};
