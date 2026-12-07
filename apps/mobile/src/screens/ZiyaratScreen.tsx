import React, { useMemo, useState } from 'react';
import {
  Image,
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
  MISRI_MONTHS,
  WORLDWIDE_ZIYARATS,
  ZIYARAT_REGIONS,
  ZiyaratRegion,
  ZiyaratSite,
  ZiyaratVisitLog,
} from '@bohra-sphere/shared-types';
import { OpenFreeMapView } from '../components/ziyarat/OpenFreeMapView';
import { SafarPassportView } from '../components/ziyarat/SafarPassportView';
import { ZiyaratDetailModal } from '../components/ziyarat/ZiyaratDetailModal';

interface Props {
  sites?: ReadonlyArray<ZiyaratSite>;
  visits: ZiyaratVisitLog[];
  onLogVisit: (payload: CreateZiyaratVisitPayload) => Promise<void>;
  onDeleteVisit: (visitId: string) => void;
}

type ZiyaratMode = 'EXPLORE' | 'MAP' | 'PASSPORT';

export const ZiyaratScreen: React.FC<Props> = ({
  sites = WORLDWIDE_ZIYARATS,
  visits,
  onLogVisit,
  onDeleteVisit,
}) => {
  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const [mode, setMode] = useState<ZiyaratMode>('EXPLORE');
  const [selectedRegion, setSelectedRegion] = useState<ZiyaratRegion>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [wishlistedIds, setWishlistedIds] = useState<Record<string, boolean>>({});
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [activeSite, setActiveSite] = useState<ZiyaratSite | null>(null);

  const visitedSiteIds = useMemo(
    () => new Set(visits.map((v) => v.siteId)),
    [visits],
  );

  // Next 5 Upcoming Urus across all active Ziyarat sites
  const upcomingFiveUrus = useMemo(
    () => getUpcomingZiyaratUrusList(sites, 5, todayIso),
    [sites, todayIso],
  );

  // Filtered Ziyarats for Airbnb Listing Feed & OpenFreeMap
  const filteredSites = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sites.filter((site) => {
      if (selectedRegion !== 'ALL' && site.region !== selectedRegion) {
        return false;
      }
      if (!q) return true;
      return (
        site.name.toLowerCase().includes(q) ||
        site.city.toLowerCase().includes(q) ||
        site.country.toLowerCase().includes(q) ||
        site.subtitle.toLowerCase().includes(q) ||
        site.personalities.some((p) => p.toLowerCase().includes(q))
      );
    });
  }, [sites, selectedRegion, searchQuery]);

  const toggleWishlist = (siteId: string) => {
    try {
      Haptics.selectionAsync();
    } catch {}
    setWishlistedIds((prev) => ({ ...prev, [siteId]: !prev[siteId] }));
  };

  return (
    <View style={styles.screen}>
      {/* Top Airbnb Floating Pill Search Bar + Safar Passport Switch */}
      <View style={styles.topSearchArea}>
        <View style={styles.searchPill}>
          <Text style={styles.searchLens}>🔍</Text>
          <View style={{ flex: 1 }}>
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search Mazars, Cities, or Duat..."
              placeholderTextColor="#6b7280"
              style={styles.searchInput}
            />
          </View>
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Text style={styles.clearX}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() =>
            setMode((m) => (m === 'PASSPORT' ? 'EXPLORE' : 'PASSPORT'))
          }
          style={[
            styles.passportToggleBtn,
            mode === 'PASSPORT' && styles.passportToggleBtnActive,
          ]}
        >
          <Text style={styles.passportToggleIcon}>🛂</Text>
          <Text
            style={[
              styles.passportToggleText,
              mode === 'PASSPORT' && styles.passportToggleTextActive,
            ]}
          >
            {mode === 'PASSPORT'
              ? 'Explore'
              : `${visitedSiteIds.size}/${sites.length}`}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Airbnb Horizontal Icon + Underline Category Rail (shown in Explore & Map) */}
      {mode !== 'PASSPORT' && (
        <View style={styles.categoryRailWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryRailScroll}
          >
            {ZIYARAT_REGIONS.map((reg) => {
              const active = selectedRegion === reg.key;
              return (
                <TouchableOpacity
                  key={reg.key}
                  activeOpacity={0.75}
                  onPress={() => setSelectedRegion(reg.key)}
                  style={[styles.catTab, active && styles.catTabActive]}
                >
                  <Text style={[styles.catIcon, !active && { opacity: 0.65 }]}>
                    {reg.icon}
                  </Text>
                  <Text
                    style={[styles.catLabel, active && styles.catLabelActive]}
                  >
                    {reg.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Main Content Switch: Passport vs OpenFreeMap vs Airbnb Explore Feed */}
      {mode === 'PASSPORT' ? (
        <SafarPassportView
          visits={visits}
          sites={sites}
          onSelectSite={(site) => setActiveSite(site)}
          onDeleteVisit={onDeleteVisit}
        />
      ) : mode === 'MAP' ? (
        <OpenFreeMapView
          sites={filteredSites}
          visitedSiteIds={visitedSiteIds}
          onOpenSiteDetail={(site) => setActiveSite(site)}
        />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.exploreScroll}
        >
          {/* 1. Upcoming Next 5 Urus — Editorial Ribbon */}
          {selectedRegion === 'ALL' && !searchQuery && (
            <View style={styles.urusSection}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Upcoming 5 Urus Mubarak</Text>
                <Text style={styles.sectionSub}>Live Fatemi countdown</Text>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.urusRibbon}
              >
                {upcomingFiveUrus.map((item) => (
                  <TouchableOpacity
                    key={item.site.id}
                    activeOpacity={0.88}
                    onPress={() => setActiveSite(item.site)}
                    style={styles.urusCard}
                  >
                    <View style={styles.urusTopBadgeRow}>
                      <View
                        style={[
                          styles.countdownPill,
                          item.daysRemaining <= 7 && styles.countdownPillSoon,
                        ]}
                      >
                        <Text
                          style={[
                            styles.countdownPillText,
                            item.daysRemaining <= 7 &&
                              styles.countdownPillTextSoon,
                          ]}
                        >
                          {item.daysRemaining === 0
                            ? 'TODAY'
                            : `In ${item.daysRemaining}d`}
                        </Text>
                      </View>
                      <Text style={styles.urusCityLabel}>{item.site.city}</Text>
                    </View>

                    <Text style={styles.urusSiteName} numberOfLines={1}>
                      {item.site.name}
                    </Text>
                    <Text style={styles.urusPersonality} numberOfLines={1}>
                      {item.site.subtitle}
                    </Text>

                    <View style={styles.urusDateFooter}>
                      <Text style={styles.urusHijriDate}>
                        🌙 {item.hijriFormatted}
                      </Text>
                      <Text style={styles.urusGregDate}>
                        {item.nextGregorianFormatted}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* 2. Worldwide Ziyarats — Airbnb Edge-to-Edge Listing Cards */}
          <View style={styles.listingsContainer}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                {selectedRegion === 'ALL'
                  ? 'Sacred Mazars Worldwide'
                  : `${
                      ZIYARAT_REGIONS.find((r) => r.key === selectedRegion)
                        ?.label
                    } Sanctuaries`}
              </Text>
              <Text style={styles.sectionSub}>
                {filteredSites.length}{' '}
                {filteredSites.length === 1 ? 'sanctuary' : 'sanctuaries'}
              </Text>
            </View>

            {filteredSites.map((site) => {
              const isVisited = visitedSiteIds.has(site.id);
              const isSaved = !!wishlistedIds[site.id];
              const urusMonthShort =
                MISRI_MONTHS[site.urusHijriMonth - 1]?.shortName ?? '';
              const imgFailed = !!failedImages[site.id];

              return (
                <TouchableOpacity
                  key={site.id}
                  activeOpacity={0.9}
                  onPress={() => setActiveSite(site)}
                  style={styles.listingCard}
                >
                  {/* Large Rounded 20px Architectural Media Box */}
                  <View
                    style={[
                      styles.mediaContainer,
                      { backgroundColor: site.accentColor },
                    ]}
                  >
                    {!imgFailed && site.heroImages[0] ? (
                      <Image
                        source={{ uri: site.heroImages[0] }}
                        style={styles.mediaImage}
                        onError={() =>
                          setFailedImages((prev) => ({
                            ...prev,
                            [site.id]: true,
                          }))
                        }
                      />
                    ) : (
                      <View style={styles.fallbackIllustration}>
                        <Text style={styles.fallbackMosqueIcon}>🕌</Text>
                        <Text style={styles.fallbackTitle}>{site.city}</Text>
                      </View>
                    )}

                    {/* Top-Left Airbnb "Guest Favorite / Stamped" Pill */}
                    <View
                      style={[
                        styles.topLeftBadge,
                        isVisited && styles.topLeftBadgeVisited,
                      ]}
                    >
                      <Text
                        style={[
                          styles.topLeftBadgeText,
                          isVisited && styles.topLeftBadgeTextVisited,
                        ]}
                      >
                        {isVisited
                          ? '✓ Stamped in Passport'
                          : site.isFeatured
                            ? '★ Revered Sanctuary'
                            : site.country}
                      </Text>
                    </View>

                    {/* Top-Right Wishlist Heart */}
                    <TouchableOpacity
                      onPress={() => toggleWishlist(site.id)}
                      style={styles.heartBtn}
                    >
                      <Text style={styles.heartIcon}>
                        {isSaved ? '❤️' : '🤍'}
                      </Text>
                    </TouchableOpacity>

                    {/* Bottom-Right Dots & NP Pill */}
                    <View style={styles.mediaBottomBar}>
                      <View style={styles.npGlassPill}>
                        <Text style={styles.npGlassText}>
                          +{site.noorPointsReward} NP Check-in
                        </Text>
                      </View>
                      <View style={styles.carouselDots}>
                        <View style={[styles.cDot, styles.cDotActive]} />
                        <View style={styles.cDot} />
                        <View style={styles.cDot} />
                      </View>
                    </View>
                  </View>

                  {/* Clean Airbnb 3-Row Typography Below Image */}
                  <View style={styles.listingMeta}>
                    <View style={styles.metaRowOne}>
                      <Text style={styles.listingName} numberOfLines={1}>
                        {site.name}
                      </Text>
                      <Text style={styles.urusInlineTag}>
                        🌙 {site.urusHijriDay} {urusMonthShort}
                      </Text>
                    </View>

                    <Text style={styles.listingLocation}>
                      {site.city}, {site.stateOrProvince}, {site.country}
                    </Text>

                    <Text style={styles.listingSubtitle} numberOfLines={1}>
                      {site.subtitle}
                    </Text>

                    <Text style={styles.listingAmenities} numberOfLines={1}>
                      {site.amenities.slice(0, 3).join(' · ')}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      )}

      {/* Signature Airbnb Floating Bottom Center Pill: "Map 🗺️" <-> "List ☰" */}
      {mode !== 'PASSPORT' && (
        <View style={styles.floatingMapBtnWrap} pointerEvents="box-none">
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => {
              try {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              } catch {}
              setMode((m) => (m === 'MAP' ? 'EXPLORE' : 'MAP'));
            }}
            style={styles.floatingMapPill}
          >
            <Text style={styles.floatingMapPillText}>
              {mode === 'MAP' ? 'Show List  ☰' : 'Map  🗺️'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Full Airbnb Listing Detail + Stamp Modal */}
      <ZiyaratDetailModal
        visible={!!activeSite}
        site={activeSite}
        visitsForSite={
          activeSite ? visits.filter((v) => v.siteId === activeSite.id) : []
        }
        isWishlisted={activeSite ? !!wishlistedIds[activeSite.id] : false}
        onToggleWishlist={toggleWishlist}
        onClose={() => setActiveSite(null)}
        onLogVisit={onLogVisit}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  topSearchArea: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 8,
    gap: 10,
    backgroundColor: '#ffffff',
  },
  searchPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 999,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
    gap: 10,
  },
  searchLens: {
    fontSize: 15,
  },
  searchInput: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#111827',
    padding: 0,
  },
  clearX: {
    fontSize: 13,
    fontWeight: '800',
    color: '#9ca3af',
    paddingHorizontal: 4,
  },
  passportToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  passportToggleBtnActive: {
    backgroundColor: '#1b4d3e',
    borderColor: '#1b4d3e',
  },
  passportToggleIcon: {
    fontSize: 14,
  },
  passportToggleText: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#111827',
  },
  passportToggleTextActive: {
    color: '#ffffff',
  },

  // Airbnb Category Rail
  categoryRailWrap: {
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
    backgroundColor: '#ffffff',
  },
  categoryRailScroll: {
    paddingHorizontal: 16,
    gap: 20,
  },
  catTab: {
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
  },
  catTabActive: {
    borderBottomColor: '#111827',
  },
  catIcon: {
    fontSize: 20,
    marginBottom: 3,
  },
  catLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#6b7280',
  },
  catLabelActive: {
    color: '#111827',
    fontWeight: '900',
  },

  exploreScroll: {
    paddingBottom: 140,
  },

  // Upcoming 5 Urus Ribbon
  urusSection: {
    paddingTop: 16,
    paddingBottom: 6,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingHorizontal: 18,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: '#111827',
    letterSpacing: -0.2,
  },
  sectionSub: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6b7280',
  },
  urusRibbon: {
    paddingHorizontal: 18,
    gap: 12,
  },
  urusCard: {
    width: 228,
    backgroundColor: '#fafaf9',
    borderRadius: 20,
    padding: 15,
    borderWidth: 1.5,
    borderColor: '#e7e5e4',
  },
  urusTopBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  countdownPill: {
    backgroundColor: '#fef3c7',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  countdownPillSoon: {
    backgroundColor: '#1b4d3e',
  },
  countdownPillText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#b45309',
  },
  countdownPillTextSoon: {
    color: '#ffffff',
  },
  urusCityLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#6b7280',
  },
  urusSiteName: {
    fontSize: 15.5,
    fontWeight: '900',
    color: '#111827',
  },
  urusPersonality: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
    marginBottom: 10,
  },
  urusDateFooter: {
    borderTopWidth: 1,
    borderTopColor: '#e7e5e4',
    paddingTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  urusHijriDate: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#1b4d3e',
  },
  urusGregDate: {
    fontSize: 11,
    color: '#9ca3af',
    fontWeight: '600',
  },

  // Airbnb Listings Feed
  listingsContainer: {
    paddingTop: 18,
  },
  listingCard: {
    paddingHorizontal: 18,
    marginBottom: 26,
  },
  mediaContainer: {
    width: '100%',
    height: 232,
    borderRadius: 22,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mediaImage: {
    width: '100%',
    height: '100%',
  },
  fallbackIllustration: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackMosqueIcon: {
    fontSize: 54,
  },
  fallbackTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 6,
    opacity: 0.9,
  },
  topLeftBadge: {
    position: 'absolute',
    top: 14,
    left: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 2,
  },
  topLeftBadgeVisited: {
    backgroundColor: '#065f46',
  },
  topLeftBadgeText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#111827',
  },
  topLeftBadgeTextVisited: {
    color: '#ffffff',
  },
  heartBtn: {
    position: 'absolute',
    top: 12,
    right: 14,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartIcon: {
    fontSize: 17,
  },
  mediaBottomBar: {
    position: 'absolute',
    bottom: 12,
    left: 14,
    right: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  npGlassPill: {
    backgroundColor: 'rgba(17, 24, 39, 0.72)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  npGlassText: {
    color: '#fde68a',
    fontSize: 10.5,
    fontWeight: '800',
  },
  carouselDots: {
    flexDirection: 'row',
    gap: 5,
  },
  cDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  cDotActive: {
    backgroundColor: '#ffffff',
    width: 7,
    height: 7,
  },
  listingMeta: {
    paddingTop: 11,
    paddingHorizontal: 2,
  },
  metaRowOne: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  listingName: {
    fontSize: 16.5,
    fontWeight: '900',
    color: '#111827',
    flex: 1,
    paddingRight: 8,
  },
  urusInlineTag: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1b4d3e',
  },
  listingLocation: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#4b5563',
    marginTop: 2,
  },
  listingSubtitle: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 2,
  },
  listingAmenities: {
    fontSize: 12,
    fontWeight: '700',
    color: '#111827',
    marginTop: 5,
  },

  // Signature Airbnb Floating Dark Map Pill
  floatingMapBtnWrap: {
    position: 'absolute',
    bottom: 82,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  floatingMapPill: {
    backgroundColor: '#222222',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 999,
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  floatingMapPillText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});
