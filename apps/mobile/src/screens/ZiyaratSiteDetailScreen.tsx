import React, { useMemo, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, View } from 'react-native';
import {
  Bookmark,
  CheckCircle2,
  Clock,
  Landmark,
  MapPin,
  Navigation,
  Trash2,
} from 'lucide-react-native';
import {
  getTodayIsoDate,
  getUpcomingZiyaratUrusList,
  ZiyaratSite,
  ZiyaratVisitLog,
} from '@bohra-sphere/shared-types';
import { AppText } from '../components/ui/AppText';
import { Button } from '../components/ui/Button';
import { SectionLabel, StatusPill } from '../components/ui/Primitives';
import { IconButton, ScreenHeader } from '../components/ui/ScreenHeader';
import { hapticSelection } from '../services/haptics';
import { ICON_SIZE, TOKENS } from '../theme/tokens';

interface Props {
  site: ZiyaratSite;
  visitsForSite: ZiyaratVisitLog[];
  isBookmarked: boolean;
  onToggleBookmark: (siteId: string) => void;
  onBack: () => void;
  onOpenLogVisit: (site: ZiyaratSite) => void;
  onDeleteVisit: (visitId: string) => void;
}

export const ZiyaratSiteDetailScreen: React.FC<Props> = ({
  site,
  visitsForSite,
  isBookmarked,
  onToggleBookmark,
  onBack,
  onOpenLogVisit,
  onDeleteVisit,
}) => {
  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const [imageFailed, setImageFailed] = useState(false);

  const urusCountdown = useMemo(
    () => getUpcomingZiyaratUrusList([site], 1, todayIso)[0],
    [site, todayIso],
  );
  const isVisited = visitsForSite.length > 0;

  const handleOpenDirections = () => {
    hapticSelection();
    const url = `https://www.google.com/maps/dir/?api=1&destination=${site.latitude},${site.longitude}`;
    Linking.openURL(url).catch(() => {});
  };

  return (
    <View className="flex-1 flex-col bg-canvas">
      <ScreenHeader
        title={site.name}
        subtitle={`${site.city}, ${site.country}`}
        onBack={onBack}
        right={
          <IconButton
            icon={Bookmark}
            color={isBookmarked ? TOKENS.ink : TOKENS.muted}
            accessibilityLabel={isBookmarked ? 'Remove bookmark' : 'Bookmark sanctuary'}
            onPress={() => {
              hapticSelection();
              onToggleBookmark(site.id);
            }}
          />
        }
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="px-5 py-4 pb-10 gap-4"
      >
        {/* Hero Overview Card */}
        <View className="overflow-hidden rounded-xl border border-hairline bg-surface">
          {!imageFailed && site.heroImages[0] ? (
            <Image
              source={{ uri: site.heroImages[0] }}
              onError={() => setImageFailed(true)}
              className="h-52 w-full bg-slate-100"
              resizeMode="cover"
            />
          ) : (
            <View className="h-40 w-full flex-col items-center justify-center gap-2 bg-slate-100">
              <Landmark size={ICON_SIZE} color={TOKENS.muted} />
              <AppText className="text-xs text-muted">{site.city}</AppText>
            </View>
          )}

          <View className="flex-col gap-2.5 p-5">
            <View className="flex-row items-start justify-between gap-3">
              <View className="flex-1 flex-col gap-1">
                <AppText weight="semibold" className="text-2xl tracking-tight text-ink">
                  {site.name}
                </AppText>
                <AppText className="text-sm text-muted">{site.subtitle}</AppText>
              </View>
              <StatusPill
                label={isVisited ? `Visited (${visitsForSite.length})` : 'Unvisited'}
                tone={isVisited ? 'active' : 'neutral'}
              />
            </View>

            <View className="flex-row items-center gap-2 pt-1">
              <MapPin size={ICON_SIZE} color={TOKENS.muted} />
              <AppText className="flex-1 text-sm text-muted">
                {site.city}, {site.stateOrProvince}, {site.country}
              </AppText>
            </View>
          </View>
        </View>

        {/* Key Metrics Strip */}
        <View className="flex-row gap-4">
          <View className="flex-1 flex-col gap-1 rounded-xl border border-hairline bg-surface p-4">
            <SectionLabel>Annual Urus</SectionLabel>
            <AppText weight="medium" numeric className="text-base text-ink">
              {urusCountdown?.hijriFormatted ?? 'Misri Calendar'}
            </AppText>
            <AppText numeric className="text-xs text-muted">
              {urusCountdown?.daysRemaining === 0
                ? 'Observed today'
                : `In ${urusCountdown?.daysRemaining ?? 0} days · ${urusCountdown?.nextGregorianFormatted ?? ''}`}
            </AppText>
          </View>

          <View className="w-36 flex-col gap-1 rounded-xl border border-hairline bg-surface p-4">
            <SectionLabel>Check-In</SectionLabel>
            <AppText weight="semibold" numeric className="text-base text-ink">
              +{site.noorPointsReward} NP
            </AppText>
            <AppText className="text-xs text-muted">Safar ledger</AppText>
          </View>
        </View>

        {/* Sacred Personalities */}
        <View className="flex-col gap-3 rounded-xl border border-hairline bg-surface p-5">
          <SectionLabel>Sacred Personalities</SectionLabel>
          <View className="flex-col gap-2">
            {site.personalities.map((person) => (
              <View key={person} className="flex-row items-center gap-2.5">
                <View className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                <AppText weight="medium" className="flex-1 text-sm text-ink">
                  {person}
                </AppText>
              </View>
            ))}
          </View>
        </View>

        {/* Architecture & Heritage */}
        <View className="flex-col gap-3 rounded-xl border border-hairline bg-surface p-5">
          <SectionLabel>Architecture & Heritage</SectionLabel>
          <AppText weight="medium" className="text-base text-ink leading-relaxed">
            {site.architecturalNote}
          </AppText>
          <AppText className="text-sm text-muted leading-relaxed">
            {site.history}
          </AppText>

          <View className="flex-row items-center gap-2 border-t border-hairline pt-3">
            <Clock size={ICON_SIZE} color={TOKENS.muted} />
            <AppText numeric className="flex-1 text-xs text-muted">
              {site.visitingHours}
            </AppText>
          </View>
        </View>

        {/* Facilities */}
        {site.amenities.length > 0 ? (
          <View className="flex-col gap-3 rounded-xl border border-hairline bg-surface p-5">
            <SectionLabel>Facilities</SectionLabel>
            <View className="flex-row flex-wrap gap-2">
              {site.amenities.map((amenity) => (
                <View
                  key={amenity}
                  className="rounded-full border border-hairline bg-canvas px-3 py-1.5"
                >
                  <AppText weight="medium" className="text-xs text-ink">
                    {amenity}
                  </AppText>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {/* Recorded Visits at This Mazar */}
        {visitsForSite.length > 0 ? (
          <View className="flex-col gap-3">
            <AppText weight="semibold" className="text-lg tracking-tight text-ink">
              Your Recorded Visits
            </AppText>
            {visitsForSite.map((v) => (
              <View
                key={v.id}
                className="flex-row items-center gap-3 rounded-xl border border-hairline bg-surface p-4"
              >
                <View className="flex-1 flex-col gap-0.5">
                  <AppText weight="medium" numeric className="text-base text-ink">
                    {v.visitedIsoDate} · {v.hijriFormatted}
                  </AppText>
                  <AppText className="text-sm text-muted" numberOfLines={2}>
                    {v.notes
                      ? v.notes
                      : v.accompaniedBy
                        ? v.accompaniedBy
                        : 'Safar visit recorded'}
                  </AppText>
                </View>
                <StatusPill label={`+${v.noorPointsEarned} NP`} tone="active" />
                <Pressable
                  onPress={() => onDeleteVisit(v.id)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Delete visit"
                  className="h-touch w-touch items-center justify-center rounded-lg active:bg-canvas"
                >
                  <Trash2 size={ICON_SIZE} color={TOKENS.muted} />
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>

      {/* Bottom Action Bar */}
      <View className="flex-row gap-3 border-t border-hairline bg-surface px-5 py-3">
        <Button
          label="Directions"
          variant="secondary"
          icon={Navigation}
          onPress={handleOpenDirections}
          className="flex-1"
        />
        <Button
          label={isVisited ? 'Log Another Visit' : 'Log Visit'}
          variant="primary"
          icon={CheckCircle2}
          onPress={() => {
            hapticSelection();
            onOpenLogVisit(site);
          }}
          className="flex-1"
        />
      </View>
    </View>
  );
};
