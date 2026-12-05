import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  CalendarEventItem,
  GREGORIAN_MONTHS,
  gregorianToJdn,
  MISRI_MONTHS,
  parseIsoDate,
  WEEKDAY_NAMES_SHORT,
} from '@bohra-sphere/shared-types';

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
    <View style={styles.container}>
      {/* Top Bar matching Reference #5 ("Schedule" + "Add Event") */}
      <View style={styles.topHeader}>
        <Text style={styles.scheduleLabel}>Upcoming Schedule</Text>
        <TouchableOpacity onPress={onAddEvent}>
          <Text style={styles.addEventLink}>+ Add Event</Text>
        </TouchableOpacity>
      </View>

      {/* Filter Chips */}
      <View style={styles.filterRow}>
        {(
          [
            { key: 'ALL', label: 'All Events' },
            { key: 'MIQAAT', label: 'Miqaats & Urus' },
            { key: 'PERSONAL', label: 'Waras & Personal' },
          ] as const
        ).map((f) => (
          <TouchableOpacity
            key={f.key}
            onPress={() => setFilter(f.key)}
            style={[styles.filterChip, filter === f.key && styles.filterChipActive]}
          >
            <Text
              style={[styles.filterChipText, filter === f.key && styles.filterChipTextActive]}
            >
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {groupedSections.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No upcoming events in this filter</Text>
            <Text style={styles.emptySubtitle}>
              Tap "+ Add Event" to add a family Waras, Birthday, Anniversary, or Darees.
            </Text>
          </View>
        ) : (
          groupedSections.map((section) => (
            <View key={section.headerTitle} style={styles.monthSection}>
              <Text style={styles.monthHeading}>{section.headerTitle}</Text>

              {section.days.map((dayGroup) => (
                <TouchableOpacity
                  key={dayGroup.isoDate}
                  activeOpacity={0.75}
                  onPress={() => onSelectDateFromSchedule(dayGroup.isoDate)}
                  style={styles.dayRow}
                >
                  {/* Bold Typographic Date Column (Reference #5) */}
                  <View style={styles.dateColumn}>
                    <Text style={styles.bigDateNumber}>{dayGroup.primaryDayNum}</Text>
                    <Text style={styles.weekdayBadge}>{dayGroup.weekdayShort}</Text>
                    <Text style={styles.subDateLabel}>{dayGroup.secondarySub}</Text>
                  </View>

                  {/* Right Events Stack */}
                  <View style={styles.eventsColumn}>
                    {dayGroup.items.map((item) => (
                      <View key={item.id} style={styles.eventLineCard}>
                        <View style={styles.eventDotTitleRow}>
                          <View
                            style={[styles.dot, { backgroundColor: item.colorHex || '#2d6a4f' }]}
                          />
                          <Text style={styles.eventCategory}>
                            {item.isSystemMiqaat ? 'Dawat Miqaat' : item.tag}
                          </Text>
                        </View>

                        <View style={styles.eventMainRow}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.eventTimeOrTitle} numberOfLines={2}>
                              {item.title}
                            </Text>
                            <Text style={styles.eventSubText} numberOfLines={1}>
                              {item.isAllDay
                                ? item.subtitle || item.hijriFormatted
                                : `${item.startTime || ''}${item.endTime ? ` – ${item.endTime}` : ''}${
                                    item.location ? ` · ${item.location}` : ''
                                  }`}
                            </Text>
                          </View>
                          <Text style={styles.chevron}>›</Text>
                        </View>
                      </View>
                    ))}
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  scheduleLabel: {
    fontSize: 18,
    fontWeight: '900',
    color: '#111827',
  },
  addEventLink: {
    fontSize: 13,
    fontWeight: '800',
    color: '#dc2626',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
  },
  filterChipActive: {
    backgroundColor: '#1b4d3e',
    borderColor: '#1b4d3e',
  },
  filterChipText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#4b5563',
  },
  filterChipTextActive: {
    color: '#ffffff',
  },
  scroll: {
    paddingBottom: 95,
  },
  monthSection: {
    marginBottom: 18,
  },
  monthHeading: {
    fontSize: 22,
    fontWeight: '800',
    color: '#9ca3af',
    marginBottom: 10,
    letterSpacing: -0.3,
  },
  dayRow: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: '#e5e7eb',
  },
  dateColumn: {
    width: 66,
    borderRightWidth: 1.5,
    borderRightColor: '#f3f4f6',
    paddingRight: 10,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigDateNumber: {
    fontSize: 30,
    fontWeight: '900',
    color: '#111827',
    lineHeight: 34,
  },
  weekdayBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: '#1b4d3e',
    letterSpacing: 1,
    marginTop: 2,
  },
  subDateLabel: {
    fontSize: 10,
    color: '#9ca3af',
    fontWeight: '600',
    marginTop: 2,
  },
  eventsColumn: {
    flex: 1,
    gap: 10,
    justifyContent: 'center',
  },
  eventLineCard: {
    paddingVertical: 2,
  },
  eventDotTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  eventCategory: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  eventMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eventTimeOrTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#111827',
  },
  eventSubText: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  chevron: {
    fontSize: 20,
    color: '#9ca3af',
    fontWeight: '700',
    paddingLeft: 8,
  },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 24,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1b4d3e',
  },
  emptySubtitle: {
    fontSize: 12.5,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 6,
  },
});
