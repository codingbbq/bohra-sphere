import React, { memo, useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, View } from 'react-native';
import { CalendarPlus, ChevronRight, Plus } from 'lucide-react-native';
import {
  CommunityEventItem,
  EVENT_OCCASION_META,
  EventOccasionType,
} from '@bohra-sphere/shared-types';
import { AppText } from '../components/ui/AppText';
import { Button } from '../components/ui/Button';
import { Chip, StatusPill } from '../components/ui/Primitives';
import { hapticSelection } from '../services/haptics';
import { ICON_SIZE, TOKENS } from '../theme/tokens';

interface Props {
  events: CommunityEventItem[];
  isSyncedWithApi: boolean;
  onRefreshEvents: () => Promise<void>;
  onOpenCreateEvent: () => void;
  onOpenEventDetail: (event: CommunityEventItem) => void;
}

const OCCASION_FILTERS: ReadonlyArray<{
  key: 'ALL' | EventOccasionType;
  label: string;
}> = [
  { key: 'ALL', label: 'All Events' },
  { key: EventOccasionType.DAREES, label: 'Darees' },
  { key: EventOccasionType.MAJLIS, label: 'Majlis' },
  { key: EventOccasionType.WEDDING, label: 'Wedding' },
  { key: EventOccasionType.MILAD, label: 'Milad' },
  { key: EventOccasionType.URUS, label: 'Urus' },
  { key: EventOccasionType.GATHERING, label: 'Gathering' },
];

interface EventRowCardProps {
  item: CommunityEventItem;
  onSelect: (event: CommunityEventItem) => void;
}

/**
 * 3-Data-Point Card Rule (GEMINI.md):
 * 1. Primary Title (Event title)
 * 2. Secondary Subtitle (Gregorian date & start time)
 * 3. Right-Aligned Status Pill (Confirmed Yes count or Invited count)
 */
const EventRowCard = memo<EventRowCardProps>(function EventRowCard({
  item,
  onSelect,
}) {
  const occasionLabel =
    EVENT_OCCASION_META[item.occasionType]?.shortLabel ?? 'Event';
  const hasConfirmed = item.stats.yesCount > 0;
  const pillLabel = hasConfirmed
    ? `${item.stats.yesCount} Yes`
    : `${item.stats.totalInvited} Invited`;

  return (
    <Pressable
      onPress={() => onSelect(item)}
      accessibilityRole="button"
      accessibilityLabel={`Open ${item.title}`}
      className="flex-row items-center gap-3 rounded-xl border border-hairline bg-surface p-4 active:bg-canvas"
    >
      <View className="flex-1 flex-col gap-1">
        <AppText weight="medium" className="text-base text-ink" numberOfLines={1}>
          {item.title}
        </AppText>
        <AppText numeric className="text-sm text-muted" numberOfLines={1}>
          {occasionLabel} · {item.gregorianFormatted} · {item.startTime}
        </AppText>
      </View>
      <StatusPill label={pillLabel} tone={hasConfirmed ? 'active' : 'neutral'} />
      <ChevronRight size={ICON_SIZE} color={TOKENS.muted} />
    </Pressable>
  );
});

export const EventsListScreen: React.FC<Props> = ({
  events,
  isSyncedWithApi,
  onRefreshEvents,
  onOpenCreateEvent,
  onOpenEventDetail,
}) => {
  const [selectedFilter, setSelectedFilter] = useState<'ALL' | EventOccasionType>(
    'ALL',
  );
  const [refreshing, setRefreshing] = useState(false);

  const filteredEvents = useMemo(() => {
    if (selectedFilter === 'ALL') return events;
    return events.filter((ev) => ev.occasionType === selectedFilter);
  }, [events, selectedFilter]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefreshEvents();
    } finally {
      setRefreshing(false);
    }
  };

  const handleSelectEvent = useCallback(
    (event: CommunityEventItem) => {
      hapticSelection();
      onOpenEventDetail(event);
    },
    [onOpenEventDetail],
  );

  return (
    <View className="flex-1 flex-col bg-canvas">
      {/* Header & Filter Bar */}
      <View className="flex-col gap-3 border-b border-hairline bg-surface px-5 pt-4 pb-3">
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1 flex-row items-center gap-2.5">
            <AppText weight="semibold" className="text-2xl tracking-tight text-ink">
              Events
            </AppText>
            <StatusPill
              label={isSyncedWithApi ? 'Live' : 'Offline'}
              tone={isSyncedWithApi ? 'active' : 'neutral'}
            />
          </View>
          <Button
            label="New Event"
            variant="primary"
            icon={Plus}
            onPress={() => {
              hapticSelection();
              onOpenCreateEvent();
            }}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="flex-row items-center gap-2"
        >
          {OCCASION_FILTERS.map((opt) => (
            <Chip
              key={opt.key}
              label={opt.label}
              active={selectedFilter === opt.key}
              onPress={() => {
                hapticSelection();
                setSelectedFilter(opt.key);
              }}
            />
          ))}
        </ScrollView>
      </View>

      <FlatList<CommunityEventItem>
        data={filteredEvents}
        keyExtractor={(item: CommunityEventItem) => item.id}
        onRefresh={handleRefresh}
        refreshing={refreshing}
        contentContainerClassName="px-5 pt-4 pb-10 gap-4"
        ListEmptyComponent={
          <View className="flex-col items-center gap-3 rounded-xl border border-hairline bg-surface p-6">
            <CalendarPlus size={ICON_SIZE} color={TOKENS.muted} />
            <View className="flex-col items-center gap-1">
              <AppText weight="medium" className="text-base text-ink">
                No events found
              </AppText>
              <AppText className="text-center text-sm text-muted">
                Create an event for Darees, Majlis, a wedding, or a family gathering to
                send invitations and track RSVPs.
              </AppText>
            </View>
            <Button
              label="Create Event"
              variant="primary"
              icon={Plus}
              onPress={onOpenCreateEvent}
            />
          </View>
        }
        renderItem={({ item }: { item: CommunityEventItem }) => (
          <EventRowCard item={item} onSelect={handleSelectEvent} />
        )}
      />
    </View>
  );
};
