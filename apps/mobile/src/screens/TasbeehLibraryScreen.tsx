import React from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { ChevronRight, Play } from 'lucide-react-native';
import { TasbeehPreset } from '../components/home/TasbeehCounterModal';
import { AppText } from '../components/ui/AppText';
import { Button } from '../components/ui/Button';
import { SectionLabel, StatusPill } from '../components/ui/Primitives';
import { ScreenHeader } from '../components/ui/ScreenHeader';
import { hapticSelection } from '../services/haptics';
import { ICON_SIZE, TOKENS } from '../theme/tokens';

interface Props {
  presets: TasbeehPreset[];
  activeTasbeeh: TasbeehPreset;
  tasbeehCount: number;
  streakDays: number;
  onOpenCounter: () => void;
  onSelectPreset: (preset: TasbeehPreset) => void;
  onBack: () => void;
}

export const TasbeehLibraryScreen: React.FC<Props> = ({
  presets,
  activeTasbeeh,
  tasbeehCount,
  streakDays,
  onOpenCounter,
  onSelectPreset,
  onBack,
}) => {
  return (
    <View className="flex-1 flex-col bg-canvas">
      <ScreenHeader
        title="Tasbeeh Library"
        subtitle="Curated occasion dhikr & counter"
        onBack={onBack}
      />

      <FlatList<TasbeehPreset>
        data={presets}
        keyExtractor={(item: TasbeehPreset) => item.id}
        contentContainerClassName="px-5 pt-4 pb-10 gap-3"
        ListHeaderComponent={
          <View className="flex-col gap-4 pb-1">
            <View className="flex-col gap-3 rounded-xl border border-hairline bg-surface p-5">
              <View className="flex-row items-center justify-between">
                <SectionLabel>Active Tasbeeh</SectionLabel>
                <StatusPill label={`${streakDays}d streak`} tone="active" />
              </View>

              <View className="flex-col gap-0.5">
                <AppText weight="semibold" className="text-lg text-ink">
                  {activeTasbeeh.title}
                </AppText>
                <AppText numeric className="text-sm text-muted">
                  {tasbeehCount} of {activeTasbeeh.goal} counts completed
                </AppText>
              </View>

              <Button
                label="Open Counter"
                variant="primary"
                icon={Play}
                onPress={() => {
                  hapticSelection();
                  onOpenCounter();
                }}
              />
            </View>

            <SectionLabel>All Presets</SectionLabel>
          </View>
        }
        renderItem={({ item }: { item: TasbeehPreset }) => {
          const selected = item.id === activeTasbeeh.id;
          return (
            <Pressable
              onPress={() => {
                hapticSelection();
                onSelectPreset(item);
              }}
              className="flex-row items-center gap-3 rounded-xl border border-hairline bg-surface p-4 active:bg-canvas"
            >
              <View className="flex-1 flex-col gap-0.5">
                <AppText weight="medium" className="text-base text-ink" numberOfLines={1}>
                  {item.title}
                </AppText>
                <AppText numeric className="text-sm text-muted" numberOfLines={1}>
                  {item.occasion} · Goal {item.goal}
                </AppText>
              </View>
              {selected ? (
                <StatusPill label="Current" tone="active" />
              ) : (
                <ChevronRight size={ICON_SIZE} color={TOKENS.muted} />
              )}
            </Pressable>
          );
        }}
      />
    </View>
  );
};
