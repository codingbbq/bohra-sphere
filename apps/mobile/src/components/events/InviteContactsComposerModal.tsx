import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Contacts from 'expo-contacts';
import * as Haptics from 'expo-haptics';
import * as SMS from 'expo-sms';
import {
  buildEventRsvpUrl,
  CommunityEventItem,
  DispatchInvitesPayload,
  DispatchInvitesResult,
  EventGuestItem,
  getDefaultInviteTemplate,
  ImportGuestInput,
  InviteChannel,
  normalizePhoneNumber,
  renderEventInviteMessage,
} from '@bohra-sphere/shared-types';
import { WEB_BASE_URL } from '../../api/eventsApi';

interface Props {
  visible: boolean;
  event: CommunityEventItem | null;
  onlyPendingInitial?: boolean;
  onClose: () => void;
  onImportGuests: (guests: ImportGuestInput[]) => Promise<CommunityEventItem>;
  onDispatchInvites: (
    payload: DispatchInvitesPayload,
  ) => Promise<{ result: DispatchInvitesResult; updatedEvent: CommunityEventItem }>;
}

interface PhoneContactOption {
  id: string;
  name: string;
  phone: string;
  phoneNormalized: string;
}

const DEMO_SAMPLE_CONTACTS: PhoneContactOption[] = [
  {
    id: 'demo-c-1',
    name: 'Taher Bhai',
    phone: '+91 98205 10101',
    phoneNormalized: '+919820510101',
  },
  {
    id: 'demo-c-2',
    name: 'Zainab Ben',
    phone: '+91 98205 20202',
    phoneNormalized: '+919820520202',
  },
  {
    id: 'demo-c-3',
    name: 'Mustafa Bhai',
    phone: '+91 98205 30303',
    phoneNormalized: '+919820530303',
  },
  {
    id: 'demo-c-4',
    name: 'sakina Ben',
    phone: '+91 98205 40404',
    phoneNormalized: '+919820540404',
  },
];

function safeHaptic(): void {
  try {
    Haptics.selectionAsync();
  } catch {
    // Simulator / web fallback
  }
}

interface ContactPickerRowProps {
  item: PhoneContactOption;
  isSelected: boolean;
  onToggle: (id: string) => void;
}

const ContactPickerRow = memo<ContactPickerRowProps>(function ContactPickerRow({
  item,
  isSelected,
  onToggle,
}) {
  return (
    <Pressable
      onPress={() => onToggle(item.id)}
      style={({ pressed }) => [
        styles.contactRow,
        isSelected && styles.contactRowSelected,
        pressed && { opacity: 0.8 },
      ]}
    >
      <View style={[styles.checkbox, isSelected && styles.checkboxChecked]}>
        {isSelected && <Text style={styles.checkboxMark}>✓</Text>}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.contactName}>{item.name}</Text>
        <Text style={styles.contactPhone}>{item.phone}</Text>
      </View>
    </Pressable>
  );
});

export const InviteContactsComposerModal: React.FC<Props> = ({
  visible,
  event,
  onlyPendingInitial = false,
  onClose,
  onImportGuests,
  onDispatchInvites,
}) => {
  const [stepTab, setStepTab] = useState<'CONTACTS' | 'MESSAGE'>('MESSAGE');
  const [messageTemplate, setMessageTemplate] = useState('');
  const [manualName, setManualName] = useState('');
  const [manualPhone, setManualPhone] = useState('');

  // Device Contacts Picker state
  const [deviceContacts, setDeviceContacts] = useState<PhoneContactOption[]>([]);
  const [selectedDeviceIds, setSelectedDeviceIds] = useState<Set<string>>(new Set());
  const [contactSearch, setContactSearch] = useState('');
  const [loadingContacts, setLoadingContacts] = useState(false);

  // Selected event guests to send to
  const [selectedGuestIds, setSelectedGuestIds] = useState<Set<string>>(new Set());
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  // Guided 1-by-1 Personalized Queue state
  const [queueIndex, setQueueIndex] = useState<number | null>(null);

  useEffect(() => {
    if (visible && event) {
      setMessageTemplate(
        event.customMessage || getDefaultInviteTemplate(event.occasionType),
      );
      const initialIds = event.guests
        .filter((g) => (onlyPendingInitial ? g.rsvpStatus === 'PENDING' : true))
        .map((g) => g.id);
      setSelectedGuestIds(new Set(initialIds));
      setStatusBanner(null);
      setQueueIndex(null);
      setStepTab(event.guests.length === 0 ? 'CONTACTS' : 'MESSAGE');
    }
  }, [visible, event, onlyPendingInitial]);

  const handleLoadPhoneContacts = useCallback(async () => {
    setLoadingContacts(true);
    setStatusBanner(null);
    try {
      if (Platform.OS === 'web') {
        setDeviceContacts(DEMO_SAMPLE_CONTACTS);
        setSelectedDeviceIds(new Set(DEMO_SAMPLE_CONTACTS.map((c) => c.id)));
        setStatusBanner(
          'Loaded sample contacts on Web preview. On iOS/Android, your real phone address book loads here.',
        );
        return;
      }

      const { status } = await Contacts.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Contacts Permission Needed',
          'Allow access to Contacts to select recipients from your phonebook, or add contacts manually below.',
        );
        return;
      }

      const { data } = await Contacts.getContactsAsync({
        fields: [Contacts.Fields.Name, Contacts.Fields.PhoneNumbers],
      });

      const seenNorm = new Set<string>();
      const parsed: PhoneContactOption[] = [];

      for (const c of data) {
        const rawPhone = c.phoneNumbers?.[0]?.number;
        const norm = normalizePhoneNumber(rawPhone);
        const displayName = c.name?.trim();
        if (!displayName || !rawPhone || !norm || seenNorm.has(norm)) continue;
        seenNorm.add(norm);
        parsed.push({
          id: c.id || norm,
          name: displayName,
          phone: rawPhone,
          phoneNormalized: norm,
        });
      }

      if (parsed.length === 0) {
        setDeviceContacts(DEMO_SAMPLE_CONTACTS);
        setStatusBanner(
          'Phone address book is empty on this simulator — loaded sample contacts so you can test selecting & sending.',
        );
      } else {
        parsed.sort((a, b) => a.name.localeCompare(b.name));
        setDeviceContacts(parsed);
      }
    } catch {
      setDeviceContacts(DEMO_SAMPLE_CONTACTS);
      setStatusBanner('Loaded sample contacts for simulator testing.');
    } finally {
      setLoadingContacts(false);
    }
  }, []);

  const filteredDeviceContacts = useMemo(() => {
    const q = contactSearch.trim().toLowerCase();
    if (!q) return deviceContacts;
    return deviceContacts.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.phoneNormalized.includes(q),
    );
  }, [deviceContacts, contactSearch]);

  const toggleDeviceContact = useCallback((id: string) => {
    safeHaptic();
    setSelectedDeviceIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleSelectAllDeviceContacts = () => {
    safeHaptic();
    if (selectedDeviceIds.size === filteredDeviceContacts.length) {
      setSelectedDeviceIds(new Set());
    } else {
      setSelectedDeviceIds(new Set(filteredDeviceContacts.map((c) => c.id)));
    }
  };

  const handleImportSelectedFromPhone = async () => {
    if (selectedDeviceIds.size === 0) return;
    setBusyAction('import');
    try {
      const toAdd: ImportGuestInput[] = deviceContacts
        .filter((c) => selectedDeviceIds.has(c.id))
        .map((c) => ({ name: c.name, phone: c.phone }));
      const updated = await onImportGuests(toAdd);
      setSelectedGuestIds(new Set(updated.guests.map((g) => g.id)));
      setSelectedDeviceIds(new Set());
      setStepTab('MESSAGE');
      setStatusBanner(`Added ${toAdd.length} contact(s) to the invite list.`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleAddManualGuest = async () => {
    if (!manualName.trim()) return;
    setBusyAction('manual');
    try {
      const updated = await onImportGuests([
        { name: manualName.trim(), phone: manualPhone.trim() || undefined },
      ]);
      setSelectedGuestIds(new Set(updated.guests.map((g) => g.id)));
      setManualName('');
      setManualPhone('');
      setStatusBanner('Added guest to invite list.');
    } finally {
      setBusyAction(null);
    }
  };

  const toggleTargetGuest = useCallback((guestId: string) => {
    safeHaptic();
    setSelectedGuestIds((prev) => {
      const next = new Set(prev);
      if (next.has(guestId)) next.delete(guestId);
      else next.add(guestId);
      return next;
    });
  }, []);

  const targetGuests: EventGuestItem[] = useMemo(() => {
    if (!event) return [];
    return event.guests.filter((g) => selectedGuestIds.has(g.id));
  }, [event, selectedGuestIds]);

  const sharedPreviewMessage = useMemo(() => {
    if (!event) return '';
    return renderEventInviteMessage({
      template: messageTemplate,
      occasionType: event.occasionType,
      hostName: event.hostName,
      title: event.title,
      isoDate: event.isoDate,
      startTime: event.startTime,
      endTime: event.endTime,
      venueAddress: event.venueAddress,
      rsvpUrl: event.rsvpUrl,
    });
  }, [event, messageTemplate]);

  const buildPersonalizedMessageForGuest = useCallback(
    (guest: EventGuestItem): string => {
      if (!event) return '';
      const personalUrl = buildEventRsvpUrl(
        WEB_BASE_URL,
        event.slug,
        guest.inviteToken,
      );
      return renderEventInviteMessage({
        template: messageTemplate,
        occasionType: event.occasionType,
        hostName: event.hostName,
        title: event.title,
        isoDate: event.isoDate,
        startTime: event.startTime,
        endTime: event.endTime,
        venueAddress: event.venueAddress,
        rsvpUrl: personalUrl,
        guestName: guest.name,
      });
    },
    [event, messageTemplate],
  );

  // Mode 1: Direct SIM Carrier SMS (Batch native SMS composer)
  const handleSendViaCarrierSms = async () => {
    if (!event) return;
    const phones = targetGuests
      .map((g) => g.phoneNormalized || g.phoneRaw)
      .filter((p): p is string => Boolean(p));

    if (phones.length === 0) {
      Alert.alert(
        'No Phone Numbers Selected',
        'Select at least one contact with a mobile number in the Contacts tab first.',
      );
      return;
    }

    setBusyAction('carrier_sms');
    try {
      const available = Platform.OS !== 'web' && (await SMS.isAvailableAsync());
      if (available) {
        // If exactly 1 recipient is selected, give them their personalized 1-tap RSVP link!
        const singleGuest = targetGuests.length === 1 ? targetGuests[0] : undefined;
        const smsBody = singleGuest
          ? buildPersonalizedMessageForGuest(singleGuest)
          : sharedPreviewMessage;

        const { result } = await SMS.sendSMSAsync(phones, smsBody);
        if (result === 'cancelled') {
          setStatusBanner('SMS composer closed without sending.');
          return;
        }
      } else {
        // Fallback deep link (`sms:`) for web or devices where expo-sms reports unavailable
        const separator = Platform.OS === 'ios' ? '&' : '?';
        const smsUrl = `sms:${phones.join(',')}${separator}body=${encodeURIComponent(sharedPreviewMessage)}`;
        await Linking.openURL(smsUrl);
      }

      await onDispatchInvites({
        channel: InviteChannel.CARRIER_SMS,
        customMessage: messageTemplate,
        guestIds: targetGuests.map((g) => g.id),
        markOnly: true,
      });
      setStatusBanner(
        `Opened your phone's SMS carrier composer for ${phones.length} contact(s).`,
      );
    } catch (err) {
      Alert.alert('Unable to Open SMS App', (err as Error).message);
    } finally {
      setBusyAction(null);
    }
  };

  // Mode 2A: Share Invite to WhatsApp Group / Native Share Sheet
  const handleShareWhatsAppOrGroup = async () => {
    if (!event) return;
    setBusyAction('share_wa');
    try {
      const waUrl = `whatsapp://send?text=${encodeURIComponent(sharedPreviewMessage)}`;
      const canOpenWa =
        Platform.OS !== 'web' && (await Linking.canOpenURL(waUrl).catch(() => false));

      if (canOpenWa) {
        await Linking.openURL(waUrl);
      } else {
        await Share.share({
          title: event.title,
          message: sharedPreviewMessage,
        });
      }

      if (targetGuests.length > 0) {
        await onDispatchInvites({
          channel: InviteChannel.PERSONAL_WHATSAPP,
          customMessage: messageTemplate,
          guestIds: targetGuests.map((g) => g.id),
          markOnly: true,
        });
      }
      setStatusBanner('Shared invitation message with Map & RSVP link.');
    } catch (err) {
      Alert.alert('Share Cancelled', (err as Error).message);
    } finally {
      setBusyAction(null);
    }
  };

  // Mode 2B: Guided 1-by-1 Personal Queue (sends personalized name + ?t= token per contact)
  const handleSendCurrentQueuedGuest = async (via: 'WHATSAPP' | 'SMS') => {
    if (queueIndex === null || !targetGuests[queueIndex]) return;
    const guest = targetGuests[queueIndex];
    const phoneDigits = (guest.phoneNormalized || guest.phoneRaw || '').replace(
      /\D/g,
      '',
    );
    const personalBody = buildPersonalizedMessageForGuest(guest);

    try {
      if (via === 'WHATSAPP') {
        const url = phoneDigits
          ? `https://wa.me/${phoneDigits}?text=${encodeURIComponent(personalBody)}`
          : `whatsapp://send?text=${encodeURIComponent(personalBody)}`;
        await Linking.openURL(url);
      } else {
        const canSms = Platform.OS !== 'web' && (await SMS.isAvailableAsync());
        if (canSms && guest.phoneRaw) {
          await SMS.sendSMSAsync([guest.phoneRaw], personalBody);
        } else {
          const sep = Platform.OS === 'ios' ? '&' : '?';
          await Linking.openURL(
            `sms:${guest.phoneRaw || ''}${sep}body=${encodeURIComponent(personalBody)}`,
          );
        }
      }

      await onDispatchInvites({
        channel:
          via === 'WHATSAPP'
            ? InviteChannel.PERSONAL_WHATSAPP
            : InviteChannel.CARRIER_SMS,
        customMessage: messageTemplate,
        guestIds: [guest.id],
        markOnly: true,
      });

      if (queueIndex + 1 < targetGuests.length) {
        setQueueIndex(queueIndex + 1);
      } else {
        setQueueIndex(null);
        setStatusBanner(
          `Completed personalized invites for all ${targetGuests.length} selected contacts!`,
        );
      }
    } catch (err) {
      Alert.alert('Could Not Launch App', (err as Error).message);
    }
  };

  // Mode 3: Automated 1-Click Cloud API Dispatch (SMS or WhatsApp Business)
  const handleSendViaCloudApi = async (
    channel: InviteChannel.CLOUD_SMS | InviteChannel.CLOUD_WHATSAPP,
  ) => {
    if (!event) return;
    if (targetGuests.length === 0) {
      Alert.alert(
        'Select Contacts First',
        'Add or select at least one guest before dispatching via Cloud API.',
      );
      return;
    }

    setBusyAction(channel);
    try {
      const { result } = await onDispatchInvites({
        channel,
        customMessage: messageTemplate,
        guestIds: targetGuests.map((g) => g.id),
        markOnly: false,
      });

      setStatusBanner(
        `Dispatched ${result.sentCount}/${result.totalProcessed} personalized invites via ${result.provider}.`,
      );
    } finally {
      setBusyAction(null);
    }
  };

  if (!event) return null;

  const activeQueueGuest =
    queueIndex !== null ? targetGuests[queueIndex] || null : null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Top Bar */}
        <View style={styles.header}>
          <Pressable
            onPress={onClose}
            hitSlop={10}
            style={({ pressed }) => [pressed && { opacity: 0.6 }]}
          >
            <Text style={styles.backText}>‹ Back</Text>
          </Pressable>
          <Text style={styles.headerTitle} numberOfLines={1}>
            Invite Contacts ({targetGuests.length} selected)
          </Text>
          <View style={{ width: 48 }} />
        </View>

        {/* Sub-Tabs: 1. Pick Contacts | 2. Compose & Send */}
        <View style={styles.stepTabs}>
          <Pressable
            onPress={() => setStepTab('CONTACTS')}
            style={[
              styles.stepTabBtn,
              stepTab === 'CONTACTS' && styles.stepTabBtnActive,
            ]}
          >
            <Text
              style={[
                styles.stepTabText,
                stepTab === 'CONTACTS' && styles.stepTabTextActive,
              ]}
            >
              1. Contacts ({event.guests.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setStepTab('MESSAGE')}
            style={[
              styles.stepTabBtn,
              stepTab === 'MESSAGE' && styles.stepTabBtnActive,
            ]}
          >
            <Text
              style={[
                styles.stepTabText,
                stepTab === 'MESSAGE' && styles.stepTabTextActive,
              ]}
            >
              2. Message & Send
            </Text>
          </Pressable>
        </View>

        {statusBanner && (
          <View style={styles.statusBanner}>
            <Text style={styles.statusBannerText}>{statusBanner}</Text>
          </View>
        )}

        {stepTab === 'CONTACTS' ? (
          <View style={styles.contactsPane}>
            {/* Quick Manual Add */}
            <View style={styles.manualCard}>
              <Text style={styles.sectionMiniTitle}>ADD CONTACT MANUALLY</Text>
              <View style={styles.manualRow}>
                <TextInput
                  value={manualName}
                  onChangeText={setManualName}
                  placeholder="Name (e.g. Husain Bhai)"
                  placeholderTextColor="#9ca3af"
                  style={[styles.smallInput, { flex: 1.1 }]}
                />
                <TextInput
                  value={manualPhone}
                  onChangeText={setManualPhone}
                  placeholder="+91 98200..."
                  placeholderTextColor="#9ca3af"
                  keyboardType="phone-pad"
                  style={[styles.smallInput, { flex: 1 }]}
                />
                <Pressable
                  onPress={handleAddManualGuest}
                  disabled={busyAction === 'manual'}
                  style={styles.addSmallBtn}
                >
                  <Text style={styles.addSmallBtnText}>Add</Text>
                </Pressable>
              </View>
            </View>

            {/* Import from Phone Address Book */}
            <View style={styles.phoneBookHeader}>
              <Pressable
                onPress={handleLoadPhoneContacts}
                disabled={loadingContacts}
                style={({ pressed }) => [
                  styles.loadContactsBtn,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Text style={styles.loadContactsBtnText}>
                  {loadingContacts
                    ? 'Reading Contacts...'
                    : '📒 Import from Phone Contacts'}
                </Text>
              </Pressable>

              {deviceContacts.length > 0 && (
                <Pressable
                  onPress={handleSelectAllDeviceContacts}
                  hitSlop={8}
                  style={styles.selectAllBtn}
                >
                  <Text style={styles.selectAllText}>
                    {selectedDeviceIds.size === filteredDeviceContacts.length
                      ? 'Clear'
                      : 'Select All'}
                  </Text>
                </Pressable>
              )}
            </View>

            {deviceContacts.length > 0 ? (
              <View style={{ flex: 1 }}>
                <TextInput
                  value={contactSearch}
                  onChangeText={setContactSearch}
                  placeholder="Search phone contacts..."
                  placeholderTextColor="#9ca3af"
                  style={[styles.smallInput, { marginBottom: 8 }]}
                />

                <FlatList
                  data={filteredDeviceContacts}
                  keyExtractor={(item: PhoneContactOption) => item.id}
                  renderItem={({ item }: { item: PhoneContactOption }) => (
                    <ContactPickerRow
                      item={item}
                      isSelected={selectedDeviceIds.has(item.id)}
                      onToggle={toggleDeviceContact}
                    />
                  )}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={{ paddingBottom: 80 }}
                />

                {selectedDeviceIds.size > 0 && (
                  <Pressable
                    onPress={handleImportSelectedFromPhone}
                    disabled={busyAction === 'import'}
                    style={styles.floatingConfirmContactsBtn}
                  >
                    <Text style={styles.floatingConfirmContactsText}>
                      {busyAction === 'import'
                        ? 'Adding Contacts...'
                        : `Use ${selectedDeviceIds.size} Selected Contact(s) ›`}
                    </Text>
                  </Pressable>
                )}
              </View>
            ) : (
              <FlatList
                data={event.guests}
                keyExtractor={(item: EventGuestItem) => item.id}
                ListHeaderComponent={
                  <Text style={styles.sectionMiniTitle}>
                    CURRENT GUEST LIST (TAP TO SELECT FOR SENDING)
                  </Text>
                }
                ListEmptyComponent={
                  <Text style={styles.emptyHint}>
                    Tap "Import from Phone Contacts" above or add a guest manually.
                  </Text>
                }
                renderItem={({ item }: { item: EventGuestItem }) => {
                  const checked = selectedGuestIds.has(item.id);
                  return (
                    <Pressable
                      onPress={() => toggleTargetGuest(item.id)}
                      style={[
                        styles.contactRow,
                        checked && styles.contactRowSelected,
                      ]}
                    >
                      <View
                        style={[styles.checkbox, checked && styles.checkboxChecked]}
                      >
                        {checked && <Text style={styles.checkboxMark}>✓</Text>}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.contactName}>{item.name}</Text>
                        <Text style={styles.contactPhone}>
                          {item.phoneRaw || 'No phone number'} · RSVP: {item.rsvpStatus}
                        </Text>
                      </View>
                    </Pressable>
                  );
                }}
              />
            )}
          </View>
        ) : (
          <FlatList<never>
            data={[]}
            renderItem={() => null}
            keyExtractor={(_item: never, i: number) => String(i)}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.messageScrollBody}
            ListHeaderComponent={
              <View>
                {/* Guided 1-by-1 Queue Drawer (when active) */}
                {activeQueueGuest && queueIndex !== null && (
                  <View style={styles.queueCard}>
                    <View style={styles.queueTopRow}>
                      <Text style={styles.queueBadge}>
                        PERSONALIZED QUEUE · {queueIndex + 1} OF {targetGuests.length}
                      </Text>
                      <Pressable onPress={() => setQueueIndex(null)} hitSlop={8}>
                        <Text style={styles.queueCloseText}>Done</Text>
                      </Pressable>
                    </View>
                    <Text style={styles.queueGuestName}>{activeQueueGuest.name}</Text>
                    <Text style={styles.queueGuestPhone}>
                      {activeQueueGuest.phoneRaw || 'No number saved'}
                    </Text>
                    <View style={styles.queueActionsRow}>
                      <Pressable
                        onPress={() => handleSendCurrentQueuedGuest('WHATSAPP')}
                        style={[styles.queueBtn, { backgroundColor: '#15803d' }]}
                      >
                        <Text style={styles.queueBtnText}>💬 Send WhatsApp</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => handleSendCurrentQueuedGuest('SMS')}
                        style={[styles.queueBtn, { backgroundColor: '#0f172a' }]}
                      >
                        <Text style={styles.queueBtnText}>📱 Send SMS</Text>
                      </Pressable>
                    </View>
                  </View>
                )}

                {/* Editable Message Template */}
                <View style={styles.labelWithAction}>
                  <Text style={styles.sectionMiniTitle}>
                    CUSTOMIZE INVITATION MESSAGE
                  </Text>
                  <Pressable
                    onPress={() =>
                      setMessageTemplate(getDefaultInviteTemplate(event.occasionType))
                    }
                    hitSlop={8}
                  >
                    <Text style={styles.resetLink}>Reset Template</Text>
                  </Pressable>
                </View>

                <TextInput
                  value={messageTemplate}
                  onChangeText={setMessageTemplate}
                  multiline
                  style={styles.templateEditor}
                />

                {/* Live Preview with Auto Map + RSVP Link */}
                <Text style={styles.sectionMiniTitle}>
                  LIVE MESSAGE PREVIEW (INCLUDES MAP + YES/NO RSVP LINK)
                </Text>
                <View style={styles.previewBubble}>
                  <Text style={styles.previewText}>{sharedPreviewMessage}</Text>
                </View>

                {/* OPTION A: Direct from Phone (Free / Own Carrier & Personal WhatsApp) */}
                <View style={styles.channelSectionCard}>
                  <Text style={styles.channelGroupBadge}>
                    OPTION A · SEND DIRECTLY FROM YOUR PHONE (FREE · NO API NEEDED)
                  </Text>
                  <Text style={styles.channelGroupDesc}>
                    Uses your own mobile SIM carrier or personal WhatsApp so contacts
                    recognize your phone number immediately.
                  </Text>

                  <Pressable
                    onPress={handleSendViaCarrierSms}
                    disabled={busyAction !== null}
                    style={({ pressed }) => [
                      styles.sendOptionBtn,
                      { backgroundColor: '#1b4d3e' },
                      pressed && { opacity: 0.85 },
                    ]}
                  >
                    <Text style={styles.sendOptionTitle}>
                      📱 Send via My Mobile SMS Carrier ({targetGuests.length})
                    </Text>
                    <Text style={styles.sendOptionSub}>
                      Opens your phone's SMS app with selected contacts & message
                      pre-filled
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={handleShareWhatsAppOrGroup}
                    disabled={busyAction !== null}
                    style={({ pressed }) => [
                      styles.sendOptionBtn,
                      { backgroundColor: '#15803d' },
                      pressed && { opacity: 0.85 },
                    ]}
                  >
                    <Text style={styles.sendOptionTitle}>
                      💬 Share via WhatsApp / Family Group
                    </Text>
                    <Text style={styles.sendOptionSub}>
                      Post directly to a WhatsApp group, broadcast list, or chat
                    </Text>
                  </Pressable>

                  {targetGuests.length > 0 && (
                    <Pressable
                      onPress={() => setQueueIndex(0)}
                      style={({ pressed }) => [
                        styles.secondaryQueueBtn,
                        pressed && { opacity: 0.8 },
                      ]}
                    >
                      <Text style={styles.secondaryQueueBtnText}>
                        ✨ Launch 1-by-1 Personalized Queue ({targetGuests.length}{' '}
                        guests with individual RSVP tokens)
                      </Text>
                    </Pressable>
                  )}
                </View>

                {/* OPTION B: 1-Click Cloud API Bulk Dispatch */}
                <View style={styles.channelSectionCard}>
                  <Text style={[styles.channelGroupBadge, { color: '#b45309' }]}>
                    OPTION B · 1-CLICK CLOUD API DISPATCH (AUTOMATED BULK SEND)
                  </Text>
                  <Text style={styles.channelGroupDesc}>
                    Backend dispatches personalized per-guest RSVP links automatically
                    via Twilio SMS or Meta WhatsApp Business API.
                  </Text>

                  <View style={styles.cloudBtnsRow}>
                    <Pressable
                      onPress={() => handleSendViaCloudApi(InviteChannel.CLOUD_SMS)}
                      disabled={busyAction !== null}
                      style={({ pressed }) => [
                        styles.cloudBtn,
                        { backgroundColor: '#0f172a' },
                        pressed && { opacity: 0.85 },
                      ]}
                    >
                      <Text style={styles.cloudBtnTitle}>
                        {busyAction === InviteChannel.CLOUD_SMS
                          ? 'Sending...'
                          : '☁️ Cloud SMS API'}
                      </Text>
                      <Text style={styles.cloudBtnSub}>Twilio / Gateway</Text>
                    </Pressable>

                    <Pressable
                      onPress={() =>
                        handleSendViaCloudApi(InviteChannel.CLOUD_WHATSAPP)
                      }
                      disabled={busyAction !== null}
                      style={({ pressed }) => [
                        styles.cloudBtn,
                        { backgroundColor: '#0e7490' },
                        pressed && { opacity: 0.85 },
                      ]}
                    >
                      <Text style={styles.cloudBtnTitle}>
                        {busyAction === InviteChannel.CLOUD_WHATSAPP
                          ? 'Sending...'
                          : '☁️ WhatsApp API'}
                      </Text>
                      <Text style={styles.cloudBtnSub}>Meta Business</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            }
          />
        )}
      </KeyboardAvoidingView>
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
  backText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1b4d3e',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#111827',
    maxWidth: '72%',
  },
  stepTabs: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  stepTabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
  },
  stepTabBtnActive: {
    backgroundColor: '#1b4d3e',
  },
  stepTabText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#4b5563',
  },
  stepTabTextActive: {
    color: '#ffffff',
  },
  statusBanner: {
    backgroundColor: '#ecfdf5',
    borderBottomWidth: 1,
    borderBottomColor: '#a7f3d0',
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  statusBannerText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#065f46',
  },
  contactsPane: {
    flex: 1,
    padding: 14,
  },
  manualCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    marginBottom: 12,
  },
  sectionMiniTitle: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#4b5563',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  manualRow: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  smallInput: {
    backgroundColor: '#f9fafb',
    borderWidth: 1.5,
    borderColor: '#d1d5db',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: '#111827',
  },
  addSmallBtn: {
    backgroundColor: '#1b4d3e',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  addSmallBtnText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 12.5,
  },
  phoneBookHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  loadContactsBtn: {
    flex: 1,
    backgroundColor: '#f4a261',
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  loadContactsBtnText: {
    color: '#1b4d3e',
    fontWeight: '900',
    fontSize: 13,
  },
  selectAllBtn: {
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#d1d5db',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  selectAllText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1b4d3e',
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#ffffff',
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    marginBottom: 7,
  },
  contactRowSelected: {
    borderColor: '#1b4d3e',
    backgroundColor: '#f0fdf4',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#9ca3af',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#1b4d3e',
    borderColor: '#1b4d3e',
  },
  checkboxMark: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '900',
  },
  contactName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#111827',
  },
  contactPhone: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 1,
  },
  emptyHint: {
    textAlign: 'center',
    color: '#6b7280',
    fontSize: 13,
    marginTop: 24,
  },
  floatingConfirmContactsBtn: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    backgroundColor: '#1b4d3e',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    elevation: 4,
  },
  floatingConfirmContactsText: {
    color: '#ffffff',
    fontWeight: '900',
    fontSize: 14.5,
  },
  messageScrollBody: {
    padding: 16,
    paddingBottom: 48,
  },
  queueCard: {
    backgroundColor: '#fffbeb',
    borderWidth: 2,
    borderColor: '#f59e0b',
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
  },
  queueTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  queueBadge: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#b45309',
  },
  queueCloseText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#92400e',
  },
  queueGuestName: {
    fontSize: 17,
    fontWeight: '900',
    color: '#111827',
    marginTop: 4,
  },
  queueGuestPhone: {
    fontSize: 12.5,
    color: '#6b7280',
    marginBottom: 10,
  },
  queueActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  queueBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 11,
    alignItems: 'center',
  },
  queueBtnText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 13,
  },
  labelWithAction: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resetLink: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f766e',
    marginBottom: 6,
  },
  templateEditor: {
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#d1d5db',
    borderRadius: 14,
    padding: 12,
    minHeight: 135,
    textAlignVertical: 'top',
    fontSize: 13.5,
    color: '#111827',
    lineHeight: 19,
    marginBottom: 14,
  },
  previewBubble: {
    backgroundColor: '#dcfce7',
    borderWidth: 1,
    borderColor: '#86efac',
    borderRadius: 16,
    padding: 13,
    marginBottom: 16,
  },
  previewText: {
    fontSize: 13,
    color: '#14532d',
    lineHeight: 19,
  },
  channelSectionCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    marginBottom: 14,
  },
  channelGroupBadge: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#1b4d3e',
    letterSpacing: 0.4,
  },
  channelGroupDesc: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 3,
    marginBottom: 10,
    lineHeight: 17,
  },
  sendOptionBtn: {
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 8,
  },
  sendOptionTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '900',
  },
  sendOptionSub: {
    color: 'rgba(255,255,255,0.84)',
    fontSize: 11.5,
    marginTop: 2,
  },
  secondaryQueueBtn: {
    backgroundColor: '#f0fdf4',
    borderWidth: 1.5,
    borderColor: '#86efac',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  secondaryQueueBtnText: {
    color: '#166534',
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
  },
  cloudBtnsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  cloudBtn: {
    flex: 1,
    borderRadius: 13,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  cloudBtnTitle: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '900',
  },
  cloudBtnSub: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 11,
    marginTop: 2,
  },
});
