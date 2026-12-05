import React, { memo, useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Linking,
  Modal,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  CommunityEventItem,
  CreateCommunityEventPayload,
  DispatchInvitesPayload,
  DispatchInvitesResult,
  EVENT_OCCASION_META,
  EventGuestItem,
  ImportGuestInput,
  InviteChannel,
  RsvpStatus,
} from '@bohra-sphere/shared-types';
import { CreateCommunityEventModal } from './CreateCommunityEventModal';
import { InviteContactsComposerModal } from './InviteContactsComposerModal';

interface Props {
  visible: boolean;
  events: CommunityEventItem[];
  isSyncedWithApi: boolean;
  defaultCreateDateIso?: string;
  onClose: () => void;
  onRefreshEvents: () => Promise<void>;
  onCreateEvent: (payload: CreateCommunityEventPayload) => Promise<CommunityEventItem>;
  onDeleteEvent: (eventId: string) => Promise<void>;
  onImportGuests: (
    event: CommunityEventItem,
    guests: ImportGuestInput[],
  ) => Promise<CommunityEventItem>;
  onDispatchInvites: (
    event: CommunityEventItem,
    payload: DispatchInvitesPayload,
  ) => Promise<{ result: DispatchInvitesResult; updatedEvent: CommunityEventItem }>;
}

type RsvpFilterTab = 'ALL' | 'YES' | 'NO' | 'PENDING';

const CHANNEL_LABELS: Record<InviteChannel, string> = {
  [InviteChannel.CARRIER_SMS]: 'SIM SMS',
  [InviteChannel.PERSONAL_WHATSAPP]: 'WhatsApp',
  [InviteChannel.CLOUD_SMS]: 'Cloud SMS',
  [InviteChannel.CLOUD_WHATSAPP]: 'Cloud WA',
  [InviteChannel.SHARE_LINK]: 'Link',
};

function safeHaptic(): void {
  try {
    Haptics.selectionAsync();
  } catch {
    // Simulator / web fallback
  }
}

interface EventCardRowProps {
  item: CommunityEventItem;
  onSelect: (ev: CommunityEventItem) => void;
}

const EventCardRow = memo<EventCardRowProps>(function EventCardRow({ item, onSelect }) {
  const meta = EVENT_OCCASION_META[item.occasionType] || EVENT_OCCASION_META.GATHERING;
  return (
    <Pressable
      onPress={() => onSelect(item)}
      style={({ pressed }) => [
        styles.eventCard,
        { borderColor: meta.borderHex },
        pressed && { opacity: 0.85 },
      ]}
    >
      <View style={styles.eventCardTop}>
        <View style={[styles.occasionBadge, { backgroundColor: meta.accentBg }]}>
          <Text style={[styles.occasionBadgeText, { color: meta.colorHex }]}>
            {meta.icon} {meta.label}
          </Text>
        </View>
        <Text style={styles.chevron}>Manage ›</Text>
      </View>

      <Text style={styles.eventTitle}>{item.title}</Text>
      <Text style={styles.eventMetaLine}>
        🗓 {item.gregorianFormatted} · {item.hijriFormatted}
      </Text>
      <Text style={styles.eventMetaLine}>
        🕖 {item.startTime} · 📍 {item.venueAddress}
      </Text>

      <View style={styles.tallyRow}>
        <View style={[styles.tallyPill, { backgroundColor: '#dcfce7' }]}>
          <Text style={[styles.tallyPillText, { color: '#166534' }]}>
            ✅ {item.stats.yesCount} Yes
          </Text>
        </View>
        <View style={[styles.tallyPill, { backgroundColor: '#fee2e2' }]}>
          <Text style={[styles.tallyPillText, { color: '#991b1b' }]}>
            ✕ {item.stats.noCount} No
          </Text>
        </View>
        <View style={[styles.tallyPill, { backgroundColor: '#fef3c7' }]}>
          <Text style={[styles.tallyPillText, { color: '#92400e' }]}>
            ⏳ {item.stats.pendingCount} Pending
          </Text>
        </View>
      </View>
    </Pressable>
  );
});

interface GuestRsvpRowProps {
  guest: EventGuestItem;
}

const GuestRsvpRow = memo<GuestRsvpRowProps>(function GuestRsvpRow({ guest }) {
  const statusColor =
    guest.rsvpStatus === RsvpStatus.YES
      ? { bg: '#dcfce7', text: '#166534', label: 'YES' }
      : guest.rsvpStatus === RsvpStatus.NO
        ? { bg: '#fee2e2', text: '#991b1b', label: 'NO' }
        : { bg: '#f3f4f6', text: '#4b5563', label: 'PENDING' };

  return (
    <View style={styles.guestRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.guestName}>{guest.name}</Text>
        <Text style={styles.guestSub}>
          {guest.phoneRaw || 'Open Link Guest'} · {CHANNEL_LABELS[guest.channel]} (
          {guest.deliveryStatus})
        </Text>
      </View>
      <View style={[styles.statusBadge, { backgroundColor: statusColor.bg }]}>
        <Text style={[styles.statusBadgeText, { color: statusColor.text }]}>
          {statusColor.label}
        </Text>
      </View>
    </View>
  );
});

export const EventsHubModal: React.FC<Props> = ({
  visible,
  events,
  isSyncedWithApi,
  defaultCreateDateIso,
  onClose,
  onRefreshEvents,
  onCreateEvent,
  onDeleteEvent,
  onImportGuests,
  onDispatchInvites,
}) => {
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showInviteComposer, setShowInviteComposer] = useState(false);
  const [composerOnlyPending, setComposerOnlyPending] = useState(false);
  const [rsvpFilter, setRsvpFilter] = useState<RsvpFilterTab>('ALL');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const activeEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) || null,
    [events, selectedEventId],
  );

  const filteredGuests = useMemo(() => {
    if (!activeEvent) return [];
    if (rsvpFilter === 'ALL') return activeEvent.guests;
    return activeEvent.guests.filter((g) => g.rsvpStatus === rsvpFilter);
  }, [activeEvent, rsvpFilter]);

  const handleSelectEvent = useCallback((ev: CommunityEventItem) => {
    safeHaptic();
    setSelectedEventId(ev.id);
    setRsvpFilter('ALL');
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await onRefreshEvents();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleCreatedEvent = async (payload: CreateCommunityEventPayload) => {
    const created = await onCreateEvent(payload);
    setShowCreateModal(false);
    setSelectedEventId(created.id);
    // Open contact & message composer immediately so host can send right away!
    setComposerOnlyPending(false);
    setShowInviteComposer(true);
  };

  const handleShareRsvpLinkOnly = async (ev: CommunityEventItem) => {
    try {
      await Share.share({
        title: ev.title,
        message: `${ev.title} (${ev.gregorianFormatted} at ${ev.startTime})\n📍 Map: ${ev.googleMapsUrl}\n📩 RSVP (Yes / No): ${ev.rsvpUrl}`,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        {/* Top Bar */}
        <View style={styles.header}>
          <Pressable
            onPress={() => {
              if (activeEvent) {
                setSelectedEventId(null);
              } else {
                onClose();
              }
            }}
            hitSlop={10}
            style={({ pressed }) => [pressed && { opacity: 0.6 }]}
          >
            <Text style={styles.backBtnText}>
              {activeEvent ? '‹ All Events' : '✕ Close'}
            </Text>
          </Pressable>

          <Text style={styles.headerTitle} numberOfLines={1}>
            {activeEvent ? 'Event & RSVPs' : 'Events & Invitations'}
          </Text>

          {activeEvent ? (
            <Pressable
              onPress={handleRefresh}
              hitSlop={10}
              style={({ pressed }) => [pressed && { opacity: 0.6 }]}
            >
              <Text style={styles.refreshText}>
                {isRefreshing ? '...' : '↻ Sync'}
              </Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => setShowCreateModal(true)}
              hitSlop={8}
              style={styles.newEventPill}
            >
              <Text style={styles.newEventPillText}>＋ Host</Text>
            </Pressable>
          )}
        </View>

        {/* View 1: Events List */}
        {!activeEvent ? (
          <FlatList
            data={events}
            keyExtractor={(item) => item.id}
            onRefresh={handleRefresh}
            refreshing={isRefreshing}
            contentContainerStyle={styles.listContent}
            ListHeaderComponent={
              <View style={styles.heroBanner}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.heroTag}>
                    {isSyncedWithApi
                      ? '🟢 LIVE API + WEB RSVP SYNCED'
                      : '🟡 OFFLINE READY MODE'}
                  </Text>
                  <Text style={styles.heroTitle}>
                    Host Theris, Majlis, Weddings & Gatherings
                  </Text>
                  <Text style={styles.heroDesc}>
                    Create an event, customize your invite message with Google Maps &
                    Yes/No RSVP link, and send via SIM Carrier SMS, WhatsApp, or Cloud
                    API.
                  </Text>
                </View>
                <Pressable
                  onPress={() => setShowCreateModal(true)}
                  style={({ pressed }) => [
                    styles.heroCtaBtn,
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <Text style={styles.heroCtaText}>＋ Create Event & Invite Contacts</Text>
                </Pressable>
              </View>
            }
            ListEmptyComponent={
              <Text style={styles.emptyStateText}>
                No hosted events yet. Tap "Create Event" above to start!
              </Text>
            }
            renderItem={({ item }: { item: CommunityEventItem }) => (
              <EventCardRow item={item} onSelect={handleSelectEvent} />
            )}
          />
        ) : (
          /* View 2: Single Event Detail + Send Button + Live Yes/No Tracker */
          <FlatList
            data={filteredGuests}
            keyExtractor={(item) => item.id}
            onRefresh={handleRefresh}
            refreshing={isRefreshing}
            contentContainerStyle={styles.listContent}
            ListHeaderComponent={
              <View>
                {/* Event Summary Card */}
                <View style={styles.detailHeroCard}>
                  <Text style={styles.detailHost}>
                    HOSTED BY {activeEvent.hostName.toUpperCase()}
                  </Text>
                  <Text style={styles.detailTitle}>{activeEvent.title}</Text>
                  <Text style={styles.detailMeta}>
                    🗓 {activeEvent.gregorianFormatted} · {activeEvent.hijriFormatted}
                  </Text>
                  <Text style={styles.detailMeta}>
                    🕖{' '}
                    {activeEvent.endTime
                      ? `${activeEvent.startTime} – ${activeEvent.endTime}`
                      : activeEvent.startTime}
                  </Text>
                  <Text style={styles.detailMeta}>📍 {activeEvent.venueAddress}</Text>

                  <View style={styles.quickLinkActions}>
                    <Pressable
                      onPress={() => Linking.openURL(activeEvent.googleMapsUrl)}
                      style={styles.outlineSmallBtn}
                    >
                      <Text style={styles.outlineSmallBtnText}>🗺️ Venue Map</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => Linking.openURL(activeEvent.rsvpUrl)}
                      style={styles.outlineSmallBtn}
                    >
                      <Text style={styles.outlineSmallBtnText}>🌐 Open RSVP Page</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => handleShareRsvpLinkOnly(activeEvent)}
                      style={styles.outlineSmallBtn}
                    >
                      <Text style={styles.outlineSmallBtnText}>🔗 Share Link</Text>
                    </Pressable>
                  </View>
                </View>

                {/* Primary Send Message Button */}
                <Pressable
                  onPress={() => {
                    safeHaptic();
                    setComposerOnlyPending(false);
                    setShowInviteComposer(true);
                  }}
                  style={({ pressed }) => [
                    styles.primaryComposeBtn,
                    pressed && { opacity: 0.88 },
                  ]}
                >
                  <Text style={styles.primaryComposeBtnTitle}>
                    ✉️ Create Message & Send to Contacts
                  </Text>
                  <Text style={styles.primaryComposeBtnSub}>
                    SIM Carrier SMS · Personal WhatsApp · Cloud SMS / WhatsApp API
                  </Text>
                </Pressable>

                {/* Live RSVP Scoreboard */}
                <View style={styles.scoreboardRow}>
                  <View style={styles.scoreBox}>
                    <Text style={styles.scoreNum}>{activeEvent.stats.totalInvited}</Text>
                    <Text style={styles.scoreLbl}>Invited</Text>
                  </View>
                  <View style={[styles.scoreBox, { borderColor: '#86efac' }]}>
                    <Text style={[styles.scoreNum, { color: '#166534' }]}>
                      {activeEvent.stats.yesCount}
                    </Text>
                    <Text style={[styles.scoreLbl, { color: '#166534' }]}>Yes</Text>
                  </View>
                  <View style={[styles.scoreBox, { borderColor: '#fecaca' }]}>
                    <Text style={[styles.scoreNum, { color: '#991b1b' }]}>
                      {activeEvent.stats.noCount}
                    </Text>
                    <Text style={[styles.scoreLbl, { color: '#991b1b' }]}>No</Text>
                  </View>
                  <View style={[styles.scoreBox, { borderColor: '#fde68a' }]}>
                    <Text style={[styles.scoreNum, { color: '#b45309' }]}>
                      {activeEvent.stats.pendingCount}
                    </Text>
                    <Text style={[styles.scoreLbl, { color: '#b45309' }]}>Pending</Text>
                  </View>
                </View>

                {activeEvent.stats.pendingCount > 0 && (
                  <Pressable
                    onPress={() => {
                      safeHaptic();
                      setComposerOnlyPending(true);
                      setShowInviteComposer(true);
                    }}
                    style={styles.nudgeBtn}
                  >
                    <Text style={styles.nudgeBtnText}>
                      🔔 Send Reminder to {activeEvent.stats.pendingCount} Pending
                      Guest(s) ›
                    </Text>
                  </Pressable>
                )}

                {/* Filter Tabs */}
                <View style={styles.filterTabsRow}>
                  {(['ALL', 'YES', 'NO', 'PENDING'] as const).map((tab) => {
                    const active = rsvpFilter === tab;
                    return (
                      <Pressable
                        key={tab}
                        onPress={() => setRsvpFilter(tab)}
                        style={[styles.filterTab, active && styles.filterTabActive]}
                      >
                        <Text
                          style={[
                            styles.filterTabText,
                            active && styles.filterTabTextActive,
                          ]}
                        >
                          {tab}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            }
            ListEmptyComponent={
              <Text style={styles.emptyStateText}>
                No guests in this filter yet. Tap "Create Message & Send to Contacts"
                above to invite your contacts!
              </Text>
            }
            ListFooterComponent={
              <Pressable
                onPress={async () => {
                  const idToRemove = activeEvent.id;
                  setSelectedEventId(null);
                  await onDeleteEvent(idToRemove);
                }}
                style={styles.deleteEventBtn}
              >
                <Text style={styles.deleteEventText}>Delete Event</Text>
              </Pressable>
            }
            renderItem={({ item }: { item: EventGuestItem }) => (
              <GuestRsvpRow guest={item} />
            )}
          />
        )}

        {/* Child Modals */}
        <CreateCommunityEventModal
          visible={showCreateModal}
          defaultIsoDate={defaultCreateDateIso}
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreatedEvent}
        />

        <InviteContactsComposerModal
          visible={showInviteComposer}
          event={activeEvent}
          onlyPendingInitial={composerOnlyPending}
          onClose={() => setShowInviteComposer(false)}
          onImportGuests={(guests) =>
            activeEvent
              ? onImportGuests(activeEvent, guests)
              : Promise.reject(new Error('No active event'))
          }
          onDispatchInvites={(payload) =>
            activeEvent
              ? onDispatchInvites(activeEvent, payload)
              : Promise.reject(new Error('No active event'))
          }
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#f6f7f6',
    paddingTop: Platform.OS === 'ios' ? 50 : 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1.5,
    borderBottomColor: '#e5e7eb',
  },
  backBtnText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#1b4d3e',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#111827',
  },
  refreshText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0f766e',
  },
  newEventPill: {
    backgroundColor: '#1b4d3e',
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 999,
  },
  newEventPillText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 12.5,
  },
  listContent: {
    padding: 16,
    paddingBottom: 48,
  },
  heroBanner: {
    backgroundColor: '#1b4d3e',
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
  },
  heroTag: {
    fontSize: 10,
    fontWeight: '900',
    color: '#95d5b2',
    letterSpacing: 0.6,
  },
  heroTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: '#ffffff',
    marginTop: 4,
  },
  heroDesc: {
    fontSize: 12.5,
    color: '#d8f3dc',
    marginTop: 5,
    lineHeight: 18,
    marginBottom: 14,
  },
  heroCtaBtn: {
    backgroundColor: '#f4a261',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  heroCtaText: {
    color: '#1b4d3e',
    fontSize: 13.5,
    fontWeight: '900',
  },
  eventCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 15,
    borderWidth: 2,
    marginBottom: 12,
  },
  eventCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  occasionBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  occasionBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  chevron: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1b4d3e',
  },
  eventTitle: {
    fontSize: 16.5,
    fontWeight: '900',
    color: '#111827',
    marginBottom: 4,
  },
  eventMetaLine: {
    fontSize: 12.5,
    color: '#4b5563',
    marginTop: 2,
  },
  tallyRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  tallyPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  tallyPillText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  detailHeroCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    marginBottom: 12,
  },
  detailHost: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#2d6a4f',
    letterSpacing: 0.6,
  },
  detailTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: '#111827',
    marginTop: 3,
    marginBottom: 6,
  },
  detailMeta: {
    fontSize: 13,
    color: '#374151',
    marginTop: 3,
  },
  quickLinkActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  outlineSmallBtn: {
    backgroundColor: '#f8fafc',
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  outlineSmallBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0f172a',
  },
  primaryComposeBtn: {
    backgroundColor: '#1b4d3e',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  primaryComposeBtnTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '900',
  },
  primaryComposeBtnSub: {
    color: '#d8f3dc',
    fontSize: 11.5,
    marginTop: 2,
  },
  scoreboardRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  scoreBox: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
  },
  scoreNum: {
    fontSize: 20,
    fontWeight: '900',
    color: '#111827',
  },
  scoreLbl: {
    fontSize: 11,
    fontWeight: '800',
    color: '#6b7280',
    marginTop: 2,
  },
  nudgeBtn: {
    backgroundColor: '#fffbeb',
    borderWidth: 1.5,
    borderColor: '#f59e0b',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  nudgeBtnText: {
    color: '#b45309',
    fontSize: 12.5,
    fontWeight: '800',
  },
  filterTabsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  filterTab: {
    flex: 1,
    backgroundColor: '#e5e7eb',
    paddingVertical: 7,
    borderRadius: 9,
    alignItems: 'center',
  },
  filterTabActive: {
    backgroundColor: '#0f172a',
  },
  filterTabText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#4b5563',
  },
  filterTabTextActive: {
    color: '#ffffff',
  },
  guestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    marginBottom: 8,
  },
  guestName: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#111827',
  },
  guestSub: {
    fontSize: 11.5,
    color: '#6b7280',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '900',
  },
  emptyStateText: {
    textAlign: 'center',
    color: '#6b7280',
    fontSize: 13,
    marginTop: 24,
    lineHeight: 19,
  },
  deleteEventBtn: {
    marginTop: 20,
    paddingVertical: 12,
    alignItems: 'center',
  },
  deleteEventText: {
    color: '#dc2626',
    fontSize: 13,
    fontWeight: '800',
  },
});
