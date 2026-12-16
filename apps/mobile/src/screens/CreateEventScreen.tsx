import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import {
  buildGoogleMapsSearchUrl,
  CommunityEventItem,
  CreateCommunityEventPayload,
  EVENT_OCCASION_META,
  EventOccasionType,
  formatGregorianDisplayDate,
  getTodayIsoDate,
  gregorianToJdn,
  gregorianToMisri,
  jdnToGregorian,
  parseIsoDate,
} from '@bohra-sphere/shared-types';
import { AppText } from '../components/ui/AppText';
import { Button } from '../components/ui/Button';
import { Chip, FormField, SectionLabel } from '../components/ui/Primitives';
import { ScreenHeader } from '../components/ui/ScreenHeader';
import { hapticSelection, hapticSuccess } from '../services/haptics';

interface Props {
  defaultIsoDate?: string;
  onBack: () => void;
  onCreateEvent: (payload: CreateCommunityEventPayload) => Promise<CommunityEventItem>;
  onContinueToContacts: (createdEvent: CommunityEventItem) => void;
}

const OCCASION_OPTIONS: ReadonlyArray<EventOccasionType> = [
  EventOccasionType.DAREES,
  EventOccasionType.MAJLIS,
  EventOccasionType.WEDDING,
  EventOccasionType.MILAD,
  EventOccasionType.URUS,
  EventOccasionType.GATHERING,
];

const QUICK_TIMES = ['12:30 PM', '06:30 PM', '07:30 PM', '08:00 PM', '08:30 PM'] as const;

export const CreateEventScreen: React.FC<Props> = ({
  defaultIsoDate,
  onBack,
  onCreateEvent,
  onContinueToContacts,
}) => {
  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const [occasionType, setOccasionType] = useState<EventOccasionType>(
    EventOccasionType.DAREES,
  );
  const [title, setTitle] = useState('');
  const [hostName, setHostName] = useState('Idrish Bhai');
  const [isoDate, setIsoDate] = useState(defaultIsoDate || todayIso);
  const [startTime, setStartTime] = useState('07:30 PM');
  const [endTime, setEndTime] = useState('');
  const [venueAddress, setVenueAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (defaultIsoDate) {
      setIsoDate(defaultIsoDate);
    }
  }, [defaultIsoDate]);

  const validIso = /^\d{4}-\d{2}-\d{2}$/.test(isoDate) ? isoDate : todayIso;
  const datePreview = useMemo(() => {
    const misri = gregorianToMisri(validIso);
    return {
      gregorian: formatGregorianDisplayDate(validIso),
      hijriEnglish: `${misri.day} ${misri.monthName} ${misri.year}H`,
      hijriArabic: `${misri.arabicDay} ${misri.monthArabicName}`,
    };
  }, [validIso]);

  const stepDateBy = (delta: number) => {
    hapticSelection();
    const parts = parseIsoDate(validIso);
    const nextIso = jdnToGregorian(
      gregorianToJdn(parts.year, parts.month, parts.day) + delta,
    ).isoDate;
    setIsoDate(nextIso);
  };

  const handleSubmit = async () => {
    setErrorText(null);
    if (!title.trim()) {
      setErrorText('Enter an event title.');
      return;
    }
    if (!hostName.trim()) {
      setErrorText('Enter the host name displayed on invitations.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate.trim())) {
      setErrorText('Date must be in YYYY-MM-DD format.');
      return;
    }
    if (!venueAddress.trim()) {
      setErrorText('Enter the venue address so guests receive a Google Maps link.');
      return;
    }

    setSaving(true);
    try {
      const created = await onCreateEvent({
        hostName: hostName.trim(),
        title: title.trim(),
        occasionType,
        isoDate: isoDate.trim(),
        startTime: startTime.trim() || '07:30 PM',
        endTime: endTime.trim() || undefined,
        venueAddress: venueAddress.trim(),
        notes: notes.trim() || undefined,
        syncToCalendar: true,
      });
      hapticSuccess();
      onContinueToContacts(created);
    } catch (err) {
      setErrorText((err as Error).message || 'Could not create event.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 flex-col bg-canvas"
    >
      <ScreenHeader
        title="New Event"
        subtitle="Step 1 of 3 · Details & Venue"
        onBack={onBack}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="px-5 py-4 pb-10 gap-4"
      >
        {errorText ? (
          <View className="rounded-xl border border-red-200 bg-red-50 p-4">
            <AppText weight="medium" className="text-sm text-red-800">
              {errorText}
            </AppText>
          </View>
        ) : null}

        {/* Occasion Type */}
        <View className="flex-col gap-3 rounded-xl border border-hairline bg-surface p-5">
          <SectionLabel>Occasion Type</SectionLabel>
          <View className="flex-row flex-wrap gap-2">
            {OCCASION_OPTIONS.map((type) => (
              <Chip
                key={type}
                label={EVENT_OCCASION_META[type].label}
                active={occasionType === type}
                onPress={() => {
                  hapticSelection();
                  setOccasionType(type);
                }}
              />
            ))}
          </View>
        </View>

        {/* Title & Host */}
        <View className="flex-col gap-4 rounded-xl border border-hairline bg-surface p-5">
          <FormField
            label="Event Title"
            value={title}
            onChangeText={setTitle}
            placeholder={
              occasionType === EventOccasionType.DAREES
                ? 'e.g. Shukrana Theris & Salawaat Jaman'
                : occasionType === EventOccasionType.WEDDING
                  ? 'e.g. Nikah & Walima Reception'
                  : 'e.g. Family Majlis & Gathering'
            }
          />

          <FormField
            label="Hosted By"
            value={hostName}
            onChangeText={setHostName}
            placeholder="e.g. Idrish Bhai & Family"
          />
        </View>

        {/* Date & Time */}
        <View className="flex-col gap-4 rounded-xl border border-hairline bg-surface p-5">
          <FormField
            label="Event Date (YYYY-MM-DD)"
            value={isoDate}
            onChangeText={setIsoDate}
            placeholder="2026-12-12"
            autoCapitalize="none"
          />

          <View className="flex-row gap-2">
            <Pressable
              onPress={() => stepDateBy(-1)}
              className="min-h-touch flex-1 items-center justify-center rounded-lg border border-hairline bg-canvas px-3 active:opacity-80"
            >
              <AppText weight="medium" numeric className="text-xs text-ink">
                -1 Day
              </AppText>
            </Pressable>
            <Pressable
              onPress={() => stepDateBy(1)}
              className="min-h-touch flex-1 items-center justify-center rounded-lg border border-hairline bg-canvas px-3 active:opacity-80"
            >
              <AppText weight="medium" numeric className="text-xs text-ink">
                +1 Day
              </AppText>
            </Pressable>
            <Pressable
              onPress={() => stepDateBy(7)}
              className="min-h-touch flex-1 items-center justify-center rounded-lg border border-hairline bg-canvas px-3 active:opacity-80"
            >
              <AppText weight="medium" numeric className="text-xs text-ink">
                +1 Week
              </AppText>
            </Pressable>
          </View>

          <View className="flex-row items-center justify-between border-t border-hairline pt-3">
            <View className="flex-col gap-0.5">
              <AppText weight="medium" numeric className="text-sm text-ink">
                {datePreview.gregorian}
              </AppText>
              <AppText numeric className="text-xs text-muted">
                {datePreview.hijriEnglish}
              </AppText>
            </View>
            <Text
              className="font-kanz text-xl leading-loose text-ink"
              style={{ writingDirection: 'rtl' }}
            >
              {datePreview.hijriArabic}
            </Text>
          </View>

          <View className="flex-col gap-2 border-t border-hairline pt-3">
            <SectionLabel>Start Time Presets</SectionLabel>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="flex-row gap-2"
            >
              {QUICK_TIMES.map((qt) => (
                <Chip
                  key={qt}
                  label={qt}
                  active={startTime === qt}
                  onPress={() => {
                    hapticSelection();
                    setStartTime(qt);
                  }}
                />
              ))}
            </ScrollView>
          </View>

          <View className="flex-row gap-3">
            <FormField
              label="Start Time"
              value={startTime}
              onChangeText={setStartTime}
              placeholder="07:30 PM"
              className="flex-1"
            />
            <FormField
              label="End Time (Optional)"
              value={endTime}
              onChangeText={setEndTime}
              placeholder="09:30 PM"
              className="flex-1"
            />
          </View>
        </View>

        {/* Venue & Optional Note */}
        <View className="flex-col gap-4 rounded-xl border border-hairline bg-surface p-5">
          <FormField
            label="Venue Address"
            value={venueAddress}
            onChangeText={setVenueAddress}
            placeholder="e.g. Saifee Masjid Hall, Bhendi Bazaar, Mumbai"
            hint={
              venueAddress.trim().length > 2
                ? `Auto Google Maps link: ${buildGoogleMapsSearchUrl(venueAddress)}`
                : 'A Google Maps link will be generated automatically from this address.'
            }
            multiline
          />

          <FormField
            label="Guest Note (Optional)"
            value={notes}
            onChangeText={setNotes}
            placeholder="e.g. Salawaat Jaman follows immediately after Darees."
            multiline
          />
        </View>
      </ScrollView>

      {/* Sticky Footer */}
      <View className="flex-row gap-3 border-t border-hairline bg-surface px-5 py-3">
        <Button
          label="Cancel"
          variant="secondary"
          onPress={onBack}
          className="w-28"
        />
        <Button
          label="Next: Select Contacts"
          variant="primary"
          icon={ArrowRight}
          loading={saving}
          onPress={handleSubmit}
          className="flex-1"
        />
      </View>
    </KeyboardAvoidingView>
  );
};
