import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { CheckCircle2 } from 'lucide-react-native';
import {
  CreateZiyaratVisitPayload,
  getTodayIsoDate,
  gregorianToJdn,
  gregorianToMisri,
  jdnToGregorian,
  parseIsoDate,
  ZiyaratSite,
} from '@bohra-sphere/shared-types';
import { AppText } from '../components/ui/AppText';
import { Button } from '../components/ui/Button';
import { Chip, FormField, SectionLabel, StatusPill } from '../components/ui/Primitives';
import { ScreenHeader } from '../components/ui/ScreenHeader';
import { hapticSelection, hapticSuccess } from '../services/haptics';

interface Props {
  site: ZiyaratSite;
  onBack: () => void;
  onSubmitVisit: (payload: CreateZiyaratVisitPayload) => Promise<void>;
}

const COMPANION_PRESETS = ['With Family', 'Solo', 'Jamaat Group', 'Safar Group'] as const;

export const ZiyaratLogVisitScreen: React.FC<Props> = ({
  site,
  onBack,
  onSubmitVisit,
}) => {
  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const [visitedIsoDate, setVisitedIsoDate] = useState(todayIso);
  const [accompaniedBy, setAccompaniedBy] = useState('With Family');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const validIso = /^\d{4}-\d{2}-\d{2}$/.test(visitedIsoDate)
    ? visitedIsoDate
    : todayIso;
  const misriPreview = useMemo(() => gregorianToMisri(validIso), [validIso]);

  const stepDateBy = (delta: number) => {
    hapticSelection();
    const parts = parseIsoDate(validIso);
    const nextIso = jdnToGregorian(
      gregorianToJdn(parts.year, parts.month, parts.day) + delta,
    ).isoDate;
    setVisitedIsoDate(nextIso);
  };

  const handleSave = async () => {
    setErrorText(null);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(visitedIsoDate.trim())) {
      setErrorText('Enter the visit date in YYYY-MM-DD format.');
      return;
    }

    setSaving(true);
    try {
      await onSubmitVisit({
        siteId: site.id,
        siteSlug: site.slug,
        visitedIsoDate: visitedIsoDate.trim(),
        accompaniedBy: accompaniedBy.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      hapticSuccess();
      onBack();
    } catch (err) {
      setErrorText((err as Error).message || 'Unable to save visit right now.');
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
        title="Log Visit"
        subtitle={site.name}
        onBack={onBack}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="px-5 py-4 pb-10 gap-4"
      >
        {/* Sanctuary Summary (3 Data Points) */}
        <View className="flex-row items-center gap-3 rounded-xl border border-hairline bg-surface p-4">
          <View className="flex-1 flex-col gap-0.5">
            <AppText weight="medium" className="text-base text-ink" numberOfLines={1}>
              {site.name}
            </AppText>
            <AppText className="text-sm text-muted" numberOfLines={1}>
              {site.city}, {site.country}
            </AppText>
          </View>
          <StatusPill label={`+${site.noorPointsReward} NP`} tone="active" />
        </View>

        {errorText ? (
          <View className="rounded-xl border border-red-200 bg-red-50 p-4">
            <AppText weight="medium" className="text-sm text-red-800">
              {errorText}
            </AppText>
          </View>
        ) : null}

        {/* Visit Date Card */}
        <View className="flex-col gap-3 rounded-xl border border-hairline bg-surface p-5">
          <FormField
            label="Date of Visit (YYYY-MM-DD)"
            value={visitedIsoDate}
            onChangeText={setVisitedIsoDate}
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
              onPress={() => {
                hapticSelection();
                setVisitedIsoDate(todayIso);
              }}
              className="min-h-touch flex-1 items-center justify-center rounded-lg border border-hairline bg-canvas px-3 active:opacity-80"
            >
              <AppText weight="medium" className="text-xs text-ink">
                Today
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
          </View>

          <View className="flex-row items-center justify-between border-t border-hairline pt-3">
            <AppText numeric className="text-sm text-muted">
              {misriPreview.day} {misriPreview.monthName} {misriPreview.year}H
            </AppText>
            <Text
              className="font-kanz text-xl leading-loose text-ink"
              style={{ writingDirection: 'rtl' }}
            >
              {misriPreview.arabicDay} {misriPreview.monthArabicName}
            </Text>
          </View>
        </View>

        {/* Accompanied By */}
        <View className="flex-col gap-3 rounded-xl border border-hairline bg-surface p-5">
          <SectionLabel>Accompanied By</SectionLabel>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="flex-row gap-2"
          >
            {COMPANION_PRESETS.map((preset) => (
              <Chip
                key={preset}
                label={preset}
                active={accompaniedBy === preset}
                onPress={() => {
                  hapticSelection();
                  setAccompaniedBy(preset);
                }}
              />
            ))}
          </ScrollView>

          <FormField
            label="Custom Group or Family Note"
            value={accompaniedBy}
            onChangeText={setAccompaniedBy}
            placeholder="e.g. With Family"
          />
        </View>

        {/* Personal Reflection */}
        <View className="flex-col gap-3 rounded-xl border border-hairline bg-surface p-5">
          <FormField
            label="Personal Reflection (Private)"
            value={notes}
            onChangeText={setNotes}
            placeholder="Record a brief memory or dua from this visit..."
            multiline
          />
        </View>
      </ScrollView>

      {/* Bottom Action Bar */}
      <View className="flex-row gap-3 border-t border-hairline bg-surface px-5 py-3">
        <Button
          label="Cancel"
          variant="secondary"
          onPress={onBack}
          className="flex-1"
        />
        <Button
          label="Confirm Visit"
          variant="primary"
          icon={CheckCircle2}
          loading={saving}
          onPress={handleSave}
          className="flex-1"
        />
      </View>
    </KeyboardAvoidingView>
  );
};
