import React, { useMemo, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  CreateZiyaratVisitPayload,
  getTodayIsoDate,
  getUpcomingZiyaratUrusList,
  gregorianToMisri,
  ZiyaratSite,
  ZiyaratVisitLog,
} from '@bohra-sphere/shared-types';

interface Props {
  visible: boolean;
  site: ZiyaratSite | null;
  visitsForSite: ZiyaratVisitLog[];
  isWishlisted: boolean;
  onToggleWishlist: (siteId: string) => void;
  onClose: () => void;
  onLogVisit: (payload: CreateZiyaratVisitPayload) => Promise<void>;
}

export const ZiyaratDetailModal: React.FC<Props> = ({
  visible,
  site,
  visitsForSite,
  isWishlisted,
  onToggleWishlist,
  onClose,
  onLogVisit,
}) => {
  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const [showStampForm, setShowStampForm] = useState(false);
  const [visitedDate, setVisitedDate] = useState(todayIso);
  const [accompaniedBy, setAccompaniedBy] = useState('With Family');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [imageError, setImageError] = useState(false);

  if (!site) return null;

  const urusCountdown = getUpcomingZiyaratUrusList([site], 1, todayIso)[0];
  const isVisited = visitsForSite.length > 0;
  const previewMisri = gregorianToMisri(
    /^\d{4}-\d{2}-\d{2}$/.test(visitedDate) ? visitedDate : todayIso,
  );

  const handleOpenDirections = () => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${site.latitude},${site.longitude}`;
    Linking.openURL(url).catch(() => {});
  };

  const handleConfirmStamp = async () => {
    if (saving) return;
    setSaving(true);
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {}
    const safeIso = /^\d{4}-\d{2}-\d{2}$/.test(visitedDate) ? visitedDate : todayIso;
    await onLogVisit({
      siteId: site.id,
      siteSlug: site.slug,
      visitedIsoDate: safeIso,
      accompaniedBy: accompaniedBy.trim() || undefined,
      notes: notes.trim() || undefined,
    });
    setSaving(false);
    setNotes('');
    setShowStampForm(false);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Full-Bleed Airbnb Hero Header */}
          <View style={[styles.heroBox, { backgroundColor: site.accentColor }]}>
            {!imageError && site.heroImages[0] ? (
              <Image
                source={{ uri: site.heroImages[0] }}
                style={styles.heroImage}
                onError={() => setImageError(true)}
              />
            ) : (
              <View style={styles.heroFallbackCenter}>
                <Text style={styles.heroFallbackDome}>🕌</Text>
              </View>
            )}

            {/* Floating Top Navigation Buttons (Airbnb style) */}
            <View style={styles.floatingNavRow}>
              <TouchableOpacity onPress={onClose} style={styles.floatingCircleBtn}>
                <Text style={styles.floatingBtnIcon}>←</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => onToggleWishlist(site.id)}
                style={styles.floatingCircleBtn}
              >
                <Text style={styles.floatingBtnIcon}>
                  {isWishlisted ? '❤️' : '🤍'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Visited Stamp Pill Overlay */}
            {isVisited && (
              <View style={styles.heroStampedPill}>
                <Text style={styles.heroStampedText}>
                  ✓ SAFAR PASSPORT STAMPED ({visitsForSite.length}×)
                </Text>
              </View>
            )}
          </View>

          {/* Editorial Content Container */}
          <View style={styles.bodyPadding}>
            {/* Title & Location */}
            <Text style={styles.siteTitle}>{site.name}</Text>
            <Text style={styles.siteSubtitle}>{site.subtitle}</Text>
            <Text style={styles.locationLine}>
              📍 {site.city}, {site.stateOrProvince}, {site.country}
            </Text>

            <View style={styles.hairline} />

            {/* Dual Airbnb Highlight Cards: Urus Countdown & Noor Points */}
            <View style={styles.highlightRow}>
              <View style={styles.urusBox}>
                <Text style={styles.boxEyebrow}>ANNUAL URUS MUBARAK</Text>
                <Text style={styles.urusHijriText}>
                  {urusCountdown?.hijriFormatted}
                </Text>
                <Text style={styles.urusCountdownSub}>
                  {urusCountdown?.daysRemaining === 0
                    ? 'Today!'
                    : `In ${urusCountdown?.daysRemaining} days · ${urusCountdown?.nextGregorianFormatted}`}
                </Text>
              </View>

              <View style={styles.rewardBox}>
                <Text style={styles.boxEyebrow}>SAFAR REWARD</Text>
                <Text style={styles.rewardPoints}>+{site.noorPointsReward} NP</Text>
                <Text style={styles.rewardSub}>2× bonus on Urus date</Text>
              </View>
            </View>

            {/* Sacred Personalities Resting Here */}
            <Text style={styles.sectionHeading}>Sacred Personalities</Text>
            <View style={styles.personalitiesCard}>
              {site.personalities.map((p, idx) => (
                <View key={idx} style={styles.personalityRow}>
                  <Text style={styles.goldStar}>✦</Text>
                  <Text style={styles.personalityText}>{p}</Text>
                </View>
              ))}
            </View>

            {/* Architecture & History */}
            <Text style={styles.sectionHeading}>Architecture & Heritage</Text>
            <Text style={styles.architecturalLead}>{site.architecturalNote}</Text>
            <Text style={styles.historyParagraph}>{site.history}</Text>

            {/* "Did You Know?" Horizontal Cards */}
            <Text style={styles.sectionHeading}>Did you know?</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.factsScroll}
            >
              {site.didYouKnow.map((fact, idx) => (
                <View key={idx} style={styles.factCard}>
                  <Text style={styles.factSparkle}>💡 Insight #{idx + 1}</Text>
                  <Text style={styles.factText}>{fact}</Text>
                </View>
              ))}
            </ScrollView>

            {/* Amenities ("What this Mazar offers" — Airbnb style) */}
            <Text style={styles.sectionHeading}>Facilities for Za’ereen</Text>
            <View style={styles.amenitiesWrap}>
              {site.amenities.map((am) => (
                <View key={am} style={styles.amenityChip}>
                  <Text style={styles.amenityCheck}>✓</Text>
                  <Text style={styles.amenityLabel}>{am}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.hoursNote}>🕒 {site.visitingHours}</Text>

            {/* Inline Stamp Safar Passport Form */}
            {showStampForm && (
              <View style={styles.stampFormCard}>
                <Text style={styles.stampFormTitle}>
                  Stamp Your Safar Passport
                </Text>
                <Text style={styles.stampFormHijri}>
                  Misri Date: {previewMisri.day} {previewMisri.monthName}{' '}
                  {previewMisri.year}H
                </Text>

                <Text style={styles.inputLabel}>Date of Ziyarat (YYYY-MM-DD)</Text>
                <TextInput
                  value={visitedDate}
                  onChangeText={setVisitedDate}
                  placeholder="2026-12-06"
                  style={styles.input}
                />

                <Text style={styles.inputLabel}>Accompanied By</Text>
                <TextInput
                  value={accompaniedBy}
                  onChangeText={setAccompaniedBy}
                  placeholder="With Family, Safar Group, Solo..."
                  style={styles.input}
                />

                <Text style={styles.inputLabel}>Personal Dua / Memory Note</Text>
                <TextInput
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="Record your reflection or dua from this Ziyarat..."
                  multiline
                  style={[styles.input, { minHeight: 68, textAlignVertical: 'top' }]}
                />

                <View style={styles.formBtnsRow}>
                  <TouchableOpacity
                    onPress={() => setShowStampForm(false)}
                    style={styles.cancelFormBtn}
                  >
                    <Text style={styles.cancelFormText}>Cancel</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={handleConfirmStamp}
                    style={styles.confirmStampBtn}
                  >
                    <Text style={styles.confirmStampText}>
                      {saving ? 'Stamping...' : `Save Stamp (+${site.noorPointsReward} NP)`}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Past Visits at This Mazar */}
            {visitsForSite.length > 0 && (
              <View style={styles.pastVisitsBox}>
                <Text style={styles.sectionHeading}>Your Visits Here</Text>
                {visitsForSite.map((v) => (
                  <View key={v.id} style={styles.visitItem}>
                    <Text style={styles.visitDate}>
                      ✓ {v.hijriFormatted} ({v.visitedIsoDate})
                    </Text>
                    {v.notes ? (
                      <Text style={styles.visitNotes}>"{v.notes}"</Text>
                    ) : null}
                  </View>
                ))}
              </View>
            )}
          </View>
        </ScrollView>

        {/* Sticky Airbnb Bottom Bar */}
        <View style={styles.stickyFooter}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleOpenDirections}
            style={styles.directionsBtn}
          >
            <Text style={styles.directionsBtnText}>Directions ↗</Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => setShowStampForm((s) => !s)}
            style={styles.stampPrimaryBtn}
          >
            <Text style={styles.stampPrimaryText}>
              {isVisited ? 'Log Another Visit' : 'Stamp Safar Passport'}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollContent: {
    paddingBottom: 110,
  },
  heroBox: {
    width: '100%',
    height: 290,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroFallbackCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroFallbackDome: {
    fontSize: 64,
  },
  floatingNavRow: {
    position: 'absolute',
    top: 48,
    left: 18,
    right: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  floatingCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  floatingBtnIcon: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  heroStampedPill: {
    position: 'absolute',
    bottom: 14,
    left: 18,
    backgroundColor: 'rgba(6, 95, 70, 0.95)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  heroStampedText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  bodyPadding: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  siteTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#111827',
    letterSpacing: -0.3,
  },
  siteSubtitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#1b4d3e',
    marginTop: 4,
  },
  locationLine: {
    fontSize: 13.5,
    color: '#6b7280',
    fontWeight: '600',
    marginTop: 5,
  },
  hairline: {
    height: 1,
    backgroundColor: '#e5e7eb',
    marginVertical: 18,
  },
  highlightRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  urusBox: {
    flex: 1.35,
    backgroundColor: '#fffbeb',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#fcd34d',
  },
  rewardBox: {
    flex: 1,
    backgroundColor: '#f0faf4',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#a7f3d0',
  },
  boxEyebrow: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#6b7280',
    letterSpacing: 0.6,
  },
  urusHijriText: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#92400e',
    marginTop: 4,
  },
  urusCountdownSub: {
    fontSize: 11.5,
    color: '#b45309',
    fontWeight: '700',
    marginTop: 2,
  },
  rewardPoints: {
    fontSize: 18,
    fontWeight: '900',
    color: '#065f46',
    marginTop: 4,
  },
  rewardSub: {
    fontSize: 11,
    color: '#047857',
    fontWeight: '600',
    marginTop: 2,
  },
  sectionHeading: {
    fontSize: 18,
    fontWeight: '900',
    color: '#111827',
    marginBottom: 10,
    marginTop: 6,
  },
  personalitiesCard: {
    backgroundColor: '#f9fafb',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    gap: 8,
    marginBottom: 18,
  },
  personalityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  goldStar: {
    color: '#d97706',
    fontSize: 13,
  },
  personalityText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#1f2937',
    flex: 1,
  },
  architecturalLead: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1b4d3e',
    lineHeight: 21,
    marginBottom: 8,
  },
  historyParagraph: {
    fontSize: 14,
    color: '#4b5563',
    lineHeight: 22,
    marginBottom: 18,
  },
  factsScroll: {
    gap: 12,
    paddingBottom: 18,
  },
  factCard: {
    width: 248,
    backgroundColor: '#f5f3ff',
    borderRadius: 18,
    padding: 15,
    borderWidth: 1.5,
    borderColor: '#ddd6fe',
  },
  factSparkle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#6d28d9',
    marginBottom: 6,
  },
  factText: {
    fontSize: 13,
    color: '#374151',
    lineHeight: 19,
    fontWeight: '600',
  },
  amenitiesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  amenityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  amenityCheck: {
    color: '#15803d',
    fontWeight: '900',
    fontSize: 12,
  },
  amenityLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#374151',
  },
  hoursNote: {
    fontSize: 12.5,
    color: '#6b7280',
    fontWeight: '600',
    marginBottom: 18,
  },
  stampFormCard: {
    backgroundColor: '#f0faf4',
    borderRadius: 20,
    padding: 16,
    borderWidth: 2,
    borderColor: '#2d6a4f',
    marginTop: 8,
    marginBottom: 18,
  },
  stampFormTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#1b4d3e',
  },
  stampFormHijri: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2d6a4f',
    marginTop: 2,
    marginBottom: 10,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#374151',
    marginTop: 8,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#d1fae5',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    fontWeight: '600',
    color: '#111827',
  },
  formBtnsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 14,
  },
  cancelFormBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#ffffff',
  },
  cancelFormText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4b5563',
  },
  confirmStampBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#1b4d3e',
  },
  confirmStampText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  pastVisitsBox: {
    marginTop: 6,
  },
  visitItem: {
    backgroundColor: '#f9fafb',
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#10b981',
  },
  visitDate: {
    fontSize: 13,
    fontWeight: '800',
    color: '#065f46',
  },
  visitNotes: {
    fontSize: 12.5,
    color: '#4b5563',
    fontStyle: 'italic',
    marginTop: 3,
  },
  stickyFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingHorizontal: 18,
    paddingVertical: 14,
    paddingBottom: 24,
    flexDirection: 'row',
    gap: 12,
  },
  directionsBtn: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.8,
    borderColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
  },
  directionsBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#111827',
  },
  stampPrimaryBtn: {
    flex: 1,
    backgroundColor: '#1b4d3e',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 4,
    borderBottomColor: '#0f2e25',
  },
  stampPrimaryText: {
    color: '#ffffff',
    fontSize: 14.5,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
});
