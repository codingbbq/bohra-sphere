import React, { memo, useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Award, ChevronRight, List, Map as MapIcon, Search, X } from 'lucide-react-native';
import {
  CreateZiyaratVisitPayload,
  getTodayIsoDate,
  getUpcomingZiyaratUrusList,
  MISRI_MONTHS,
  UpcomingUrusItem,
  WORLDWIDE_ZIYARATS,
  ZIYARAT_REGIONS,
  ZiyaratRegion,
  ZiyaratSite,
  ZiyaratVisitLog,
} from '@bohra-sphere/shared-types';
import { OpenFreeMapView } from '../components/ziyarat/OpenFreeMapView';
import { SafarPassportView } from '../components/ziyarat/SafarPassportView';
import { AppText } from '../components/ui/AppText';
import { Chip, SectionLabel, StatusPill } from '../components/ui/Primitives';
import { cn } from '../components/ui/cn';
import { hapticSelection } from '../services/haptics';
import { ICON_SIZE, TOKENS } from '../theme/tokens';

interface Props {
  sites?: ReadonlyArray<ZiyaratSite>;
  visits: ZiyaratVisitLog[];
  onOpenSiteDetail?: (site: ZiyaratSite) => void;
  onLogVisit?: (payload: CreateZiyaratVisitPayload) => Promise<void>;
  onDeleteVisit: (visitId: string) => void;
}

type ZiyaratMode = 'DIRECTORY' | 'MAP' | 'PASSPORT';

interface ZiyaratRowCardProps {
  site: ZiyaratSite;
  isVisited: boolean;
  onSelect: (site: ZiyaratSite) => void;
}

/**
 * 3-Data-Point Card Rule (GEMINI.md):
 * 1. Primary Title (Mazar name)
 * 2. Secondary Subtitle (City, Country & Misri Urus date)
 * 3. Right-Aligned Status Pill (Visited vs +NP)
 */
const ZiyaratRowCard = memo<ZiyaratRowCardProps>(function ZiyaratRowCard({
  site,
  isVisited,
  onSelect,
}) {
  const urusMonthShort = MISRI_MONTHS[site.urusHijriMonth - 1]?.shortName ?? '';
  return (
    <Pressable
      onPress={() => onSelect(site)}
      accessibilityRole="button"
      accessibilityLabel={`Open ${site.name}`}
      className="flex-row items-center gap-3 rounded-xl border border-hairline bg-surface p-4 active:bg-canvas"
    >
      <View className="flex-1 flex-col gap-1">
        <AppText weight="medium" className="text-base text-ink" numberOfLines={1}>
          {site.name}
        </AppText>
        <AppText numeric className="text-sm text-muted" numberOfLines={1}>
          {site.city}, {site.country} · Urus {site.urusHijriDay} {urusMonthShort}
        </AppText>
      </View>
      <StatusPill
        label={isVisited ? 'Visited' : `+${site.noorPointsReward} NP`}
        tone={isVisited ? 'active' : 'neutral'}
      />
      <ChevronRight size={ICON_SIZE} color={TOKENS.muted} />
    </Pressable>
  );
});

export const ZiyaratScreen: React.FC<Props> = ({
  sites = WORLDWIDE_ZIYARATS,
  visits,
  onOpenSiteDetail,
  onDeleteVisit,
}) => {
  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const [mode, setMode] = useState<ZiyaratMode>('DIRECTORY');
  const [selectedRegion, setSelectedRegion] = useState<ZiyaratRegion>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const visitedSiteIds = useMemo(
    () => new Set(visits.map((v) => v.siteId)),
    [visits],
  );

  const upcomingFiveUrus = useMemo(
    () => getUpcomingZiyaratUrusList(sites, 5, todayIso),
    [sites, todayIso],
  );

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

  const handleSelectSite = useCallback(
    (site: ZiyaratSite) => {
      hapticSelection();
      onOpenSiteDetail?.(site);
    },
    [onOpenSiteDetail],
  );

  return (
    <View className="flex-1 flex-col bg-canvas">
      {/* Top Header & View Switcher */}
      <View className="flex-col gap-3 border-b border-hairline bg-surface px-5 pt-4 pb-3">
        <View className="flex-row items-center justify-between">
          <AppText weight="semibold" className="text-2xl tracking-tight text-ink">
            Ziyarat
          </AppText>
          <StatusPill
            label={`${visitedSiteIds.size}/${sites.length} Visited`}
            tone={visitedSiteIds.size > 0 ? 'active' : 'neutral'}
          />
        </View>

        {/* 3-Mode Segmented Bar: Directory | Map | Passport */}
        <View className="flex-row gap-2 rounded-lg border border-hairline bg-canvas p-1">
          {(
            [
              { key: 'DIRECTORY', label: 'Directory', Icon: List },
              { key: 'MAP', label: 'Map', Icon: MapIcon },
              { key: 'PASSPORT', label: 'Passport', Icon: Award },
            ] as const
          ).map(({ key, label, Icon }) => {
            const active = mode === key;
            return (
              <Pressable
                key={key}
                onPress={() => {
                  hapticSelection();
                  setMode(key);
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                className={cn(
                  'min-h-touch flex-1 flex-row items-center justify-center gap-2 rounded-md px-3',
                  active ? 'bg-surface border border-hairline' : 'bg-transparent',
                )}
              >
                <Icon
                  size={ICON_SIZE}
                  color={active ? TOKENS.ink : TOKENS.muted}
                />
                <AppText
                  weight="medium"
                  className={cn('text-xs', active ? 'text-ink' : 'text-muted')}
                >
                  {label}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        {/* Search & Region Filter Chips (shown on Directory & Map) */}
        {mode !== 'PASSPORT' ? (
          <View className="flex-col gap-2">
            <View className="min-h-touch flex-row items-center gap-2.5 rounded-lg border border-hairline bg-canvas px-3.5">
              <Search size={ICON_SIZE} color={TOKENS.muted} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search Mazars, cities, or Duat..."
                placeholderTextColor={TOKENS.placeholder}
                className="flex-1 py-2 font-inter text-sm text-ink"
              />
              {searchQuery.length > 0 ? (
                <Pressable
                  onPress={() => setSearchQuery('')}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Clear search"
                  className="h-touch w-touch items-center justify-center"
                >
                  <X size={ICON_SIZE} color={TOKENS.muted} />
                </Pressable>
              ) : null}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="flex-row items-center gap-2"
            >
              {ZIYARAT_REGIONS.map((reg) => (
                <Chip
                  key={reg.key}
                  label={reg.label}
                  active={selectedRegion === reg.key}
                  onPress={() => {
                    hapticSelection();
                    setSelectedRegion(reg.key);
                  }}
                />
              ))}
            </ScrollView>
          </View>
        ) : null}
      </View>

      {/* Main View Content */}
      {mode === 'PASSPORT' ? (
        <SafarPassportView
          visits={visits}
          sites={sites}
          onSelectSite={handleSelectSite}
          onDeleteVisit={onDeleteVisit}
        />
      ) : mode === 'MAP' ? (
        <OpenFreeMapView
          sites={filteredSites}
          visitedSiteIds={visitedSiteIds}
          onOpenSiteDetail={handleSelectSite}
        />
      ) : (
        <FlatList<ZiyaratSite>
          data={filteredSites}
          keyExtractor={(item: ZiyaratSite) => item.id}
          contentContainerClassName="px-5 pt-4 pb-10 gap-4"
          ListHeaderComponent={
            <View className="flex-col gap-4">
              {selectedRegion === 'ALL' && !searchQuery ? (
                <View className="flex-col gap-2.5">
                  <SectionLabel>Upcoming Urus</SectionLabel>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerClassName="flex-row gap-3"
                  >
                    {upcomingFiveUrus.map((item: UpcomingUrusItem) => (
                      <Pressable
                        key={item.site.id}
                        onPress={() => handleSelectSite(item.site)}
                        className="w-64 flex-col gap-2 rounded-xl border border-hairline bg-surface p-4 active:bg-canvas"
                      >
                        <View className="flex-row items-center justify-between gap-2">
                          <AppText
                            weight="medium"
                            className="flex-1 text-base text-ink"
                            numberOfLines={1}
                          >
                            {item.site.name}
                          </AppText>
                          <StatusPill
                            label={
                              item.daysRemaining === 0
                                ? 'Today'
                                : `${item.daysRemaining}d`
                            }
                            tone={item.daysRemaining <= 7 ? 'active' : 'neutral'}
                          />
                        </View>
                        <AppText numeric className="text-sm text-muted" numberOfLines={1}>
                          {item.site.city} · {item.hijriFormatted}
                        </AppText>
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
              ) : null}

              <View className="flex-row items-center justify-between pt-1">
                <AppText weight="semibold" className="text-lg tracking-tight text-ink">
                  {selectedRegion === 'ALL'
                    ? 'All Sanctuaries'
                    : ZIYARAT_REGIONS.find((r) => r.key === selectedRegion)?.label ??
                      'Sanctuaries'}
                </AppText>
                <AppText weight="medium" numeric className="text-xs text-muted">
                  {filteredSites.length}{' '}
                  {filteredSites.length === 1 ? 'location' : 'locations'}
                </AppText>
              </View>
            </View>
          }
          ListEmptyComponent={
            <View className="flex-col items-center gap-1 rounded-xl border border-hairline bg-surface p-6">
              <AppText weight="medium" className="text-base text-ink">
                No sanctuaries match your filter
              </AppText>
              <AppText className="text-sm text-muted">
                Try clearing the search query or switching regions.
              </AppText>
            </View>
          }
          renderItem={({ item }: { item: ZiyaratSite }) => (
            <ZiyaratRowCard
              site={item}
              isVisited={visitedSiteIds.has(item.id)}
              onSelect={handleSelectSite}
            />
          )}
        />
      )}
    </View>
  );
};
