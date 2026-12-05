import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  buildGoogleMapsSearchUrl,
  CreateCommunityEventPayload,
  EVENT_OCCASION_META,
  EventOccasionType,
  formatGregorianDisplayDate,
  formatHijriDisplayDate,
  getTodayIsoDate,
  gregorianToJdn,
  jdnToGregorian,
  parseIsoDate,
} from '@bohra-sphere/shared-types';

interface Props {
  visible: boolean;
  defaultIsoDate?: string;
  onClose: () => void;
  onCreate: (payload: CreateCommunityEventPayload) => Promise<void>;
}

const OCCASION_OPTIONS: EventOccasionType[] = [
  EventOccasionType.DAREES,
  EventOccasionType.MAJLIS,
  EventOccasionType.WEDDING,
  EventOccasionType.MILAD,
  EventOccasionType.URUS,
  EventOccasionType.GATHERING,
];

const QUICK_TIMES = ['12:30 PM', '06:30 PM', '07:30 PM', '08:00 PM', '08:30 PM'] as const;

function safeHapticSelection(): void {
  try {
    Haptics.selectionAsync();
  } catch {
    // Simulator / web fallback
  }
}

export const CreateCommunityEventModal: React.FC<Props> = ({
  visible,
  defaultIsoDate,
  onClose,
  onCreate,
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
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (visible && defaultIsoDate) {
      setIsoDate(defaultIsoDate);
    }
  }, [visible, defaultIsoDate]);

  const datePreview = useMemo(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
      return null;
    }
    try {
      return {
        gregorian: formatGregorianDisplayDate(isoDate),
        hijri: formatHijriDisplayDate(isoDate),
      };
    } catch {
      return null;
    }
  }, [isoDate]);

  const stepDateByDays = (delta: number) => {
    safeHapticSelection();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
      setIsoDate(todayIso);
      return;
    }
    const p = parseIsoDate(isoDate);
    const nextIso = jdnToGregorian(
      gregorianToJdn(p.year, p.month, p.day) + delta,
    ).isoDate;
    setIsoDate(nextIso);
  };

  const handleSave = async () => {
    setErrorText(null);
    if (!title.trim()) {
      setErrorText('Please enter an event title (e.g. Shukrana Darees or Nikah Ceremony).');
      return;
    }
    if (!hostName.trim()) {
      setErrorText('Please enter the host name shown on invitations.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
      setErrorText('Date must be in YYYY-MM-DD format.');
      return;
    }
    if (!venueAddress.trim()) {
      setErrorText('Please enter the venue address so guests get a Google Maps link.');
      return;
    }

    setIsSaving(true);
    try {
      await onCreate({
        hostName: hostName.trim(),
        title: title.trim(),
        occasionType,
        isoDate,
        startTime: startTime.trim() || '07:30 PM',
        endTime: endTime.trim() || undefined,
        venueAddress: venueAddress.trim(),
        notes: notes.trim() || undefined,
        syncToCalendar: true,
      });

      setTitle('');
      setVenueAddress('');
      setNotes('');
      setEndTime('');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.header}>
          <Pressable
            onPress={onClose}
            hitSlop={10}
            style={({ pressed }) => [styles.cancelBtn, pressed && { opacity: 0.6 }]}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
          <Text style={styles.headerTitle}>Host an Event</Text>
          <Pressable
            onPress={handleSave}
            disabled={isSaving}
            hitSlop={10}
            style={({ pressed }) => [
              styles.savePill,
              (pressed || isSaving) && { opacity: 0.7 },
            ]}
          >
            <Text style={styles.savePillText}>
              {isSaving ? 'Creating...' : 'Create ›'}
            </Text>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollBody}
          keyboardShouldPersistTaps="handled"
        >
          {errorText && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{errorText}</Text>
            </View>
          )}

          {/* 1. Occasion Type */}
          <Text style={styles.fieldLabel}>OCCASION TYPE</Text>
          <View style={styles.occasionGrid}>
            {OCCASION_OPTIONS.map((type) => {
              const meta = EVENT_OCCASION_META[type];
              const active = occasionType === type;
              return (
                <Pressable
                  key={type}
                  onPress={() => {
                    safeHapticSelection();
                    setOccasionType(type);
                  }}
                  style={({ pressed }) => [
                    styles.occasionChip,
                    active && {
                      borderColor: meta.colorHex,
                      backgroundColor: meta.accentBg,
                    },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Text style={styles.occasionEmoji}>{meta.icon}</Text>
                  <Text
                    style={[
                      styles.occasionLabel,
                      active && { color: meta.colorHex, fontWeight: '900' },
                    ]}
                  >
                    {meta.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* 2. Event Title & Host Name */}
          <Text style={styles.fieldLabel}>EVENT TITLE *</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder={
              occasionType === EventOccasionType.DAREES
                ? 'e.g. Shukrana Theris & Salawaat Jaman'
                : occasionType === EventOccasionType.WEDDING
                  ? 'e.g. Shadi & Walima Reception'
                  : 'e.g. Family Majlis & Gathering'
            }
            placeholderTextColor="#9ca3af"
            style={styles.input}
          />

          <Text style={styles.fieldLabel}>HOSTED BY *</Text>
          <TextInput
            value={hostName}
            onChangeText={setHostName}
            placeholder="e.g. Idrish Bhai & Family"
            placeholderTextColor="#9ca3af"
            style={styles.input}
          />

          {/* 3. Dual Misri + Gregorian Date */}
          <Text style={styles.fieldLabel}>EVENT DATE (AUTO-SYNCED WITH MISRI HIJRI)</Text>
          <View style={styles.dateRow}>
            <Pressable
              onPress={() => stepDateByDays(-1)}
              hitSlop={8}
              style={styles.dateStepBtn}
            >
              <Text style={styles.dateStepBtnText}>−1d</Text>
            </Pressable>
            <TextInput
              value={isoDate}
              onChangeText={setIsoDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#9ca3af"
              style={[styles.input, { flex: 1, marginBottom: 0, textAlign: 'center' }]}
            />
            <Pressable
              onPress={() => stepDateByDays(1)}
              hitSlop={8}
              style={styles.dateStepBtn}
            >
              <Text style={styles.dateStepBtnText}>+1d</Text>
            </Pressable>
            <Pressable
              onPress={() => stepDateByDays(7)}
              hitSlop={8}
              style={styles.dateStepBtn}
            >
              <Text style={styles.dateStepBtnText}>+1w</Text>
            </Pressable>
          </View>

          {datePreview && (
            <View style={styles.dualDatePreview}>
              <Text style={styles.dualDateGreg}>{datePreview.gregorian}</Text>
              <Text style={styles.dualDateHijri}>🌙 {datePreview.hijri}</Text>
            </View>
          )}

          {/* 4. Time */}
          <Text style={styles.fieldLabel}>START TIME & OPTIONAL END TIME</Text>
          <View style={styles.quickTimesRow}>
            {QUICK_TIMES.map((qt) => {
              const selected = startTime === qt;
              return (
                <Pressable
                  key={qt}
                  onPress={() => {
                    safeHapticSelection();
                    setStartTime(qt);
                  }}
                  style={[styles.timeChip, selected && styles.timeChipActive]}
                >
                  <Text
                    style={[
                      styles.timeChipText,
                      selected && styles.timeChipTextActive,
                    ]}
                  >
                    {qt}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.twoColRow}>
            <TextInput
              value={startTime}
              onChangeText={setStartTime}
              placeholder="Start (e.g. 07:30 PM)"
              placeholderTextColor="#9ca3af"
              style={[styles.input, { flex: 1 }]}
            />
            <TextInput
              value={endTime}
              onChangeText={setEndTime}
              placeholder="End (optional)"
              placeholderTextColor="#9ca3af"
              style={[styles.input, { flex: 1 }]}
            />
          </View>

          {/* 5. Venue Address -> Auto Google Maps Link */}
          <Text style={styles.fieldLabel}>VENUE ADDRESS (AUTO-GENERATES GOOGLE MAP) *</Text>
          <TextInput
            value={venueAddress}
            onChangeText={setVenueAddress}
            placeholder="e.g. Saifee Masjid Hall, Bhendi Bazaar, Mumbai"
            placeholderTextColor="#9ca3af"
            multiline
            style={[styles.input, { minHeight: 68, textAlignVertical: 'top' }]}
          />
          {venueAddress.trim().length > 2 && (
            <Text style={styles.mapPreviewHint} numberOfLines={1}>
              🗺️ Auto Map Link: {buildGoogleMapsSearchUrl(venueAddress)}
            </Text>
          )}

          {/* 6. Optional Notes */}
          <Text style={styles.fieldLabel}>OPTIONAL NOTE FOR GUESTS</Text>
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="e.g. Salawaat Jaman follows immediately after Darees."
            placeholderTextColor="#9ca3af"
            multiline
            style={[styles.input, { minHeight: 68, textAlignVertical: 'top' }]}
          />

          <Pressable
            onPress={handleSave}
            disabled={isSaving}
            style={({ pressed }) => [
              styles.primarySubmitBtn,
              (pressed || isSaving) && { opacity: 0.85 },
            ]}
          >
            <Text style={styles.primarySubmitText}>
              {isSaving
                ? 'Creating Event...'
                : 'Create Event & Compose Invite Message ›'}
            </Text>
          </Pressable>
        </ScrollView>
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
    borderBottomWidth: 1.5,
    borderBottomColor: '#e5e7eb',
    backgroundColor: '#ffffff',
  },
  cancelBtn: {
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6b7280',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#1b4d3e',
  },
  savePill: {
    backgroundColor: '#1b4d3e',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  savePillText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 13,
  },
  scrollBody: {
    padding: 16,
    paddingBottom: 48,
  },
  errorBanner: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  errorText: {
    color: '#b91c1c',
    fontSize: 13,
    fontWeight: '700',
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#4b5563',
    letterSpacing: 0.6,
    marginTop: 12,
    marginBottom: 6,
  },
  occasionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 4,
  },
  occasionChip: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  occasionEmoji: {
    fontSize: 18,
  },
  occasionLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#1f2937',
    flexShrink: 1,
  },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#d1d5db',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14.5,
    color: '#111827',
    marginBottom: 4,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateStepBtn: {
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#d1d5db',
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 11,
  },
  dateStepBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#1b4d3e',
  },
  dualDatePreview: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ecfdf5',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginTop: 6,
  },
  dualDateGreg: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#065f46',
  },
  dualDateHijri: {
    fontSize: 12,
    fontWeight: '700',
    color: '#047857',
  },
  quickTimesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  timeChip: {
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  timeChipActive: {
    backgroundColor: '#1b4d3e',
    borderColor: '#1b4d3e',
  },
  timeChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#374151',
  },
  timeChipTextActive: {
    color: '#ffffff',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 10,
  },
  mapPreviewHint: {
    fontSize: 11.5,
    color: '#0f766e',
    fontWeight: '600',
    marginTop: 3,
  },
  primarySubmitBtn: {
    backgroundColor: '#1b4d3e',
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 20,
  },
  primarySubmitText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '900',
  },
});
