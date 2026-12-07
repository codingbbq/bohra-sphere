import React, { useMemo } from 'react';
import { ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  computeZiyaratBadges,
  WORLDWIDE_ZIYARATS,
  ZiyaratSite,
  ZiyaratVisitLog,
} from '@bohra-sphere/shared-types';

interface Props {
  visits: ZiyaratVisitLog[];
  sites?: ReadonlyArray<ZiyaratSite>;
  onSelectSite: (site: ZiyaratSite) => void;
  onDeleteVisit: (visitId: string) => void;
}

export const SafarPassportView: React.FC<Props> = ({
  visits,
  sites = WORLDWIDE_ZIYARATS,
  onSelectSite,
  onDeleteVisit,
}) => {
  const badges = useMemo(
    () => computeZiyaratBadges(visits, sites),
    [visits, sites],
  );

  const uniqueVisitedIds = useMemo(
    () => new Set(visits.map((v) => v.siteId)),
    [visits],
  );

  const countriesCount = useMemo(() => {
    const c = new Set<string>();
    for (const v of visits) {
      const site = sites.find((s) => s.id === v.siteId);
      if (site) c.add(site.country);
    }
    return c.size;
  }, [visits, sites]);

  const totalNp = useMemo(
    () => visits.reduce((sum, v) => sum + v.noorPointsEarned, 0),
    [visits],
  );

  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const totalSiteCount = Math.max(1, sites.length);
  const pct = Math.min(100, Math.round((uniqueVisitedIds.size / totalSiteCount) * 100));

  const handleSharePassport = async () => {
    try {
      await Share.share({
        message: `My Bohra Sphere Safar-e-Noor Passport: ${uniqueVisitedIds.size}/${sites.length} Sacred Mazars visited & ${unlockedCount} Ziyarat Badges unlocked! ✨`,
      });
    } catch {}
  };

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
    >
      {/* Luxury Gold-Trimmed Safar Passport Card */}
      <View style={styles.passportHero}>
        <View style={styles.passportTopRow}>
          <View>
            <Text style={styles.passportCrest}>SAFAR-E-NOOR PASSPORT</Text>
            <Text style={styles.passportHolder}>Idrish Bhai</Text>
          </View>

          <TouchableOpacity
            onPress={handleSharePassport}
            style={styles.sharePassportBtn}
          >
            <Text style={styles.sharePassportText}>Share ↗</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.passportStatsRow}>
          <View style={styles.pStat}>
            <Text style={styles.pStatVal}>
              {uniqueVisitedIds.size}
              <Text style={styles.pStatSub}>/{sites.length}</Text>
            </Text>
            <Text style={styles.pStatLabel}>MAZARS</Text>
          </View>

          <View style={styles.pDivider} />

          <View style={styles.pStat}>
            <Text style={styles.pStatVal}>{visits.length}</Text>
            <Text style={styles.pStatLabel}>TOTAL VISITS</Text>
          </View>

          <View style={styles.pDivider} />

          <View style={styles.pStat}>
            <Text style={styles.pStatVal}>{countriesCount}</Text>
            <Text style={styles.pStatLabel}>COUNTRIES</Text>
          </View>

          <View style={styles.pDivider} />

          <View style={styles.pStat}>
            <Text style={[styles.pStatVal, { color: '#fbbf24' }]}>{totalNp}</Text>
            <Text style={styles.pStatLabel}>NOOR PTS</Text>
          </View>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${pct}%` }]} />
        </View>
        <Text style={styles.progressCaption}>
          {pct}% of Featured Global Mazars Stamped
        </Text>
      </View>

      {/* Show-Off Badges Section */}
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Ziyarat Badges</Text>
        <Text style={styles.sectionCount}>
          {unlockedCount} of {badges.length} unlocked
        </Text>
      </View>

      <View style={styles.badgesGrid}>
        {badges.map((badge) => (
          <View
            key={badge.id}
            style={[
              styles.badgeCard,
              badge.unlocked
                ? { borderColor: badge.accentHex, backgroundColor: '#ffffff' }
                : styles.badgeCardLocked,
            ]}
          >
            <View
              style={[
                styles.badgeMedallion,
                {
                  backgroundColor: badge.unlocked
                    ? `${badge.accentHex}18`
                    : '#f3f4f6',
                },
              ]}
            >
              <Text
                style={[
                  styles.badgeEmoji,
                  !badge.unlocked && { opacity: 0.35 },
                ]}
              >
                {badge.icon}
              </Text>
            </View>

            <Text
              style={[
                styles.badgeTitle,
                !badge.unlocked && { color: '#9ca3af' },
              ]}
              numberOfLines={1}
            >
              {badge.title}
            </Text>
            <Text style={styles.badgeSub} numberOfLines={2}>
              {badge.subtitle}
            </Text>

            <View
              style={[
                styles.badgeStatusPill,
                badge.unlocked
                  ? { backgroundColor: `${badge.accentHex}18` }
                  : { backgroundColor: '#f3f4f6' },
              ]}
            >
              <Text
                style={[
                  styles.badgeStatusText,
                  { color: badge.unlocked ? badge.accentHex : '#6b7280' },
                ]}
              >
                {badge.unlocked ? '✓ Unlocked' : badge.progressText}
              </Text>
            </View>
          </View>
        ))}
      </View>

      {/* Complete Ziyarat Log Till Date */}
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Ziyarat Log Till Date</Text>
        <Text style={styles.sectionCount}>{visits.length} stamps</Text>
      </View>

      {visits.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Your Safar Passport awaits its first stamp</Text>
          <Text style={styles.emptySub}>
            Open any Mazar from Explore and tap "Stamp Safar Passport" to record your visit.
          </Text>
        </View>
      ) : (
        visits.map((visit) => {
          const site =
            sites.find((s) => s.id === visit.siteId || s.slug === visit.siteSlug) ||
            WORLDWIDE_ZIYARATS.find((s) => s.id === visit.siteId);
          return (
            <TouchableOpacity
              key={visit.id}
              activeOpacity={0.85}
              onPress={() => site && onSelectSite(site)}
              style={styles.logCard}
            >
              {/* Circular Ink Passport Stamp */}
              <View
                style={[
                  styles.stampSeal,
                  { borderColor: site?.accentColor || '#1b4d3e' },
                ]}
              >
                <Text
                  style={[
                    styles.stampCity,
                    { color: site?.accentColor || '#1b4d3e' },
                  ]}
                  numberOfLines={1}
                >
                  {(site?.city || 'ZIYARAT').toUpperCase()}
                </Text>
                <Text style={styles.stampCheck}>✓</Text>
                <Text style={styles.stampYear}>
                  {visit.visitedIsoDate.slice(0, 4)}
                </Text>
              </View>

              <View style={styles.logBody}>
                <View style={styles.logTopLine}>
                  <Text style={styles.logSiteName} numberOfLines={1}>
                    {site?.name || visit.siteSlug}
                  </Text>
                  <TouchableOpacity
                    onPress={() => onDeleteVisit(visit.id)}
                    style={styles.removeBtn}
                  >
                    <Text style={styles.removeBtnText}>✕</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.logDatesText}>
                  {visit.hijriFormatted} · {visit.visitedIsoDate}
                </Text>

                {visit.accompaniedBy ? (
                  <Text style={styles.logCompanion}>👥 {visit.accompaniedBy}</Text>
                ) : null}

                {visit.notes ? (
                  <Text style={styles.logNotes} numberOfLines={2}>
                    "{visit.notes}"
                  </Text>
                ) : null}
              </View>
            </TouchableOpacity>
          );
        })
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 120,
  },
  passportHero: {
    backgroundColor: '#13382c',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1.5,
    borderColor: '#d97706',
    marginBottom: 22,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 4,
  },
  passportTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 18,
  },
  passportCrest: {
    color: '#fbbf24',
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 1.4,
  },
  passportHolder: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '900',
    marginTop: 3,
  },
  sharePassportBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  sharePassportText: {
    color: '#fde68a',
    fontSize: 12,
    fontWeight: '800',
  },
  passportStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  pStat: {
    flex: 1,
    alignItems: 'center',
  },
  pStatVal: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '900',
  },
  pStatSub: {
    color: '#95d5b2',
    fontSize: 13,
    fontWeight: '700',
  },
  pStatLabel: {
    color: '#b7e4c7',
    fontSize: 9.5,
    fontWeight: '800',
    marginTop: 3,
    letterSpacing: 0.5,
  },
  pDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  progressTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.15)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#fbbf24',
    borderRadius: 4,
  },
  progressCaption: {
    color: '#d8f3dc',
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 7,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: '#111827',
  },
  sectionCount: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#6b7280',
  },
  badgesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  badgeCard: {
    width: '48.3%',
    borderRadius: 20,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1.8,
    alignItems: 'center',
  },
  badgeCardLocked: {
    backgroundColor: '#f9fafb',
    borderColor: '#e5e7eb',
  },
  badgeMedallion: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  badgeEmoji: {
    fontSize: 25,
  },
  badgeTitle: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#111827',
    textAlign: 'center',
  },
  badgeSub: {
    fontSize: 11,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 3,
    lineHeight: 15,
    minHeight: 30,
  },
  badgeStatusPill: {
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeStatusText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  logCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  stampSeal: {
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fafaf9',
    paddingHorizontal: 4,
  },
  stampCity: {
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  stampCheck: {
    fontSize: 16,
    fontWeight: '900',
    color: '#15803d',
    lineHeight: 18,
  },
  stampYear: {
    fontSize: 9,
    fontWeight: '800',
    color: '#6b7280',
  },
  logBody: {
    flex: 1,
  },
  logTopLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logSiteName: {
    fontSize: 15.5,
    fontWeight: '900',
    color: '#111827',
    flexShrink: 1,
  },
  removeBtn: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  removeBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#9ca3af',
  },
  logDatesText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1b4d3e',
    marginTop: 2,
  },
  logCompanion: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#6b7280',
    marginTop: 3,
  },
  logNotes: {
    fontSize: 12,
    fontStyle: 'italic',
    color: '#4b5563',
    marginTop: 4,
    lineHeight: 17,
  },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111827',
  },
  emptySub: {
    fontSize: 12.5,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
});
