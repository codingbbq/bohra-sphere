import React, { useMemo } from 'react';
import { FlatList, Pressable, Share, View } from 'react-native';
import { Award, CheckCircle2, Lock, Share2, Trash2 } from 'lucide-react-native';
import {
  computeZiyaratBadges,
  WORLDWIDE_ZIYARATS,
  ZiyaratBadge,
  ZiyaratSite,
  ZiyaratVisitLog,
} from '@bohra-sphere/shared-types';
import { hapticSelection } from '../../services/haptics';
import { ICON_SIZE, TOKENS } from '../../theme/tokens';
import { AppText } from '../ui/AppText';
import { Button } from '../ui/Button';
import { SectionLabel, StatusPill } from '../ui/Primitives';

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
  const badges = useMemo(() => computeZiyaratBadges(visits, sites), [visits, sites]);
  const uniqueVisitedIds = useMemo(() => new Set(visits.map((v) => v.siteId)), [visits]);

  const countriesCount = useMemo(() => {
    const set = new Set<string>();
    for (const v of visits) {
      const site = sites.find((s) => s.id === v.siteId);
      if (site) set.add(site.country);
    }
    return set.size;
  }, [visits, sites]);

  const totalNp = useMemo(
    () => visits.reduce((sum, v) => sum + v.noorPointsEarned, 0),
    [visits],
  );

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  const handleSharePassport = async () => {
    hapticSelection();
    try {
      await Share.share({
        message: `Bohra Sphere Safar Passport: ${uniqueVisitedIds.size} of ${sites.length} Mazars visited across ${countriesCount} countries (${unlockedCount} milestones unlocked).`,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  return (
    <FlatList<ZiyaratVisitLog>
      data={visits}
      keyExtractor={(item: ZiyaratVisitLog) => item.id}
      contentContainerClassName="px-5 pt-4 pb-10 gap-4"
      ListHeaderComponent={
        <View className="flex-col gap-4">
          {/* Summary Metrics Card */}
          <View className="flex-col gap-4 rounded-xl border border-hairline bg-surface p-5">
            <View className="flex-row items-center justify-between">
              <View className="flex-col gap-0.5">
                <SectionLabel>Safar Passport</SectionLabel>
                <AppText weight="semibold" className="text-lg tracking-tight text-ink">
                  Pilgrimage Ledger
                </AppText>
              </View>
              <Button
                label="Share"
                variant="secondary"
                icon={Share2}
                onPress={handleSharePassport}
              />
            </View>

            <View className="flex-row gap-3">
              <View className="flex-1 flex-col gap-1 rounded-lg border border-hairline bg-canvas p-3">
                <AppText weight="semibold" numeric className="text-lg text-ink">
                  {uniqueVisitedIds.size}/{sites.length}
                </AppText>
                <AppText weight="medium" className="text-xs text-muted">
                  Mazars
                </AppText>
              </View>
              <View className="flex-1 flex-col gap-1 rounded-lg border border-hairline bg-canvas p-3">
                <AppText weight="semibold" numeric className="text-lg text-ink">
                  {countriesCount}
                </AppText>
                <AppText weight="medium" className="text-xs text-muted">
                  Countries
                </AppText>
              </View>
              <View className="flex-1 flex-col gap-1 rounded-lg border border-hairline bg-canvas p-3">
                <AppText weight="semibold" numeric className="text-lg text-ink">
                  {totalNp}
                </AppText>
                <AppText weight="medium" className="text-xs text-muted">
                  Noor Points
                </AppText>
              </View>
            </View>
          </View>

          {/* Milestones (3-Data-Point Rows) */}
          <View className="flex-row items-center justify-between pt-1">
            <AppText weight="semibold" className="text-lg tracking-tight text-ink">
              Milestones
            </AppText>
            <AppText weight="medium" numeric className="text-xs text-muted">
              {unlockedCount} of {badges.length} unlocked
            </AppText>
          </View>

          <View className="flex-col gap-3">
            {badges.map((badge: ZiyaratBadge) => (
              <View
                key={badge.id}
                className="flex-row items-center gap-3 rounded-xl border border-hairline bg-surface p-4"
              >
                <View className="h-10 w-10 items-center justify-center rounded-lg border border-hairline bg-canvas">
                  {badge.unlocked ? (
                    <Award size={ICON_SIZE} color={TOKENS.ink} />
                  ) : (
                    <Lock size={ICON_SIZE} color={TOKENS.muted} />
                  )}
                </View>
                <View className="flex-1 flex-col gap-0.5">
                  <AppText weight="medium" className="text-base text-ink" numberOfLines={1}>
                    {badge.title}
                  </AppText>
                  <AppText className="text-sm text-muted" numberOfLines={1}>
                    {badge.subtitle}
                  </AppText>
                </View>
                <StatusPill
                  label={badge.unlocked ? 'Unlocked' : badge.progressText}
                  tone={badge.unlocked ? 'active' : 'neutral'}
                />
              </View>
            ))}
          </View>

          <View className="flex-row items-center justify-between pt-2">
            <AppText weight="semibold" className="text-lg tracking-tight text-ink">
              Visit History
            </AppText>
            <AppText weight="medium" numeric className="text-xs text-muted">
              {visits.length} {visits.length === 1 ? 'entry' : 'entries'}
            </AppText>
          </View>
        </View>
      }
      ListEmptyComponent={
        <View className="flex-col items-center gap-2 rounded-xl border border-hairline bg-surface p-6">
          <CheckCircle2 size={ICON_SIZE} color={TOKENS.muted} />
          <AppText weight="medium" className="text-base text-ink">
            No visits recorded yet
          </AppText>
          <AppText className="text-center text-sm text-muted">
            Select any Mazar in the Directory to log a visit and record your Safar stamp.
          </AppText>
        </View>
      }
      renderItem={({ item }: { item: ZiyaratVisitLog }) => {
        const site = sites.find((s) => s.id === item.siteId);
        return (
          <Pressable
            onPress={() => {
              if (site) onSelectSite(site);
            }}
            className="flex-row items-center gap-3 rounded-xl border border-hairline bg-surface p-4 active:bg-canvas"
          >
            <View className="flex-1 flex-col gap-0.5">
              <AppText weight="medium" className="text-base text-ink" numberOfLines={1}>
                {site ? site.name : item.siteSlug}
              </AppText>
              <AppText numeric className="text-sm text-muted" numberOfLines={1}>
                {item.visitedIsoDate} · {item.hijriFormatted}
              </AppText>
            </View>
            <StatusPill label={`+${item.noorPointsEarned} NP`} tone="active" />
            <Pressable
              onPress={() => onDeleteVisit(item.id)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Delete visit"
              className="h-touch w-touch items-center justify-center rounded-lg active:bg-canvas"
            >
              <Trash2 size={ICON_SIZE} color={TOKENS.muted} />
            </Pressable>
          </Pressable>
        );
      }}
    />
  );
};
