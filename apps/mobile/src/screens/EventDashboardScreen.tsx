import React, { memo, useMemo, useState } from 'react';
import { FlatList, Linking, ScrollView, Share, View } from 'react-native';
import {
  Bell,
  ExternalLink,
  MapPin,
  RefreshCw,
  Send,
  Share2,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react-native';
import {
  CommunityEventItem,
  EVENT_OCCASION_META,
  EventGuestItem,
  InviteChannel,
  RsvpStatus,
} from '@bohra-sphere/shared-types';
import { AppText } from '../components/ui/AppText';
import { Button } from '../components/ui/Button';
import { Chip, SectionLabel, StatusPill } from '../components/ui/Primitives';
import { IconButton, ScreenHeader } from '../components/ui/ScreenHeader';
import { hapticSelection } from '../services/haptics';
import { ICON_SIZE, TOKENS } from '../theme/tokens';

interface Props {
  event: CommunityEventItem;
  onBack: () => void;
  onRefreshEvents: () => Promise<void>;
  onOpenPickContacts: (options?: { onlyPending?: boolean }) => void;
  onOpenComposeMessage: (options?: { onlyPending?: boolean }) => void;
  onDeleteEvent: (eventId: string) => Promise<void>;
}

type RsvpFilterTab = 'ALL' | 'YES' | 'NO' | 'PENDING';

const CHANNEL_LABELS: Record<InviteChannel, string> = {
  [InviteChannel.CARRIER_SMS]: 'SIM SMS',
  [InviteChannel.PERSONAL_WHATSAPP]: 'WhatsApp',
  [InviteChannel.CLOUD_SMS]: 'Cloud SMS',
  [InviteChannel.CLOUD_WHATSAPP]: 'Cloud WhatsApp',
  [InviteChannel.SHARE_LINK]: 'Shared Link',
};

/**
 * 3-Data-Point Card Rule (GEMINI.md):
 * 1. Guest Name
 * 2. Phone & Delivery Channel
 * 3. Right-Aligned RSVP Status Pill
 */
const GuestRowCard = memo<{ guest: EventGuestItem }>(function GuestRowCard({
  guest,
}) {
  const pill =
    guest.rsvpStatus === RsvpStatus.YES
      ? { label: 'Yes', tone: 'active' as const }
      : guest.rsvpStatus === RsvpStatus.NO
        ? { label: 'No', tone: 'neutral' as const }
        : { label: 'Pending', tone: 'neutral' as const };

  return (
    <View className="flex-row items-center gap-3 rounded-xl border border-hairline bg-surface p-4">
      <View className="flex-1 flex-col gap-0.5">
        <AppText weight="medium" className="text-base text-ink" numberOfLines={1}>
          {guest.name}
        </AppText>
        <AppText numeric className="text-sm text-muted" numberOfLines={1}>
          {guest.phoneRaw || 'Web RSVP'} · {CHANNEL_LABELS[guest.channel]}
        </AppText>
      </View>
      <StatusPill label={pill.label} tone={pill.tone} />
    </View>
  );
});

export const EventDashboardScreen: React.FC<Props> = ({
  event,
  onBack,
  onRefreshEvents,
  onOpenPickContacts,
  onOpenComposeMessage,
  onDeleteEvent,
}) => {
  const [rsvpFilter, setRsvpFilter] = useState<RsvpFilterTab>('ALL');
  const [refreshing, setRefreshing] = useState(false);

  const occasionLabel =
    EVENT_OCCASION_META[event.occasionType]?.label ?? 'Gathering';

  const filteredGuests = useMemo(() => {
    if (rsvpFilter === 'ALL') return event.guests;
    return event.guests.filter((g) => g.rsvpStatus === rsvpFilter);
  }, [event.guests, rsvpFilter]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefreshEvents();
    } finally {
      setRefreshing(false);
    }
  };

  const handleShareLink = async () => {
    hapticSelection();
    try {
      await Share.share({
        title: event.title,
        message: `${event.title} (${event.gregorianFormatted} at ${event.startTime})\nMap: ${event.googleMapsUrl}\nRSVP (Yes / No): ${event.rsvpUrl}`,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  return (
    <View className="flex-1 flex-col bg-canvas">
      <ScreenHeader
        title={event.title}
        subtitle={`Hosted by ${event.hostName}`}
        onBack={onBack}
        right={
          <IconButton
            icon={RefreshCw}
            accessibilityLabel="Sync live RSVPs"
            onPress={() => {
              hapticSelection();
              void handleRefresh();
            }}
          />
        }
      />

      <FlatList<EventGuestItem>
        data={filteredGuests}
        keyExtractor={(item: EventGuestItem) => item.id}
        onRefresh={handleRefresh}
        refreshing={refreshing}
        contentContainerClassName="px-5 pt-4 pb-10 gap-4"
        ListHeaderComponent={
          <View className="flex-col gap-4">
            {/* Event Overview Card */}
            <View className="flex-col gap-3 rounded-xl border border-hairline bg-surface p-5">
              <View className="flex-row items-center justify-between gap-2">
                <SectionLabel>{occasionLabel}</SectionLabel>
                <StatusPill
                  label={`${event.stats.yesCount} Confirmed`}
                  tone={event.stats.yesCount > 0 ? 'active' : 'neutral'}
                />
              </View>

              <AppText weight="semibold" className="text-xl tracking-tight text-ink">
                {event.title}
              </AppText>

              <View className="flex-col gap-1">
                <AppText weight="medium" numeric className="text-sm text-ink">
                  {event.gregorianFormatted} ·{' '}
                  {event.endTime
                    ? `${event.startTime} - ${event.endTime}`
                    : event.startTime}
                </AppText>
                <AppText numeric className="text-sm text-muted">
                  {event.hijriFormatted}
                </AppText>
                <AppText className="text-sm text-muted">{event.venueAddress}</AppText>
              </View>

              {event.notes ? (
                <View className="rounded-lg border border-hairline bg-canvas p-3">
                  <AppText className="text-sm text-muted leading-relaxed">
                    {event.notes}
                  </AppText>
                </View>
              ) : null}

              <View className="flex-row flex-wrap gap-2 border-t border-hairline pt-3">
                <Button
                  label="Map"
                  variant="secondary"
                  icon={MapPin}
                  onPress={() => {
                    hapticSelection();
                    void Linking.openURL(event.googleMapsUrl);
                  }}
                  className="flex-1"
                />
                <Button
                  label="RSVP Page"
                  variant="secondary"
                  icon={ExternalLink}
                  onPress={() => {
                    hapticSelection();
                    void Linking.openURL(event.rsvpUrl);
                  }}
                  className="flex-1"
                />
                <Button
                  label="Share"
                  variant="secondary"
                  icon={Share2}
                  onPress={() => void handleShareLink()}
                  className="flex-1"
                />
              </View>
            </View>

            {/* 4-Metric RSVP Scoreboard */}
            <View className="flex-row gap-3">
              <View className="flex-1 flex-col gap-1 rounded-xl border border-hairline bg-surface p-4">
                <AppText weight="semibold" numeric className="text-lg text-ink">
                  {event.stats.totalInvited}
                </AppText>
                <AppText weight="medium" className="text-xs text-muted">
                  Invited
                </AppText>
              </View>
              <View className="flex-1 flex-col gap-1 rounded-xl border border-hairline bg-surface p-4">
                <AppText weight="semibold" numeric className="text-lg text-emerald-800">
                  {event.stats.yesCount}
                </AppText>
                <AppText weight="medium" className="text-xs text-muted">
                  Yes
                </AppText>
              </View>
              <View className="flex-1 flex-col gap-1 rounded-xl border border-hairline bg-surface p-4">
                <AppText weight="semibold" numeric className="text-lg text-ink">
                  {event.stats.noCount}
                </AppText>
                <AppText weight="medium" className="text-xs text-muted">
                  No
                </AppText>
              </View>
              <View className="flex-1 flex-col gap-1 rounded-xl border border-hairline bg-surface p-4">
                <AppText weight="semibold" numeric className="text-lg text-ink">
                  {event.stats.pendingCount}
                </AppText>
                <AppText weight="medium" className="text-xs text-muted">
                  Pending
                </AppText>
              </View>
            </View>

            {/* Messaging & Contact Actions */}
            <View className="flex-col gap-2.5 rounded-xl border border-hairline bg-surface p-5">
              <SectionLabel>Invitations & Messaging</SectionLabel>
              <Button
                label="Compose & Send Message"
                variant="primary"
                icon={Send}
                onPress={() => {
                  hapticSelection();
                  if (event.guests.length === 0) {
                    onOpenPickContacts({ onlyPending: false });
                  } else {
                    onOpenComposeMessage({ onlyPending: false });
                  }
                }}
              />

              <View className="flex-row gap-2.5">
                <Button
                  label="Select Contacts"
                  variant="secondary"
                  icon={UserPlus}
                  onPress={() => {
                    hapticSelection();
                    onOpenPickContacts({ onlyPending: false });
                  }}
                  className="flex-1"
                />
                {event.stats.pendingCount > 0 ? (
                  <Button
                    label={`Remind Pending (${event.stats.pendingCount})`}
                    variant="secondary"
                    icon={Bell}
                    onPress={() => {
                      hapticSelection();
                      onOpenComposeMessage({ onlyPending: true });
                    }}
                    className="flex-1"
                  />
                ) : null}
              </View>
            </View>

            {/* Guest List Header & Filter Chips */}
            <View className="flex-col gap-2.5 pt-1">
              <View className="flex-row items-center justify-between">
                <AppText weight="semibold" className="text-lg tracking-tight text-ink">
                  Guest List
                </AppText>
                <AppText weight="medium" numeric className="text-xs text-muted">
                  {filteredGuests.length} shown
                </AppText>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerClassName="flex-row gap-2"
              >
                {(
                  [
                    { key: 'ALL', label: `All (${event.stats.totalInvited})` },
                    { key: 'YES', label: `Yes (${event.stats.yesCount})` },
                    { key: 'NO', label: `No (${event.stats.noCount})` },
                    { key: 'PENDING', label: `Pending (${event.stats.pendingCount})` },
                  ] as const
                ).map((tab) => (
                  <Chip
                    key={tab.key}
                    label={tab.label}
                    active={rsvpFilter === tab.key}
                    onPress={() => {
                      hapticSelection();
                      setRsvpFilter(tab.key);
                    }}
                  />
                ))}
              </ScrollView>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View className="flex-col items-center gap-2 rounded-xl border border-hairline bg-surface p-6">
            <Users size={ICON_SIZE} color={TOKENS.muted} />
            <AppText weight="medium" className="text-base text-ink">
              No guests in this view
            </AppText>
            <AppText className="text-center text-sm text-muted">
              Select contacts from your phonebook or share the RSVP link to begin
              collecting responses.
            </AppText>
          </View>
        }
        ListFooterComponent={
          <View className="pt-4">
            <Button
              label="Delete Event"
              variant="danger"
              icon={Trash2}
              onPress={() => {
                hapticSelection();
                void onDeleteEvent(event.id);
              }}
            />
          </View>
        }
        renderItem={({ item }: { item: EventGuestItem }) => (
          <GuestRowCard guest={item} />
        )}
      />
    </View>
  );
};
