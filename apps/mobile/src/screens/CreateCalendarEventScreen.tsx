import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  TextInput,
  View,
} from 'react-native';
import { ArrowLeft, Calendar, Clock, MapPin, Repeat } from 'lucide-react-native';
import {
  CalendarAnchorType,
  CalendarEventTag,
  CalendarRecurrence,
  CreateCalendarEventPayload,
  GREGORIAN_MONTHS,
  gregorianToMisri,
  parseIsoDate,
} from '@bohra-sphere/shared-types';
import { AppText } from '../components/ui/AppText';
import { cn } from '../components/ui/cn';
import { hapticImpactLight, hapticSelection } from '../services/haptics';
import { ICON_SIZE, TOKENS } from '../theme/tokens';

interface Props {
  selectedIsoDate: string;
  onBack: () => void;
  onSubmit: (payload: CreateCalendarEventPayload) => Promise<void>;
}

const TAG_OPTIONS: Array<{
  tag: CalendarEventTag;
  label: string;
  defaultAnchor: CalendarAnchorType;
}> = [
  {
    tag: CalendarEventTag.WARAS,
    label: 'Waras',
    defaultAnchor: CalendarAnchorType.MISRI,
  },
  {
    tag: CalendarEventTag.BIRTHDAY,
    label: 'Birthday',
    defaultAnchor: CalendarAnchorType.BOTH,
  },
  {
    tag: CalendarEventTag.ANNIVERSARY,
    label: 'Anniversary',
    defaultAnchor: CalendarAnchorType.BOTH,
  },
  {
    tag: CalendarEventTag.MAJLIS,
    label: 'Darees / Majlis',
    defaultAnchor: CalendarAnchorType.MISRI,
  },
  {
    tag: CalendarEventTag.CUSTOM,
    label: 'Custom',
    defaultAnchor: CalendarAnchorType.GREGORIAN,
  },
];

const ANCHOR_OPTIONS: Array<{
  key: CalendarAnchorType;
  label: string;
}> = [
  { key: CalendarAnchorType.MISRI, label: 'Misri' },
  { key: CalendarAnchorType.GREGORIAN, label: 'Gregorian' },
  { key: CalendarAnchorType.BOTH, label: 'Both' },
];

export const CreateCalendarEventScreen: React.FC<Props> = ({
  selectedIsoDate,
  onBack,
  onSubmit,
}) => {
  const [title, setTitle] = useState('');
  const [tag, setTag] = useState<CalendarEventTag>(CalendarEventTag.WARAS);
  const [anchor, setAnchor] = useState<CalendarAnchorType>(
    CalendarAnchorType.MISRI,
  );
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [isAllDay, setIsAllDay] = useState(true);
  const [startTime, setStartTime] = useState('07:00 PM');
  const [endTime, setEndTime] = useState('08:30 PM');
  const [repeatYearly, setRepeatYearly] = useState(true);
  const [saving, setSaving] = useState(false);

  const misri = gregorianToMisri(selectedIsoDate);
  const greg = parseIsoDate(selectedIsoDate);
  const gregLabel = `${greg.day} ${GREGORIAN_MONTHS[greg.month - 1]?.name ?? ''} ${greg.year}`;
  const misriLabel = `${misri.day} ${misri.monthName} ${misri.year}H`;

  const handleSave = async () => {
    const trimmed = title.trim();
    if (!trimmed || saving) return;
    setSaving(true);
    hapticImpactLight();
    try {
      await onSubmit({
        title: trimmed,
        tag,
        anchor,
        isoDate: selectedIsoDate,
        isAllDay,
        startTime: isAllDay ? undefined : startTime.trim() || undefined,
        endTime: isAllDay ? undefined : endTime.trim() || undefined,
        location: location.trim() || undefined,
        notes: notes.trim() || undefined,
        recurrence: repeatYearly
          ? CalendarRecurrence.YEARLY
          : CalendarRecurrence.NONE,
      });
      onBack();
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-canvas"
    >
      {/* Top Header */}
      <View className="flex-row items-center justify-between px-5 pt-3 pb-3 gap-3">
        <Pressable
          onPress={onBack}
          hitSlop={8}
          className="min-h-touch min-w-touch rounded-full bg-surface border border-hairline items-center justify-center active:opacity-75"
        >
          <ArrowLeft size={ICON_SIZE} color={TOKENS.ink} />
        </Pressable>

        <View className="flex-1">
          <AppText className="text-lg font-inter-semibold tracking-tight text-ink">
            New Event
          </AppText>
          <AppText className="text-xs text-muted tabular-nums" numberOfLines={1}>
            {misriLabel} · {gregLabel}
          </AppText>
        </View>

        <Pressable
          onPress={handleSave}
          disabled={!title.trim() || saving}
          className={cn(
            'min-h-touch rounded-full px-4 py-2 items-center justify-center active:opacity-80',
            !title.trim() || saving ? 'bg-slate-200' : 'bg-brand',
          )}
        >
          <AppText
            className={cn(
              'text-xs font-inter-semibold',
              !title.trim() || saving ? 'text-muted' : 'text-white',
            )}
          >
            {saving ? 'Saving...' : 'Save'}
          </AppText>
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="px-5 pb-10 gap-4"
      >
        {/* Title Input */}
        <View className="rounded-xl bg-surface border border-hairline p-4 gap-2">
          <AppText className="text-xs font-inter-medium uppercase tracking-wider text-muted">
            Event Title
          </AppText>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Marhum Dawoodbhai Waras"
            placeholderTextColor={TOKENS.muted}
            className="text-base font-inter-medium text-ink py-1"
            autoFocus
          />
        </View>

        {/* Category Chips */}
        <View className="rounded-xl bg-surface border border-hairline p-4 gap-3">
          <AppText className="text-xs font-inter-medium uppercase tracking-wider text-muted">
            Category
          </AppText>
          <View className="flex-row flex-wrap gap-2">
            {TAG_OPTIONS.map((opt) => {
              const active = tag === opt.tag;
              return (
                <Pressable
                  key={opt.tag}
                  onPress={() => {
                    hapticSelection();
                    setTag(opt.tag);
                    setAnchor(opt.defaultAnchor);
                  }}
                  className={cn(
                    'rounded-full px-3.5 py-2 border active:opacity-80',
                    active
                      ? 'bg-brand border-brand'
                      : 'bg-canvas border-hairline',
                  )}
                >
                  <AppText
                    className={cn(
                      'text-xs font-inter-medium',
                      active ? 'text-white' : 'text-ink',
                    )}
                  >
                    {opt.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Calendar Anchor */}
        <View className="rounded-xl bg-surface border border-hairline p-4 gap-3">
          <View className="flex-row items-center gap-1.5">
            <Calendar size={14} color={TOKENS.muted} />
            <AppText className="text-xs font-inter-medium uppercase tracking-wider text-muted">
              Track On Calendar
            </AppText>
          </View>
          <View className="flex-row gap-2">
            {ANCHOR_OPTIONS.map((opt) => {
              const active = anchor === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => {
                    hapticSelection();
                    setAnchor(opt.key);
                  }}
                  className={cn(
                    'flex-1 min-h-touch rounded-xl border items-center justify-center active:opacity-80',
                    active
                      ? 'bg-brand border-brand'
                      : 'bg-canvas border-hairline',
                  )}
                >
                  <AppText
                    className={cn(
                      'text-xs font-inter-medium',
                      active ? 'text-white' : 'text-ink',
                    )}
                  >
                    {opt.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* All Day & Time */}
        <View className="rounded-xl bg-surface border border-hairline p-4 gap-3">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Clock size={16} color={TOKENS.muted} />
              <AppText className="text-sm font-inter-medium text-ink">
                All-day event
              </AppText>
            </View>
            <Switch
              value={isAllDay}
              onValueChange={setIsAllDay}
              trackColor={{ false: TOKENS.hairline, true: TOKENS.brand }}
              thumbColor={TOKENS.surface}
            />
          </View>

          {!isAllDay && (
            <View className="flex-row gap-3 pt-1">
              <View className="flex-1 rounded-lg bg-canvas border border-hairline px-3 py-2 gap-1">
                <AppText className="text-xs text-muted">Start</AppText>
                <TextInput
                  value={startTime}
                  onChangeText={setStartTime}
                  placeholder="07:00 PM"
                  placeholderTextColor={TOKENS.muted}
                  className="text-sm font-inter-medium text-ink"
                />
              </View>
              <View className="flex-1 rounded-lg bg-canvas border border-hairline px-3 py-2 gap-1">
                <AppText className="text-xs text-muted">End</AppText>
                <TextInput
                  value={endTime}
                  onChangeText={setEndTime}
                  placeholder="08:30 PM"
                  placeholderTextColor={TOKENS.muted}
                  className="text-sm font-inter-medium text-ink"
                />
              </View>
            </View>
          )}

          <View className="h-px bg-hairline" />

          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Repeat size={16} color={TOKENS.muted} />
              <AppText className="text-sm font-inter-medium text-ink">
                Repeat every year
              </AppText>
            </View>
            <Switch
              value={repeatYearly}
              onValueChange={setRepeatYearly}
              trackColor={{ false: TOKENS.hairline, true: TOKENS.brand }}
              thumbColor={TOKENS.surface}
            />
          </View>
        </View>

        {/* Location & Notes */}
        <View className="rounded-xl bg-surface border border-hairline p-4 gap-3">
          <View className="flex-row items-center gap-2">
            <MapPin size={16} color={TOKENS.muted} />
            <TextInput
              value={location}
              onChangeText={setLocation}
              placeholder="Location (optional)"
              placeholderTextColor={TOKENS.muted}
              className="flex-1 text-sm text-ink py-1"
            />
          </View>

          <View className="h-px bg-hairline" />

          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Notes (optional)"
            placeholderTextColor={TOKENS.muted}
            multiline
            numberOfLines={3}
            className="text-sm text-ink min-h-20"
            style={{ textAlignVertical: 'top' }}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};
