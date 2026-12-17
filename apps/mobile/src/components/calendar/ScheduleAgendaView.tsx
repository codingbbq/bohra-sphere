import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Calendar as CalendarIcon, ChevronRight, Plus } from 'lucide-react-native';
import {
  CalendarEventItem,
  GREGORIAN_MONTHS,
  gregorianToJdn,
  MISRI_MONTHS,
  parseIsoDate,
  WEEKDAY_NAMES_SHORT,
} from '@bohra-sphere/shared-types';
import { AppText } from '../ui/AppText';
import { cn } from '../ui/cn';
import { ICON_SIZE, TOKENS } from '../../theme/tokens';

interface Props {
  events: CalendarEventItem[];
  calendarMode: 'MISRI' | 'GREGORIAN';
  onAddEvent: () => void;
  onSelectDateFromSchedule: (isoDate: string) => void;
}

type FilterMode = 'ALL' | 'MIQAAT' | 'PERSONAL';

export const ScheduleAgendaView: React.FC<Props> = ({
  events,
  calendarMode,
  onAddEvent,
  onSelectDateFromSchedule,
}) => {
  const [filter, setFilter] = useState<FilterMode>('ALL');

  const groupedSections = useMemo(() => {
    const filtered = events.filter((e) => {
      if (filter === 'MIQAAT') return e.isSystemMiqaat;
      if (filter === 'PERSONAL') return !e.isSystemMiqaat;
      return true;
    });

    const sorted = [...filtered].sort((a, b) => a.isoDate.localeCompare(b.isoDate));

    const monthMap = new Map<
      string,
      {
        headerTitle: string;
        daysMap: Map<
          string,
          {
            isoDate: string;
            primaryDayNum: string;
            weekdayShort: string;
            secondarySub: string;
            items: CalendarEventItem[];
          }
        >;
      }
    >();

    for (const ev of sorted) {
      const gParts = parseIsoDate(ev.isoDate);
      const jdn = gregorianToJdn(gParts.year, gParts.month, gParts.day);
      const weekday = WEEKDAY_NAMES_SHORT[(jdn + 1) % 7].toUpperCase();
      const gMonth = GREGORIAN_MONTHS[gParts.month - 1];
      const mMonth = MISRI_MONTHS[ev.hijriMonth - 1];

      const monthKey =
        calendarMode === 'MISRI'
          ? `${ev.hijriYear}-${ev.hijriMonth}`
          : `${gParts.year}-${gParts.month}`;

      const headerTitle =
        calendarMode === 'MISRI'
          ? `${mMonth?.name ?? ''} ${ev.hijriYear}H`
          : `${gMonth?.name ?? ''} ${gParts.year}`;

      if (!monthMap.has(monthKey)) {
        monthMap.set(monthKey, { headerTitle, daysMap: new Map() });
      }
      const section = monthMap.get(monthKey)!;

      if (!section.daysMap.has(ev.isoDate)) {
        const primaryDayNum =
          calendarMode === 'MISRI'
            ? String(ev.hijriDay).padStart(2, '0')
            : String(gParts.day).padStart(2, '0');
        const secondarySub =
          calendarMode === 'MISRI'
            ? `${gParts.day} ${gMonth?.shortName ?? ''}`
            : `${ev.hijriDay} ${mMonth?.shortName ?? ''}`;

        section.daysMap.set(ev.isoDate, {
          isoDate: ev.isoDate,
          primaryDayNum,
          weekdayShort: weekday,
          secondarySub,
          items: [],
        });
      }

      section.daysMap.get(ev.isoDate)!.items.push(ev);
    }

    return Array.from(monthMap.values()).map((sec) => ({
      headerTitle: sec.headerTitle,
      days: Array.from(sec.daysMap.values()),
    }));
  }, [events, filter, calendarMode]);

  return (
    <View className="flex-1 px-5">
      {/* Compact Single-Row Filter Chips */}
      <View className="flex-row gap-2 mb-3">
        {(
          [
            { key: 'ALL', label: 'All' },
            { key: 'MIQAAT', label: 'Miqaats' },
            { key: 'PERSONAL', label: 'Personal' },
          ] as const
        ).map((f) => {
          const active = filter === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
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

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="gap-4 pb-8"
      >
        {groupedSections.length === 0 ? (
          <View className="rounded-xl bg-surface border border-hairline p-5 items-center gap-2">
            <CalendarIcon size={ICON_SIZE} color={TOKENS.muted} />
            <AppText className="text-base font-inter-medium text-ink">
              No upcoming events in this filter
            </AppText>
            <AppText className="text-sm text-muted text-center">
              Tap "Add Event" to add a family Waras, Birthday, Anniversary, or Darees.
            </AppText>
          </View>
        ) : (
          groupedSections.map((section) => (
            <View key={section.headerTitle} className="gap-3">
              <AppText className="text-xs font-inter-medium uppercase tracking-wider text-muted">
                {section.headerTitle}
              </AppText>

              {section.days.map((dayGroup) => (
                <Pressable
                  key={dayGroup.isoDate}
                  onPress={() => onSelectDateFromSchedule(dayGroup.isoDate)}
                  className="flex-row gap-3 active:opacity-85"
                >
                  {/* Typographic Date Column */}
                  <View className="w-14 items-center pt-1">
                    <AppText className="text-2xl font-inter-semibold text-ink tabular-nums">
                      {dayGroup.primaryDayNum}
                    </AppText>
                    <AppText className="text-xs font-inter-medium text-muted uppercase">
                      {dayGroup.weekdayShort}
                    </AppText>
                    <AppText className="text-xs text-muted tabular-nums">
                      {dayGroup.secondarySub}
                    </AppText>
                  </View>

                  {/* Right Events Stack */}
                  <View className="flex-1 gap-2">
                    {dayGroup.items.map((item) => (
                      <View
                        key={item.id}
                        className="rounded-xl bg-surface border border-hairline p-3.5 gap-1.5"
                      >
                        <View className="flex-row items-center gap-1.5">
                          <View
                            className={cn(
                              'w-2 h-2 rounded-full',
                              item.isSystemMiqaat ? 'bg-emerald-700' : 'bg-cobalt',
                            )}
                          />
                          <AppText className="text-xs font-inter-medium uppercase tracking-wider text-muted">
                            {item.isSystemMiqaat ? 'Dawat Miqaat' : item.tag}
                          </AppText>
                        </View>

                        <View className="flex-row items-center justify-between gap-2">
                          <View className="flex-1">
                            <AppText
                              className="text-base font-inter-medium text-ink"
                              numberOfLines={2}
                            >
                              {item.title}
                            </AppText>
                            <AppText className="text-sm text-muted mt-0.5" numberOfLines={1}>
                              {item.isAllDay
                                ? item.subtitle || item.hijriFormatted
                                : `${item.startTime || ''}${item.endTime ? ` – ${item.endTime}` : ''}${
                                    item.location ? ` · ${item.location}` : ''
                                  }`}
                            </AppText>
                          </View>
                          <ChevronRight size={18} color={TOKENS.muted} />
                        </View>
                      </View>
                    ))}
                  </View>
                </Pressable>
              ))}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
};
