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
import { CreateHabitPayload, HabitCategory } from '@bohra-sphere/shared-types';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSave: (payload: CreateHabitPayload) => Promise<void>;
}

const COLOR_SWATCHES = [
  { hex: '#10b981', name: 'Emerald' },
  { hex: '#38bdf8', name: 'Sky' },
  { hex: '#f43f5e', name: 'Coral' },
  { hex: '#f59e0b', name: 'Amber' },
  { hex: '#8b5cf6', name: 'Violet' },
];

const QUICK_PRESETS = [
  {
    icon: '📖',
    title: 'Read Surah Yasin',
    subtitle: 'Daily morning recitation',
    colorHex: '#10b981',
    category: HabitCategory.AMAL,
    targetCount: 1,
    unitLabel: 'session',
  },
  {
    icon: '🤲',
    title: 'Daily Sadaqah',
    subtitle: 'Give charity every morning',
    colorHex: '#f59e0b',
    category: HabitCategory.AMAL,
    targetCount: 1,
    unitLabel: 'time',
  },
  {
    icon: '💧',
    title: 'Drink Water',
    subtitle: '8 glasses a day',
    colorHex: '#38bdf8',
    category: HabitCategory.HEALTH,
    targetCount: 8,
    unitLabel: 'glasses',
  },
  {
    icon: '🏃',
    title: 'Morning Walk',
    subtitle: '30 mins outdoor activity',
    colorHex: '#f43f5e',
    category: HabitCategory.HEALTH,
    targetCount: 1,
    unitLabel: 'walk',
  },
];

// Monday-first labels matching Wireframe 3d519e0b.png: M T W T F S S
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

export const NewHabitModal: React.FC<Props> = ({ visible, onClose, onSave }) => {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [icon, setIcon] = useState('📅');
  const [colorHex, setColorHex] = useState('#10b981');
  const [category, setCategory] = useState<HabitCategory>(HabitCategory.AMAL);

  const [hasGoal, setHasGoal] = useState(true);
  const [goalPeriodIdx, setGoalPeriodIdx] = useState(0);
  const [amountIdx, setAmountIdx] = useState(0);

  const [repeatDays, setRepeatDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [reminders, setReminders] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setTitle('');
      setSubtitle('');
      setIcon('📅');
      setColorHex('#10b981');
      setCategory(HabitCategory.AMAL);
      setHasGoal(true);
      setGoalPeriodIdx(0);
      setAmountIdx(0);
      setRepeatDays([0, 1, 2, 3, 4, 5, 6]);
      setReminders(true);
    }
  }, [visible]);

  const allDaysSelected = repeatDays.length === 7;

  const toggleDay = (dayIdx: number) => {
    setRepeatDays((prev) => {
      if (prev.includes(dayIdx)) {
        return prev.length > 1 ? prev.filter((d) => d !== dayIdx) : prev;
      }
      return [...prev, dayIdx];
    });
  };

  const toggleAllDays = () => {
    setRepeatDays(allDaysSelected ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6]);
  };

  const applyPreset = (p: (typeof QUICK_PRESETS)[number]) => {
    try {
      Haptics.selectionAsync();
    } catch {}
    setTitle(p.title);
    setSubtitle(p.subtitle);
    setIcon(p.icon);
    setColorHex(p.colorHex);
    setCategory(p.category);
    const matchAmt = AMOUNT_OPTIONS.findIndex((a) => a.count === p.targetCount);
    setAmountIdx(matchAmt >= 0 ? matchAmt : 0);
  };

  const handleSave = async () => {
    if (!title.trim() || saving) return;
    setSaving(true);
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {}
    const selectedAmt = AMOUNT_OPTIONS[amountIdx];
    await onSave({
      title: title.trim(),
      subtitle:
        subtitle.trim() ||
        (selectedAmt.count > 1
          ? `${selectedAmt.count} ${selectedAmt.unit} · ${GOAL_PERIODS[goalPeriodIdx]}`
          : `${GOAL_PERIODS[goalPeriodIdx]} habit`),
      icon,
      colorHex,
      category,
      targetCount: hasGoal ? selectedAmt.count : 1,
      unitLabel: selectedAmt.unit,
      goalPeriod: GOAL_PERIODS[goalPeriodIdx],
      repeatDays,
      reminderEnabled: reminders,
      reminderTime: reminders ? '07:00 AM' : undefined,
    });
    setSaving(false);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.screen}
      >
        {/* Header matching Wireframe 3d519e0b.png */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>New habit</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeCircle}>
            <Text style={styles.closeX}>✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Illustrated Calendar Hero Graphic */}
          <View style={styles.heroIllustrationWrap}>
            <View style={[styles.calendarBadge, { borderColor: colorHex }]}>
              <View style={[styles.calendarTopStrip, { backgroundColor: colorHex }]}>
                <View style={styles.ringHook} />
                <View style={styles.ringHook} />
              </View>
              <View style={styles.calendarMiniCells}>
                {[0, 1, 2, 3, 4, 5, 6, 7].map((c) => (
                  <View
                    key={c}
                    style={[
                      styles.miniSquare,
                      c === 6 && { backgroundColor: colorHex, borderColor: colorHex },
                    ]}
                  />
                ))}
              </View>
              <Text style={styles.floatingIcon}>{icon}</Text>
            </View>
          </View>

          {/* Quick Starter Presets */}
          <Text style={styles.smallCap}>QUICK SUGGESTIONS</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.presetsRow}
          >
            {QUICK_PRESETS.map((p) => (
              <TouchableOpacity
                key={p.title}
                onPress={() => applyPreset(p)}
                style={styles.presetChip}
              >
                <Text style={styles.presetChipText}>
                  {p.icon} {p.title}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Name your habit */}
          <Text style={styles.label}>Name your habit</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="e.g., Read Surah Yasin, Drink Water..."
            placeholderTextColor="#9ca3af"
            style={styles.whiteInput}
          />

          {/* Optional note / subtitle */}
          <Text style={styles.label}>Short description (optional)</Text>
          <TextInput
            value={subtitle}
            onChangeText={setSubtitle}
            placeholder="e.g., 15 mins after Fajr"
            placeholderTextColor="#9ca3af"
            style={styles.whiteInput}
          />

          {/* Accent Color Picker */}
          <Text style={styles.label}>Streak & Heatmap Color</Text>
          <View style={styles.swatchesRow}>
            {COLOR_SWATCHES.map((sw) => {
              const active = colorHex === sw.hex;
              return (
                <TouchableOpacity
                  key={sw.hex}
                  onPress={() => setColorHex(sw.hex)}
                  style={[
                    styles.swatchCircle,
                    { backgroundColor: sw.hex },
                    active && styles.swatchCircleActive,
                  ]}
                >
                  {active && <Text style={styles.swatchCheck}>✓</Text>}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Set a goal (Wireframe 3d519e0b.png) */}
          <View style={styles.rowBetween}>
            <Text style={styles.labelInline}>Set a goal</Text>
            <TouchableOpacity
              onPress={() => setHasGoal((v) => !v)}
              style={[styles.squareCheck, hasGoal && styles.squareCheckActive]}
            >
              {hasGoal && <Text style={styles.squareCheckTick}>✓</Text>}
            </TouchableOpacity>
          </View>

          {hasGoal && (
            <View style={styles.twoColRow}>
              <TouchableOpacity
                onPress={() =>
                  setGoalPeriodIdx((i) => (i + 1) % GOAL_PERIODS.length)
                }
                style={styles.selectorBox}
              >
                <Text style={styles.selectorValue}>
                  {GOAL_PERIODS[goalPeriodIdx]}
                </Text>
                <Text style={styles.selectorIcon}>📅</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() =>
                  setAmountIdx((i) => (i + 1) % AMOUNT_OPTIONS.length)
                }
                style={styles.selectorBox}
              >
                <Text style={styles.selectorValue}>
                  {AMOUNT_OPTIONS[amountIdx].label}
                </Text>
                <Text style={styles.selectorIcon}>⌄</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Repeat days (M T W T F S S circles matching Wireframe) */}
          <View style={[styles.rowBetween, { marginTop: 18 }]}>
            <Text style={styles.labelInline}>Repeat days</Text>
            <TouchableOpacity
              onPress={toggleAllDays}
              style={[
                styles.squareCheck,
                allDaysSelected && styles.squareCheckActive,
              ]}
            >
              {allDaysSelected && <Text style={styles.squareCheckTick}>✓</Text>}
            </TouchableOpacity>
          </View>

          <View style={styles.daysRow}>
            {WEEK_DAYS.map((wd, idx) => {
              const selected = repeatDays.includes(wd.dayIndex);
              return (
                <TouchableOpacity
                  key={`${wd.dayIndex}-${idx}`}
                  onPress={() => toggleDay(wd.dayIndex)}
                  style={[styles.dayCircle, selected && styles.dayCircleActive]}
                >
                  <Text
                    style={[
                      styles.dayCircleText,
                      selected && styles.dayCircleTextActive,
                    ]}
                  >
                    {wd.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Get reminders */}
          <View style={[styles.rowBetween, { marginTop: 22, marginBottom: 14 }]}>
            <Text style={styles.labelInline}>Get reminders</Text>
            <Switch
              value={reminders}
              onValueChange={setReminders}
              trackColor={{ false: '#e5e7eb', true: '#fb923c' }}
              thumbColor={reminders ? '#ea580c' : '#ffffff'}
            />
          </View>
        </ScrollView>

        {/* Full-Width Rounded CTA Button */}
        <View style={styles.footer}>
          <TouchableOpacity
            activeOpacity={0.88}
            disabled={!title.trim() || saving}
            onPress={handleSave}
            style={[styles.saveBtn, !title.trim() && styles.saveBtnDisabled]}
          >
            <Text style={styles.saveBtnText}>
              {saving ? 'Saving...' : 'Save Habit'}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#f7f4ef',
    paddingTop: 48,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 22,
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#111827',
  },
  closeCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  closeX: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
  },
  scrollContent: {
    paddingHorizontal: 22,
    paddingBottom: 30,
  },
  heroIllustrationWrap: {
    alignItems: 'center',
    marginVertical: 14,
  },
  calendarBadge: {
    width: 118,
    height: 104,
    backgroundColor: '#ffffff',
    borderRadius: 22,
    borderWidth: 3,
    overflow: 'hidden',
    alignItems: 'center',
  },
  calendarTopStrip: {
    width: '100%',
    height: 28,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  ringHook: {
    width: 8,
    height: 14,
    borderRadius: 4,
    backgroundColor: '#ffffff',
  },
  calendarMiniCells: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingHorizontal: 14,
    paddingTop: 12,
    justifyContent: 'center',
  },
  miniSquare: {
    width: 15,
    height: 15,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#1f2937',
  },
  floatingIcon: {
    position: 'absolute',
    bottom: 4,
    right: 6,
    fontSize: 18,
  },
  smallCap: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#6b7280',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  presetsRow: {
    gap: 8,
    paddingBottom: 8,
  },
  presetChip: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  presetChipText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#1f2937',
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#374151',
    marginTop: 14,
    marginBottom: 8,
  },
  labelInline: {
    fontSize: 15,
    fontWeight: '700',
    color: '#374151',
  },
  whiteInput: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15.5,
    fontWeight: '600',
    color: '#111827',
  },
  swatchesRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  swatchCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchCircleActive: {
    borderWidth: 3,
    borderColor: '#111827',
  },
  swatchCheck: {
    color: '#ffffff',
    fontWeight: '900',
    fontSize: 14,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 10,
  },
  squareCheck: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1.8,
    borderColor: '#6b7280',
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  squareCheckActive: {
    backgroundColor: '#1b4d3e',
    borderColor: '#1b4d3e',
  },
  squareCheckTick: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '900',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 10,
  },
  selectorBox: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectorValue: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#374151',
  },
  selectorIcon: {
    fontSize: 14,
    color: '#6b7280',
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircleActive: {
    backgroundColor: '#262626',
  },
  dayCircleText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#374151',
  },
  dayCircleTextActive: {
    color: '#ffffff',
    fontWeight: '800',
  },
  footer: {
    paddingHorizontal: 22,
    paddingBottom: 28,
    paddingTop: 8,
  },
  saveBtn: {
    backgroundColor: '#f97316',
    borderRadius: 999,
    paddingVertical: 17,
    alignItems: 'center',
    borderBottomWidth: 4,
    borderBottomColor: '#c2410c',
  },
  saveBtnDisabled: {
    backgroundColor: '#d1d5db',
    borderBottomColor: '#9ca3af',
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
});
