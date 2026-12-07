import React from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { PublicQaiyaamOverview } from '@bohra-sphere/shared-types';

interface Props {
  visible: boolean;
  onClose: () => void;
  qaiyaam?: PublicQaiyaamOverview;
}

const NOOR_TRAIL_ENTRIES = [
  {
    city: 'Karachi, Pakistan',
    dates: '3 Nov – 18 Nov 2026 · Milad Mehfil',
  },
  {
    city: 'Colombo, Sri Lanka',
    dates: '19 Oct – 1 Nov 2026 · Community visit',
  },
  {
    city: 'Dar es Salaam, Tanzania',
    dates: '28 Sep – 17 Oct 2026 · Waaz Mubarak programme',
  },
  {
    city: 'Surat, India',
    dates: '5 Sep – 26 Sep 2026 · Aljamea-tus-Saifiyah',
  },
];

export const NoorTrailModal: React.FC<Props> = ({ visible, onClose, qaiyaam }) => {
  const currentLocationLabel = qaiyaam
    ? `${qaiyaam.current.currentCity}, ${qaiyaam.current.country}`
    : 'Mumbai, India';
  const currentSubtitleLabel = qaiyaam
    ? `Since ${qaiyaam.current.arrivedIsoDate}${
        qaiyaam.current.programSubtitle ? ` · ${qaiyaam.current.programSubtitle}` : ''
      }`
    : 'Since Sat, 28 Nov 2026 · Saifee Masjid Waaz Mubarak programme';

  const trailEntries =
    qaiyaam && qaiyaam.trail.length > 0
      ? qaiyaam.trail.map((t) => ({
          city: `${t.city}, ${t.country}`,
          dates: `${t.arrivedIsoDate}${t.programSubtitle ? ` · ${t.programSubtitle}` : ''}`,
        }))
      : NOOR_TRAIL_ENTRIES;

  const uniqueCountries = qaiyaam
    ? new Set([qaiyaam.current.country, ...qaiyaam.trail.map((t) => t.country)]).size
    : 4;
  const totalStops = qaiyaam ? 1 + qaiyaam.trail.length : 9;
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={onClose} style={styles.backBtn}>
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
          <View>
            <Text style={styles.title}>Noor Trail</Text>
            <Text style={styles.subtitle}>Aqa Moula TUS · last 30 entries</Text>
          </View>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          <Text style={styles.summaryLine}>
            {totalStops} cities across {uniqueCountries} {uniqueCountries === 1 ? 'country' : 'countries'} recorded
          </Text>

          {/* Progress Dots Strip */}
          <View style={styles.dotsTrack}>
            {[0, 1, 2, 3].map((i) => (
              <React.Fragment key={i}>
                <View style={styles.pastDot} />
                <View style={[styles.connector, i === 3 && styles.connectorActive]} />
              </React.Fragment>
            ))}
            <View style={styles.activeDot} />
          </View>

          {/* Current Location Highlight Card */}
          <View style={styles.currentCard}>
            <View style={styles.currentBadgeRow}>
              <View style={styles.amberDot} />
              <Text style={styles.currentLabel}>Current location</Text>
            </View>
            <Text style={styles.currentCity}>{currentLocationLabel}</Text>
            <Text style={styles.currentSub}>{currentSubtitleLabel}</Text>
          </View>

          {/* Chronological Trail */}
          <View style={styles.timelineWrap}>
            {trailEntries.map((entry, idx) => (
              <View key={idx} style={styles.timelineItem}>
                <View style={styles.timelineAxis}>
                  <View style={styles.timelineCircle} />
                  {idx < trailEntries.length - 1 && <View style={styles.timelineLine} />}
                </View>
                <View style={styles.timelineBody}>
                  <Text style={styles.entryCity}>{entry.city}</Text>
                  <Text style={styles.entryDates}>{entry.dates}</Text>
                </View>
                <Text style={styles.flagIcon}>⚑</Text>
              </View>
            ))}
          </View>

          <Text style={styles.recordsNote}>Starter preview · Verified by Dawat Admin</Text>

          <TouchableOpacity onPress={onClose} style={styles.suggestBtn}>
            <Text style={styles.suggestBtnText}>Suggest an update</Text>
          </TouchableOpacity>
          <Text style={styles.reviewCaption}>Reviewed by two admins before publishing</Text>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fafaf9',
    paddingTop: 48,
    paddingHorizontal: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 18,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1b4d3e',
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    color: '#1b4d3e',
  },
  subtitle: {
    fontSize: 12.5,
    color: '#6b7280',
    marginTop: 1,
  },
  scroll: {
    paddingBottom: 40,
  },
  summaryLine: {
    fontSize: 13,
    color: '#6b7280',
    fontWeight: '600',
    marginBottom: 12,
  },
  dotsTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  pastDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#d6d3d1',
  },
  connector: {
    width: 28,
    height: 2,
    backgroundColor: '#e7e5e4',
    marginHorizontal: 4,
  },
  connectorActive: {
    backgroundColor: '#f59e0b',
  },
  activeDot: {
    width: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: '#f59e0b',
    borderWidth: 2.5,
    borderColor: '#92400e',
  },
  currentCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 18,
    borderWidth: 2,
    borderColor: '#f59e0b',
    marginBottom: 22,
  },
  currentBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 6,
  },
  amberDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#f59e0b',
  },
  currentLabel: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#b45309',
  },
  currentCity: {
    fontSize: 21,
    fontWeight: '900',
    color: '#111827',
  },
  currentSub: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 4,
    lineHeight: 19,
  },
  timelineWrap: {
    paddingLeft: 4,
    marginBottom: 22,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  timelineAxis: {
    alignItems: 'center',
    marginRight: 14,
  },
  timelineCircle: {
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#a8a29e',
    backgroundColor: '#fafaf9',
    marginTop: 4,
  },
  timelineLine: {
    width: 2,
    height: 46,
    backgroundColor: '#e7e5e4',
    marginVertical: 2,
  },
  timelineBody: {
    flex: 1,
    paddingBottom: 20,
  },
  entryCity: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#111827',
  },
  entryDates: {
    fontSize: 12.5,
    color: '#6b7280',
    marginTop: 2,
  },
  flagIcon: {
    fontSize: 14,
    color: '#a8a29e',
    paddingTop: 2,
  },
  recordsNote: {
    textAlign: 'center',
    fontSize: 12.5,
    color: '#a8a29e',
    marginBottom: 16,
  },
  suggestBtn: {
    borderWidth: 2,
    borderColor: '#1b4d3e',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  suggestBtnText: {
    color: '#1b4d3e',
    fontSize: 15,
    fontWeight: '800',
  },
  reviewCaption: {
    textAlign: 'center',
    fontSize: 11.5,
    color: '#9ca3af',
    marginTop: 8,
  },
});
