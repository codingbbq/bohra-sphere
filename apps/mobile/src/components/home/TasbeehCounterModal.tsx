import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';

export interface TasbeehPreset {
  id: string;
  title: string;
  subtitle: string;
  arabic: string;
  goal: number;
  occasion: 'Daily' | 'Muharram' | 'Ramadan' | 'Friday';
}

export const STARTER_TASBEEH_PRESETS: TasbeehPreset[] = [
  {
    id: 'salawat',
    title: 'Durood / Salawat',
    subtitle: 'O Allah, bless Muhammad & Aale Muhammad · recited daily',
    arabic: 'اللّهُمّ صَلّ عَلَى مُحَمّدٍ وَآلِ مُحَمّدٍ',
    goal: 500,
    occasion: 'Daily',
  },
  {
    id: 'subhanallah',
    title: 'Subhanallah',
    subtitle: 'Glory be to God · recited daily',
    arabic: 'سُبْحَانَ اللَّهِ',
    goal: 100,
    occasion: 'Daily',
  },
  {
    id: 'astaghfirullah',
    title: 'Astaghfirullah',
    subtitle: 'Seeking forgiveness · daily',
    arabic: 'أَسْتَغْفِرُ اللَّهَ',
    goal: 100,
    occasion: 'Daily',
  },
  {
    id: 'ya-hussain',
    title: 'Ya Hussain',
    subtitle: 'Muharram · remembrance of Imam Hussain AS',
    arabic: 'يَا حُسَيْنُ',
    goal: 128,
    occasion: 'Muharram',
  },
];

interface Props {
  visible: boolean;
  onClose: () => void;
  activeTasbeeh: TasbeehPreset;
  presets?: TasbeehPreset[];
  onSelectTasbeeh: (preset: TasbeehPreset) => void;
  currentCount: number;
  onTapCount: () => void;
  onResetCount: () => void;
  streakDays: number;
}

const HEATMAP_CELLS = [1, 2, 3, 1, 4, 3, 2, 3, 4, 1, 3, 4];

export const TasbeehCounterModal: React.FC<Props> = ({
  visible,
  onClose,
  activeTasbeeh,
  presets = STARTER_TASBEEH_PRESETS,
  onSelectTasbeeh,
  currentCount,
  onTapCount,
  onResetCount,
  streakDays,
}) => {
  const [showLibrary, setShowLibrary] = useState(false);
  const progressPct = Math.min(100, Math.round((currentCount / activeTasbeeh.goal) * 100));
  const featuredPick = presets[0] ?? STARTER_TASBEEH_PRESETS[0];

  const handleTap = () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}
    onTapCount();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        {/* Top Bar */}
        <View style={styles.topRow}>
          <TouchableOpacity
            onPress={() => (showLibrary ? setShowLibrary(false) : onClose())}
            style={styles.iconBtn}
          >
            <Text style={styles.iconBtnText}>←</Text>
          </TouchableOpacity>

          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>
              {showLibrary ? 'Tasbeeh Library' : activeTasbeeh.title}
            </Text>
            {!showLibrary && (
              <Text style={styles.headerSub} numberOfLines={1}>
                {activeTasbeeh.subtitle}
              </Text>
            )}
          </View>

          {!showLibrary && (
            <TouchableOpacity onPress={onResetCount} style={styles.resetPill}>
              <Text style={styles.resetPillText}>Reset</Text>
            </TouchableOpacity>
          )}
        </View>

        {showLibrary ? (
          <ScrollView contentContainerStyle={styles.libraryScroll}>
            {/* Today's Pick Banner matching Admin Featured Tasbeeh */}
            <Text style={styles.sectionLabel}>Today's pick</Text>
            <TouchableOpacity
              onPress={() => {
                onSelectTasbeeh(featuredPick);
                setShowLibrary(false);
              }}
              style={styles.pickCard}
            >
              <Text style={styles.pickTitle}>{featuredPick.title}</Text>
              <Text style={styles.pickSub} numberOfLines={2}>
                {featuredPick.subtitle}
              </Text>
              <View style={styles.pickBottomRow}>
                <Text style={styles.pickMeta}>
                  {featuredPick.occasion} · {featuredPick.goal}×
                </Text>
                <Text style={styles.pickCta}>Set as current ›</Text>
              </View>
            </TouchableOpacity>

            <Text style={styles.sectionLabel}>All tasbeeh</Text>
            {presets.map((p) => {
              const isCurrent = p.id === activeTasbeeh.id;
              return (
                <TouchableOpacity
                  key={p.id}
                  onPress={() => {
                    onSelectTasbeeh(p);
                    setShowLibrary(false);
                  }}
                  style={[styles.libItem, isCurrent && styles.libItemCurrent]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.libItemTitle}>{p.title}</Text>
                    <Text style={styles.libItemMeta}>
                      {p.occasion} · {p.goal}× · ~2 min
                    </Text>
                  </View>
                  {isCurrent && (
                    <View style={styles.currentBadge}>
                      <Text style={styles.currentBadgeText}>Current</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : (
          <View style={styles.counterBody}>
            {/* Arabic Verse */}
            <Text style={styles.arabicText}>{activeTasbeeh.arabic}</Text>

            {/* Minimal Number & Thin Progress Bar (matching Wireframe 2b843ee9.png) */}
            <View style={styles.countSection}>
              <Text style={styles.bigNumber}>{currentCount}</Text>
              <Text style={styles.ofGoalText}>of {activeTasbeeh.goal}</Text>

              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
              </View>
            </View>

            {/* Chunky 3D Dark-Green TAP Button */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleTap}
              style={styles.tapButton}
            >
              <Text style={styles.tapButtonText}>TAP</Text>
            </TouchableOpacity>

            {/* Mini Streak Heatmap Card */}
            <View style={styles.streakBarCard}>
              <View style={styles.heatmapRow}>
                {HEATMAP_CELLS.map((lvl, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.heatCell,
                      lvl === 1 && { backgroundColor: '#e6f4ea' },
                      lvl === 2 && { backgroundColor: '#95d5b2' },
                      lvl === 3 && { backgroundColor: '#52b788' },
                      lvl === 4 && { backgroundColor: '#1b4d3e' },
                    ]}
                  />
                ))}
              </View>
              <Text style={styles.streakLabel}>🔥 {streakDays}-day streak</Text>
            </View>

            {/* Switch Tasbeeh Link */}
            <TouchableOpacity
              onPress={() => setShowLibrary(true)}
              style={styles.switchBtn}
            >
              <Text style={styles.switchBtnText}>Switch tasbeeh ›</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f7f4',
    paddingTop: 48,
    paddingHorizontal: 20,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnText: {
    fontSize: 19,
    fontWeight: '800',
    color: '#1b4d3e',
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: '#1b4d3e',
  },
  headerSub: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  resetPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
  },
  resetPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6b7280',
  },
  counterBody: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 40,
  },
  arabicText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1b4d3e',
    textAlign: 'center',
    lineHeight: 40,
    marginBottom: 18,
  },
  countSection: {
    alignItems: 'center',
    width: '100%',
    marginBottom: 28,
  },
  bigNumber: {
    fontSize: 68,
    fontWeight: '900',
    color: '#1b4d3e',
    lineHeight: 74,
  },
  ofGoalText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6b7280',
    marginTop: 4,
    marginBottom: 18,
  },
  progressTrack: {
    width: '78%',
    height: 8,
    borderRadius: 4,
    backgroundColor: '#d1d5db',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#1b4d3e',
    borderRadius: 4,
  },
  tapButton: {
    width: '100%',
    backgroundColor: '#235d44',
    paddingVertical: 24,
    borderRadius: 20,
    alignItems: 'center',
    borderBottomWidth: 6,
    borderBottomColor: '#143829',
    marginBottom: 22,
  },
  tapButtonText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  streakBarCard: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heatmapRow: {
    flexDirection: 'row',
    gap: 4,
  },
  heatCell: {
    width: 11,
    height: 11,
    borderRadius: 3,
    backgroundColor: '#e5e7eb',
  },
  streakLabel: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#4b5563',
  },
  switchBtn: {
    marginTop: 20,
    padding: 8,
  },
  switchBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#2d6a4f',
  },
  libraryScroll: {
    paddingBottom: 40,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#6b7280',
    marginBottom: 8,
    marginTop: 6,
  },
  pickCard: {
    backgroundColor: '#fff9ed',
    borderRadius: 18,
    padding: 16,
    borderWidth: 2,
    borderColor: '#f59e0b',
    marginBottom: 18,
  },
  pickTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#78350f',
  },
  pickSub: {
    fontSize: 12.5,
    color: '#92400e',
    marginTop: 3,
    marginBottom: 12,
  },
  pickBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pickMeta: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400e',
  },
  pickCta: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#92400e',
  },
  libItem: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  libItemCurrent: {
    borderColor: '#1b4d3e',
  },
  libItemTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#111827',
  },
  libItemMeta: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 3,
  },
  currentBadge: {
    backgroundColor: '#d8f3dc',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  currentBadgeText: {
    color: '#1b4d3e',
    fontSize: 11,
    fontWeight: '800',
  },
});
