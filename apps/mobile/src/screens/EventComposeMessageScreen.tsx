import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Share,
  TextInput,
  View,
} from 'react-native';
import * as SMS from 'expo-sms';
import {
  Cloud,
  ListChecks,
  MessageSquare,
  RotateCcw,
  Send,
  Smartphone,
  UserPlus,
} from 'lucide-react-native';
import {
  buildEventRsvpUrl,
  CommunityEventItem,
  DispatchInvitesPayload,
  DispatchInvitesResult,
  EventGuestItem,
  getDefaultInviteTemplate,
  InviteChannel,
  renderEventInviteMessage,
} from '@bohra-sphere/shared-types';
import { WEB_BASE_URL } from '../api/eventsApi';
import { AppText } from '../components/ui/AppText';
import { Button } from '../components/ui/Button';
import { SectionLabel, StatusPill } from '../components/ui/Primitives';
import { ScreenHeader } from '../components/ui/ScreenHeader';
import { hapticSelection, hapticSuccess } from '../services/haptics';
import { ICON_SIZE, TOKENS } from '../theme/tokens';

interface Props {
  event: CommunityEventItem;
  selectedGuestIds: string[];
  fromWizard?: boolean;
  onBack: () => void;
  onOpenPickContacts: () => void;
  onOpenDashboard: () => void;
  onDispatchInvites: (
    payload: DispatchInvitesPayload,
  ) => Promise<{ result: DispatchInvitesResult; updatedEvent: CommunityEventItem }>;
}

export const EventComposeMessageScreen: React.FC<Props> = ({
  event,
  selectedGuestIds,
  fromWizard = false,
  onBack,
  onOpenPickContacts,
  onOpenDashboard,
  onDispatchInvites,
}) => {
  const [messageTemplate, setMessageTemplate] = useState(
    event.customMessage || getDefaultInviteTemplate(event.occasionType),
  );
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [queueIndex, setQueueIndex] = useState<number | null>(null);

  useEffect(() => {
    setMessageTemplate(
      event.customMessage || getDefaultInviteTemplate(event.occasionType),
    );
  }, [event.id, event.customMessage, event.occasionType]);

  const targetGuests: EventGuestItem[] = useMemo(() => {
    if (selectedGuestIds.length === 0) return event.guests;
    const idSet = new Set(selectedGuestIds);
    return event.guests.filter((g) => idSet.has(g.id));
  }, [event.guests, selectedGuestIds]);

  const sharedPreviewMessage = useMemo(
    () =>
      renderEventInviteMessage({
        template: messageTemplate,
        occasionType: event.occasionType,
        hostName: event.hostName,
        title: event.title,
        isoDate: event.isoDate,
        startTime: event.startTime,
        endTime: event.endTime,
        venueAddress: event.venueAddress,
        rsvpUrl: event.rsvpUrl,
      }),
    [event, messageTemplate],
  );

  const buildPersonalizedMessage = useCallback(
    (guest: EventGuestItem): string => {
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

  // Mode 1: Direct SIM Carrier SMS
  const handleSendViaCarrierSms = async () => {
    hapticSelection();
    const phones = targetGuests
      .map((g) => g.phoneNormalized || g.phoneRaw)
      .filter((p): p is string => Boolean(p));

    if (phones.length === 0) {
      Alert.alert(
        'No Phone Numbers Selected',
        'Select at least one contact with a mobile number first, or use Share via WhatsApp to post an open RSVP link.',
      );
      return;
    }

    setBusyAction('carrier_sms');
    try {
      const available = Platform.OS !== 'web' && (await SMS.isAvailableAsync());
      if (available) {
        const singleGuest =
          targetGuests.length === 1 ? targetGuests[0] : undefined;
        const smsBody = singleGuest
          ? buildPersonalizedMessage(singleGuest)
          : sharedPreviewMessage;

        const { result } = await SMS.sendSMSAsync(phones, smsBody);
        if (result === 'cancelled') {
          setStatusBanner('SMS composer closed without sending.');
          return;
        }
      } else {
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
      hapticSuccess();
      setStatusBanner(
        `Opened mobile SMS carrier composer for ${phones.length} contact(s).`,
      );
    } catch (err) {
      Alert.alert('Unable to Open SMS App', (err as Error).message);
    } finally {
      setBusyAction(null);
    }
  };

  // Mode 2A: Share via Personal WhatsApp / Group
  const handleShareWhatsApp = async () => {
    hapticSelection();
    setBusyAction('share_wa');
    try {
      const waUrl = `whatsapp://send?text=${encodeURIComponent(sharedPreviewMessage)}`;
      const canOpenWa =
        Platform.OS !== 'web' &&
        (await Linking.canOpenURL(waUrl).catch(() => false));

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
      hapticSuccess();
      setStatusBanner('Shared invitation message with Map and RSVP link.');
    } catch (err) {
      Alert.alert('Share Cancelled', (err as Error).message);
    } finally {
      setBusyAction(null);
    }
  };

  // Mode 2B: Guided 1-by-1 Personalized Queue
  const handleSendQueuedGuest = async (via: 'WHATSAPP' | 'SMS') => {
    if (queueIndex === null || !targetGuests[queueIndex]) return;
    hapticSelection();
    const guest = targetGuests[queueIndex];
    const phoneDigits = (guest.phoneNormalized || guest.phoneRaw || '').replace(
      /\D/g,
      '',
    );
    const personalBody = buildPersonalizedMessage(guest);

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
        hapticSuccess();
        setStatusBanner(
          `Completed personalized invites for all ${targetGuests.length} selected contacts.`,
        );
      }
    } catch (err) {
      Alert.alert('Could Not Open Messaging App', (err as Error).message);
    }
  };

  // Mode 3: Cloud API Dispatch
  const handleSendViaCloudApi = async (
    channel: InviteChannel.CLOUD_SMS | InviteChannel.CLOUD_WHATSAPP,
  ) => {
    hapticSelection();
    if (targetGuests.length === 0) {
      Alert.alert(
        'Select Contacts First',
        'Select at least one recipient before dispatching via Cloud API.',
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
      hapticSuccess();
      setStatusBanner(
        `Dispatched ${result.sentCount}/${result.totalProcessed} personalized invites via ${result.provider}.`,
      );
    } finally {
      setBusyAction(null);
    }
  };

  const activeQueueGuest =
    queueIndex !== null ? targetGuests[queueIndex] || null : null;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 flex-col bg-canvas"
    >
      <ScreenHeader
        title="Compose & Send"
        subtitle={
          fromWizard
            ? `Step 3 of 3 · ${targetGuests.length} recipient(s)`
            : `${targetGuests.length} recipient(s) · ${event.title}`
        }
        onBack={onBack}
        right={
          <Button
            label="Dashboard"
            variant="ghost"
            onPress={onOpenDashboard}
          />
        }
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="px-5 py-4 pb-10 gap-4"
      >
        {statusBanner ? (
          <View className="flex-col gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <AppText weight="medium" className="text-sm text-emerald-800">
              {statusBanner}
            </AppText>
            <Button
              label="Open Event RSVP Dashboard"
              variant="secondary"
              onPress={onOpenDashboard}
            />
          </View>
        ) : null}

        {/* Recipients Summary Row (3 Data Points) */}
        <View className="flex-row items-center gap-3 rounded-xl border border-hairline bg-surface p-4">
          <View className="flex-1 flex-col gap-0.5">
            <AppText weight="medium" className="text-base text-ink">
              Recipients
            </AppText>
            <AppText numeric className="text-sm text-muted">
              {targetGuests.length > 0
                ? `${targetGuests.length} selected from guest list`
                : 'Open shareable RSVP link mode'}
            </AppText>
          </View>
          <Button
            label="Edit List"
            variant="secondary"
            icon={UserPlus}
            onPress={onOpenPickContacts}
          />
        </View>

        {/* Guided 1-by-1 Personalized Queue Card */}
        {activeQueueGuest && queueIndex !== null ? (
          <View className="flex-col gap-3 rounded-xl border border-brand bg-surface p-5">
            <View className="flex-row items-center justify-between">
              <StatusPill
                label={`Guest ${queueIndex + 1} of ${targetGuests.length}`}
                tone="active"
              />
              <Pressable
                onPress={() => setQueueIndex(null)}
                hitSlop={8}
                className="min-h-touch justify-center px-2"
              >
                <AppText weight="medium" className="text-xs text-muted">
                  Close Queue
                </AppText>
              </Pressable>
            </View>

            <View className="flex-col gap-0.5">
              <AppText weight="semibold" className="text-lg text-ink">
                {activeQueueGuest.name}
              </AppText>
              <AppText numeric className="text-sm text-muted">
                {activeQueueGuest.phoneRaw || 'No phone number'}
              </AppText>
            </View>

            <View className="flex-row gap-2.5">
              <Button
                label="Send WhatsApp"
                variant="primary"
                icon={MessageSquare}
                onPress={() => void handleSendQueuedGuest('WHATSAPP')}
                className="flex-1"
              />
              <Button
                label="Send SMS"
                variant="secondary"
                icon={Smartphone}
                onPress={() => void handleSendQueuedGuest('SMS')}
                className="flex-1"
              />
            </View>
          </View>
        ) : null}

        {/* Message Template Editor */}
        <View className="flex-col gap-3 rounded-xl border border-hairline bg-surface p-5">
          <View className="flex-row items-center justify-between">
            <SectionLabel>Invitation Message</SectionLabel>
            <Pressable
              onPress={() => {
                hapticSelection();
                setMessageTemplate(getDefaultInviteTemplate(event.occasionType));
              }}
              hitSlop={8}
              className="min-h-touch flex-row items-center gap-1.5"
            >
              <RotateCcw size={16} color={TOKENS.muted} />
              <AppText weight="medium" className="text-xs text-muted">
                Reset
              </AppText>
            </Pressable>
          </View>

          <TextInput
            value={messageTemplate}
            onChangeText={setMessageTemplate}
            multiline
            textAlignVertical="top"
            placeholderTextColor={TOKENS.placeholder}
            className="min-h-36 rounded-lg border border-hairline bg-canvas p-3.5 font-inter text-sm text-ink leading-relaxed"
          />
        </View>

        {/* Live Rendered Preview */}
        <View className="flex-col gap-2.5 rounded-xl border border-hairline bg-surface p-5">
          <SectionLabel>Rendered Preview (Map & Yes/No RSVP Link)</SectionLabel>
          <View className="rounded-lg border border-hairline bg-canvas p-3.5">
            <AppText className="text-sm text-ink leading-relaxed">
              {sharedPreviewMessage}
            </AppText>
          </View>
        </View>

        {/* Option A: Direct Carrier & Personal WhatsApp */}
        <View className="flex-col gap-3 rounded-xl border border-hairline bg-surface p-5">
          <View className="flex-col gap-1">
            <SectionLabel>Direct From Your Phone (No API Required)</SectionLabel>
            <AppText className="text-sm text-muted leading-relaxed">
              Dispatches through your mobile SIM carrier or personal WhatsApp so
              contacts see your phone number.
            </AppText>
          </View>

          <Button
            label={`Send via Mobile SMS Carrier (${targetGuests.length})`}
            variant="primary"
            icon={Smartphone}
            loading={busyAction === 'carrier_sms'}
            disabled={busyAction !== null}
            onPress={() => void handleSendViaCarrierSms()}
          />

          <Button
            label="Share via WhatsApp or Family Group"
            variant="secondary"
            icon={MessageSquare}
            loading={busyAction === 'share_wa'}
            disabled={busyAction !== null}
            onPress={() => void handleShareWhatsApp()}
          />

          {targetGuests.length > 0 ? (
            <Button
              label={`1-by-1 Personalized Queue (${targetGuests.length})`}
              variant="secondary"
              icon={ListChecks}
              disabled={busyAction !== null}
              onPress={() => {
                hapticSelection();
                setQueueIndex(0);
              }}
            />
          ) : null}
        </View>

        {/* Option B: Cloud API Automated Dispatch */}
        <View className="flex-col gap-3 rounded-xl border border-hairline bg-surface p-5">
          <View className="flex-col gap-1">
            <SectionLabel>Cloud API Bulk Dispatch</SectionLabel>
            <AppText className="text-sm text-muted leading-relaxed">
              Sends individual per-guest RSVP tokens automatically in the background
              via Twilio SMS or Meta WhatsApp Cloud API.
            </AppText>
          </View>

          <View className="flex-row gap-2.5">
            <Button
              label="Cloud SMS API"
              variant="secondary"
              icon={Cloud}
              loading={busyAction === InviteChannel.CLOUD_SMS}
              disabled={busyAction !== null}
              onPress={() => void handleSendViaCloudApi(InviteChannel.CLOUD_SMS)}
              className="flex-1"
            />
            <Button
              label="WhatsApp API"
              variant="secondary"
              icon={Send}
              loading={busyAction === InviteChannel.CLOUD_WHATSAPP}
              disabled={busyAction !== null}
              onPress={() =>
                void handleSendViaCloudApi(InviteChannel.CLOUD_WHATSAPP)
              }
              className="flex-1"
            />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};
