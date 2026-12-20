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
import { ArrowLeft, Calendar, Target } from 'lucide-react-native';
import { CreateHabitPayload, HabitCategory } from '@bohra-sphere/shared-types';
import { AppText } from '../components/ui/AppText';
import { cn } from '../components/ui/cn';
import { hapticImpactLight, hapticSelection } from '../services/haptics';
import { ICON_SIZE, TOKENS } from '../theme/tokens';

interface Props {
  onBack: () => void;
  onSave: (payload: CreateHabitPayload) => Promise<void>;
}

const QUICK_PRESETS = [
  {
    icon: 'book',
    title: 'Read Surah Yasin',
    subtitle: 'Daily morning recitation',
    colorHex: '#18181B',
    category: HabitCategory.AMAL,
    targetCount: 1,
    unitLabel: 'session',
  },
  {
    icon: 'heart',
    title: 'Daily Sadaqah',
    subtitle: 'Give charity every morning',
    colorHex: '#18181B',
    category: HabitCategory.AMAL,
    targetCount: 1,
    unitLabel: 'time',
  },
  {
    icon: 'droplet',
    title: 'Drink Water',
    subtitle: '8 glasses a day',
    colorHex: '#18181B',
    category: HabitCategory.HEALTH,
    targetCount: 8,
    unitLabel: 'glasses',
  },
  {
    icon: 'footprints',
    title: 'Morning Walk',
    subtitle: '30 mins outdoor activity',
    colorHex: '#18181B',
    category: HabitCategory.HEALTH,
    targetCount: 1,
    unitLabel: 'walk',
  },
];

const WEEK_DAYS = [
  { dayIndex: 1, label: 'M' },
  { dayIndex: 2, label: 'T' },
  { dayIndex: 3, label: 'W' },
  { dayIndex: 4, label: 'T' },
  { dayIndex: 5, label: 'F' },
  { dayIndex: 6, label: 'S' },
  { dayIndex: 0, label: 'S' },
];

const GOAL_PERIODS = ['Daily', '40 Days', 'Ramadaan', '30 Days'];
const AMOUNT_OPTIONS = [
  { count: 1, unit: 'time', label: '1× Check-off' },
  { count: 2, unit: 'times', label: '2× a day' },
  { count: 5, unit: 'salat', label: '5× Salat' },
  { count: 8, unit: 'glasses', label: '8 glasses' },
  { count: 10, unit: 'pages', label: '10 pages' },
];

export const NewHabitScreen: React.FC<Props> = ({ onBack, onSave }) => {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [icon, setIcon] = useState('check');
  const [category, setCategory] = useState<HabitCategory>(HabitCategory.AMAL);
  const [hasGoal, setHasGoal] = useState(true);
  const [goalPeriodIdx, setGoalPeriodIdx] = useState(0);
  const [amountIdx, setAmountIdx] = useState(0);
  const [repeatDays, setRepeatDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [saving, setSaving] = useState(false);

  const toggleDay = (dayIdx: number) => {
    hapticSelection();
    setRepeatDays((prev) =>
      prev.includes(dayIdx)
        ? prev.filter((d) => d !== dayIdx)
        : [...prev, dayIdx],
    );
  };

  const handleSave = async () => {
    const trimmed = title.trim();
    if (!trimmed || saving) return;
    setSaving(true);
    hapticImpactLight();
    const amount = AMOUNT_OPTIONS[amountIdx];
    try {
      await onSave({
        title: trimmed,
        subtitle: subtitle.trim() || undefined,
        icon,
        colorHex: TOKENS.brand,
        category,
        targetCount: hasGoal ? amount.count : 1,
        unitLabel: hasGoal ? amount.unit : 'time',
        goalPeriod: GOAL_PERIODS[goalPeriodIdx],
        repeatDays: repeatDays.length > 0 ? repeatDays : [0, 1, 2, 3, 4, 5, 6],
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
            New Habit
          </AppText>
          <AppText className="text-xs text-muted">
            Build a daily spiritual or health routine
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
        {/* Quick Presets */}
        <View className="gap-2">
          <AppText className="text-xs font-inter-medium uppercase tracking-wider text-muted">
            Quick Presets
          </AppText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="flex-row gap-2"
          >
            {QUICK_PRESETS.map((preset) => (
              <Pressable
                key={preset.title}
                onPress={() => {
                  hapticSelection();
                  setTitle(preset.title);
                  setSubtitle(preset.subtitle);
                  setIcon(preset.icon);
                  setCategory(preset.category);
                  const idx = AMOUNT_OPTIONS.findIndex(
                    (a) => a.count === preset.targetCount,
                  );
                  if (idx >= 0) setAmountIdx(idx);
                }}
                className="min-h-touch rounded-full bg-surface border border-hairline px-3.5 py-2 items-center justify-center active:opacity-80"
              >
                <AppText className="text-xs font-inter-medium text-ink">
                  {preset.title}
                </AppText>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Title & Subtitle */}
        <View className="rounded-xl bg-surface border border-hairline p-4 gap-3">
          <View className="gap-1">
            <AppText className="text-xs font-inter-medium uppercase tracking-wider text-muted">
              Habit Name
            </AppText>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="e.g. Fajr Namaaz on time"
              placeholderTextColor={TOKENS.muted}
              className="text-base font-inter-medium text-ink py-1"
              autoFocus
            />
          </View>

          <View className="h-px bg-hairline" />

          <View className="gap-1">
            <AppText className="text-xs font-inter-medium uppercase tracking-wider text-muted">
              Subtitle (optional)
            </AppText>
            <TextInput
              value={subtitle}
              onChangeText={setSubtitle}
              placeholder="e.g. Before sunrise"
              placeholderTextColor={TOKENS.muted}
              className="text-sm text-ink py-1"
            />
          </View>
        </View>

        {/* Category */}
        <View className="rounded-xl bg-surface border border-hairline p-4 gap-3">
          <AppText className="text-xs font-inter-medium uppercase tracking-wider text-muted">
            Category
          </AppText>
          <View className="flex-row gap-2">
            {(
              [
                { key: HabitCategory.AMAL, label: 'Deeni & Amal' },
                { key: HabitCategory.HEALTH, label: 'Health & Daily' },
              ] as const
            ).map((opt) => {
              const active = category === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => {
                    hapticSelection();
                    setCategory(opt.key);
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

        {/* Goal & Target */}
        <View className="rounded-xl bg-surface border border-hairline p-4 gap-3">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Target size={16} color={TOKENS.muted} />
              <AppText className="text-sm font-inter-medium text-ink">
                Daily Target Goal
              </AppText>
            </View>
            <Switch
              value={hasGoal}
              onValueChange={setHasGoal}
              trackColor={{ false: TOKENS.hairline, true: TOKENS.brand }}
              thumbColor={TOKENS.surface}
            />
          </View>

          {hasGoal && (
            <View className="gap-3 pt-1">
              <View className="flex-row flex-wrap gap-2">
                {GOAL_PERIODS.map((period, idx) => {
                  const active = goalPeriodIdx === idx;
                  return (
                    <Pressable
                      key={period}
                      onPress={() => {
                        hapticSelection();
                        setGoalPeriodIdx(idx);
                      }}
                      className={cn(
                        'rounded-full px-3 py-1.5 border active:opacity-80',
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
                        {period}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>

              <View className="flex-row flex-wrap gap-2">
                {AMOUNT_OPTIONS.map((opt, idx) => {
                  const active = amountIdx === idx;
                  return (
                    <Pressable
                      key={opt.label}
                      onPress={() => {
                        hapticSelection();
                        setAmountIdx(idx);
                      }}
                      className={cn(
                        'rounded-full px-3 py-1.5 border active:opacity-80',
                        active
                          ? 'bg-brand border-brand'
                          : 'bg-canvas border-hairline',
                      )}
                    >
                      <AppText
                        className={cn(
                          'text-xs font-inter-medium tabular-nums',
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
          )}
        </View>

        {/* Repeat Days */}
        <View className="rounded-xl bg-surface border border-hairline p-4 gap-3">
          <View className="flex-row items-center gap-1.5">
            <Calendar size={14} color={TOKENS.muted} />
            <AppText className="text-xs font-inter-medium uppercase tracking-wider text-muted">
              Repeat Days
            </AppText>
          </View>
          <View className="flex-row justify-between gap-1.5">
            {WEEK_DAYS.map((d) => {
              const active = repeatDays.includes(d.dayIndex);
              return (
                <Pressable
                  key={d.dayIndex}
                  onPress={() => toggleDay(d.dayIndex)}
                  className={cn(
                    'flex-1 min-h-touch rounded-xl border items-center justify-center active:opacity-80',
                    active
                      ? 'bg-brand border-brand'
                      : 'bg-canvas border-hairline',
                  )}
                >
                  <AppText
                    className={cn(
                      'text-xs font-inter-semibold',
                      active ? 'text-white' : 'text-ink',
                    )}
                  >
                    {d.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};
