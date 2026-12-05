import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  CalendarAnchorType,
  CalendarEventTag,
  CalendarRecurrence,
  CreateCalendarEventPayload,
  GREGORIAN_MONTHS,
  gregorianToMisri,
  parseIsoDate,
} from '@bohra-sphere/shared-types';

interface Props {
  visible: boolean;
  selectedIsoDate: string;
  onClose: () => void;
  onSubmit: (payload: CreateCalendarEventPayload) => Promise<void>;
}

const TAG_OPTIONS: Array<{
  tag: CalendarEventTag;
  label: string;
  bg: string;
  text: string;
  defaultAnchor: CalendarAnchorType;
}> = [
  {
    tag: CalendarEventTag.WARAS,
    label: '🌙 Waras',
    bg: '#fef3c7',
    text: '#b45309',
    defaultAnchor: CalendarAnchorType.MISRI,
  },
  {
    tag: CalendarEventTag.BIRTHDAY,
    label: '🎂 Birthday',
    bg: '#dbeafe',
    text: '#1d4ed8',
    defaultAnchor: CalendarAnchorType.BOTH,
  },
  {
    tag: CalendarEventTag.ANNIVERSARY,
    label: '💍 Anniversary',
    bg: '#ede9fe',
    text: '#6d28d9',
    defaultAnchor: CalendarAnchorType.BOTH,
  },
  {
    tag: CalendarEventTag.MAJLIS,
    label: '🕌 Darees / Majlis',
    bg: '#d8f3dc',
    text: '#1b4d3e',
    defaultAnchor: CalendarAnchorType.MISRI,
  },
  {
    tag: CalendarEventTag.CUSTOM,
    label: '📌 Custom',
    bg: '#f3f4f6',
    text: '#374151',
    defaultAnchor: CalendarAnchorType.GREGORIAN,
  },
];

export const CreateEventModal: React.FC<Props> = ({
  visible,
  selectedIsoDate,
  onClose,
  onSubmit,
}) => {
  const [title, setTitle] = useState('');
  const [tag, setTag] = useState<CalendarEventTag>(CalendarEventTag.WARAS);
  const [anchor, setAnchor] = useState<CalendarAnchorType>(CalendarAnchorType.MISRI);
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [isAllDay, setIsAllDay] = useState(true);
  const [startTime, setStartTime] = useState('07:00 PM');
  const [endTime, setEndTime] = useState('08:30 PM');
  const [repeatYearly, setRepeatYearly] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setTitle('');
      setLocation('');
      setNotes('');
      setTag(CalendarEventTag.WARAS);
      setAnchor(CalendarAnchorType.MISRI);
      setIsAllDay(true);
      setRepeatYearly(true);
    }
  }, [visible]);

  const misri = gregorianToMisri(selectedIsoDate);
  const gParts = parseIsoDate(selectedIsoDate);
  const gMonthName = GREGORIAN_MONTHS[gParts.month - 1]?.shortName ?? '';

  const handleTagSelect = (opt: (typeof TAG_OPTIONS)[number]) => {
    setTag(opt.tag);
    setAnchor(opt.defaultAnchor);
    if (opt.tag === CalendarEventTag.MAJLIS) {
      setIsAllDay(false);
      setRepeatYearly(false);
    } else {
      setRepeatYearly(true);
    }
  };

  const handleSave = async () => {
    if (!title.trim() || saving) return;
    setSaving(true);
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {}
    await onSubmit({
      title: title.trim(),
      location: location.trim() || undefined,
      notes: notes.trim() || undefined,
      isoDate: selectedIsoDate,
      isAllDay,
      startTime: isAllDay ? undefined : startTime.trim(),
      endTime: isAllDay ? undefined : endTime.trim(),
      tag,
      anchor,
      recurrence: repeatYearly ? CalendarRecurrence.YEARLY : CalendarRecurrence.NONE,
    });
    setSaving(false);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.sheetHeader}>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
            <Text style={styles.sheetTitle}>New Event</Text>
            <View style={{ width: 32 }} />
          </View>

          {/* Dual Date Banner */}
          <View style={styles.dateBanner}>
            <Text style={styles.dateBannerMisri}>
              {misri.arabicDay} · {misri.day} {misri.monthName} {misri.year}H
            </Text>
            <Text style={styles.dateBannerGreg}>
              {gParts.day} {gMonthName} {gParts.year} (Gregorian)
            </Text>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={styles.formScroll}>
            {/* Event Title (Reference #3 large bold headline input) */}
            <Text style={styles.fieldLabel}>Event Title</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="e.g., Dadajee Waras, Zainab Birthday..."
              placeholderTextColor="#9ca3af"
              style={styles.titleInput}
            />

            {/* Choose a Tag (Reference #3 pastel pills) */}
            <Text style={styles.fieldLabel}>Choose a Tag</Text>
            <View style={styles.tagsWrap}>
              {TAG_OPTIONS.map((opt) => {
                const selected = tag === opt.tag;
                return (
                  <TouchableOpacity
                    key={opt.tag}
                    onPress={() => handleTagSelect(opt)}
                    style={[
                      styles.tagPill,
                      { backgroundColor: opt.bg },
                      selected && { borderColor: opt.text, borderWidth: 2 },
                    ]}
                  >
                    <Text style={[styles.tagPillText, { color: opt.text }]}>{opt.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Calendar Anchor (Misri vs Gregorian vs Auto-Both) */}
            <Text style={styles.fieldLabel}>Track On Which Calendar?</Text>
            <View style={styles.anchorRow}>
              {(
                [
                  { key: CalendarAnchorType.MISRI, label: 'Misri Hijri' },
                  { key: CalendarAnchorType.GREGORIAN, label: 'Gregorian' },
                  { key: CalendarAnchorType.BOTH, label: 'Both (Auto Waras)' },
                ] as const
              ).map((a) => (
                <TouchableOpacity
                  key={a.key}
                  onPress={() => setAnchor(a.key)}
                  style={[styles.anchorBtn, anchor === a.key && styles.anchorBtnActive]}
                >
                  <Text
                    style={[styles.anchorBtnText, anchor === a.key && styles.anchorBtnTextActive]}
                  >
                    {a.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Location */}
            <Text style={styles.fieldLabel}>Location</Text>
            <TextInput
              value={location}
              onChangeText={setLocation}
              placeholder="e.g., Saifee Masjid, Mumbai"
              placeholderTextColor="#9ca3af"
              style={styles.textInput}
            />

            {/* All Day & Start / End Time (Reference #3) */}
            <View style={styles.toggleRow}>
              <View>
                <Text style={styles.toggleTitle}>All-Day Event</Text>
                <Text style={styles.toggleSub}>Turn off to specify Start & End time</Text>
              </View>
              <Switch
                value={isAllDay}
                onValueChange={setIsAllDay}
                trackColor={{ false: '#d1d5db', true: '#52b788' }}
                thumbColor={isAllDay ? '#1b4d3e' : '#f9fafb'}
              />
            </View>

            {!isAllDay && (
              <View style={styles.timeRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Start Time</Text>
                  <TextInput
                    value={startTime}
                    onChangeText={setStartTime}
                    placeholder="07:00 PM"
                    style={styles.textInput}
                  />
                </View>
                <View style={{ width: 12 }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>End Time</Text>
                  <TextInput
                    value={endTime}
                    onChangeText={setEndTime}
                    placeholder="08:30 PM"
                    style={styles.textInput}
                  />
                </View>
              </View>
            )}

            {/* Repeat Yearly Toggle (Reference #3) */}
            <View style={styles.toggleRow}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.toggleTitle}>Repeat Every Year</Text>
                <Text style={styles.toggleSub}>
                  {anchor === CalendarAnchorType.BOTH
                    ? `Reminds on ${misri.day} ${misri.monthShortName} (Waras) & ${gParts.day} ${gMonthName}`
                    : anchor === CalendarAnchorType.MISRI
                      ? `Repeats every ${misri.day} ${misri.monthName}`
                      : `Repeats every ${gParts.day} ${gMonthName}`}
                </Text>
              </View>
              <Switch
                value={repeatYearly}
                onValueChange={setRepeatYearly}
                trackColor={{ false: '#d1d5db', true: '#52b788' }}
                thumbColor={repeatYearly ? '#1b4d3e' : '#f9fafb'}
              />
            </View>

            {/* Optional Notes */}
            <Text style={styles.fieldLabel}>Notes (Optional)</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Add dua, sadaqah, or family notes..."
              placeholderTextColor="#9ca3af"
              multiline
              style={[styles.textInput, { minHeight: 64, textAlignVertical: 'top' }]}
            />
          </ScrollView>

          {/* 3D Duolingo-Style Primary CTA Button */}
          <TouchableOpacity
            activeOpacity={0.85}
            disabled={!title.trim() || saving}
            onPress={handleSave}
            style={[styles.createBtn, !title.trim() && styles.createBtnDisabled]}
          >
            <Text style={styles.createBtnText}>
              {saving ? 'SAVING...' : 'CREATE EVENT'}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 28,
    maxHeight: '90%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#374151',
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#1b4d3e',
  },
  dateBanner: {
    backgroundColor: '#f0faf4',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: '#b7e4c7',
    marginBottom: 12,
  },
  dateBannerMisri: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1b4d3e',
  },
  dateBannerGreg: {
    fontSize: 11.5,
    color: '#2d6a4f',
    fontWeight: '600',
    marginTop: 2,
  },
  formScroll: {
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#6b7280',
    marginTop: 10,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  titleInput: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
    borderBottomWidth: 2,
    borderBottomColor: '#e5e7eb',
    paddingVertical: 8,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  tagPillText: {
    fontSize: 12,
    fontWeight: '800',
  },
  anchorRow: {
    flexDirection: 'row',
    gap: 6,
  },
  anchorBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
  },
  anchorBtnActive: {
    backgroundColor: '#1b4d3e',
    borderColor: '#1b4d3e',
  },
  anchorBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#374151',
  },
  anchorBtnTextActive: {
    color: '#ffffff',
    fontWeight: '800',
  },
  textInput: {
    backgroundColor: '#f9fafb',
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingVertical: 6,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#111827',
  },
  toggleSub: {
    fontSize: 11.5,
    color: '#6b7280',
    marginTop: 2,
  },
  timeRow: {
    flexDirection: 'row',
    marginTop: 4,
  },
  createBtn: {
    backgroundColor: '#2d6a4f',
    paddingVertical: 15,
    borderRadius: 16,
    alignItems: 'center',
    borderBottomWidth: 5,
    borderBottomColor: '#1b4d3e',
  },
  createBtnDisabled: {
    backgroundColor: '#9ca3af',
    borderBottomColor: '#6b7280',
  },
  createBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
});
