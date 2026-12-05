import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { PrayerTimeSlot, SalatName } from '@bohra-sphere/shared-types';

interface Props {
  slots: PrayerTimeSlot[];
  completedNames: Record<string, boolean>;
  onToggleComplete: (name: SalatName) => void;
  cityLabel?: string;
}

const SALAT_ICONS: Record<SalatName, string> = {
  [SalatName.SIHORI]: '🌙',
  [SalatName.FAJR]: '🌅',
  [SalatName.SUNRISE]: '☀️',
  [SalatName.ZOHR]: '🌤️',
  [SalatName.ASR]: '⛅',
  [SalatName.MAGHRIB]: '🌇',
  [SalatName.ISHA]: '🌌',
  [SalatName.NISF_AL_LAYL]: '✨',
};

export const SalatHorizontalBar: React.FC<Props> = ({
  slots,
  completedNames,
  onToggleComplete,
  cityLabel = 'Mumbai · Fatemi',
}) => {
  return (
    <View style={styles.wrapper}>
      <View style={styles.topRow}>
        <Text style={styles.caption}>🕌 NAMAAZ TIMINGS ({cityLabel.toUpperCase()})</Text>
        <Text style={styles.hint}>Tap card to log</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {slots.map((slot) => {
          const isDone = !!completedNames[slot.name];
          const [clock, period] = slot.time12h.split(' ');
          return (
            <TouchableOpacity
              key={slot.name}
              activeOpacity={0.8}
              onPress={() => {
                try {
                  Haptics.selectionAsync();
                } catch {}
                onToggleComplete(slot.name);
              }}
              style={[
                styles.card,
                slot.isCurrent && styles.cardCurrent,
                isDone && styles.cardDone,
              ]}
            >
              <Text style={styles.clockText}>{clock}</Text>
              <Text style={styles.periodText}>{period}</Text>
              <Text style={styles.iconText}>
                {isDone ? '✅' : SALAT_ICONS[slot.name] || '🕌'}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.nameText, slot.isCurrent && styles.nameTextCurrent]}
              >
                {slot.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: '#1b4d3e',
    borderRadius: 18,
    paddingVertical: 10,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    marginBottom: 8,
  },
  caption: {
    color: '#d8f3dc',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  hint: {
    color: '#95d5b2',
    fontSize: 10,
    fontWeight: '600',
  },
  scrollContent: {
    paddingHorizontal: 10,
    gap: 8,
  },
  card: {
    width: 74,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
  },
  cardCurrent: {
    backgroundColor: '#2d6a4f',
    borderColor: '#f4a261',
    borderWidth: 1.5,
  },
  cardDone: {
    backgroundColor: 'rgba(82, 183, 136, 0.28)',
    borderColor: '#74c69d',
  },
  clockText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  periodText: {
    color: '#b7e4c7',
    fontSize: 9,
    fontWeight: '700',
    marginBottom: 4,
  },
  iconText: {
    fontSize: 16,
    marginVertical: 3,
  },
  nameText: {
    color: '#d8f3dc',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
  nameTextCurrent: {
    color: '#f4a261',
    fontWeight: '800',
  },
});
