import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import {
  ArrowLeft,
  ChevronRight,
  Flame,
  RotateCcw,
} from 'lucide-react-native';
import { AppText } from '../components/ui/AppText';
import { cn } from '../components/ui/cn';
import {
  STARTER_TASBEEH_PRESETS,
  TasbeehPreset,
} from '../components/home/TasbeehCounterModal';
import { hapticImpactLight, hapticSelection } from '../services/haptics';
import { ICON_SIZE, TOKENS } from '../theme/tokens';

interface Props {
  onBack: () => void;
  activeTasbeeh: TasbeehPreset;
  presets?: TasbeehPreset[];
  onSelectTasbeeh: (preset: TasbeehPreset) => void;
  currentCount: number;
  onTapCount: () => void;
  onResetCount: () => void;
  streakDays: number;
}

const HEATMAP_CELLS = [1, 2, 3, 1, 4, 3, 2, 3, 4, 1, 3, 4];

export const TasbeehCounterScreen: React.FC<Props> = ({
  onBack,
  activeTasbeeh,
  presets = STARTER_TASBEEH_PRESETS,
  onSelectTasbeeh,
  currentCount,
  onTapCount,
  onResetCount,
  streakDays,
}) => {
  const [showLibrary, setShowLibrary] = useState(false);
  const progressPct = Math.min(
    100,
    Math.round((currentCount / Math.max(1, activeTasbeeh.goal)) * 100),
  );

  const handleTap = () => {
    hapticImpactLight();
    onTapCount();
  };

  return (
    <View className="flex-1 bg-canvas">
      {/* Top Header */}
      <View className="flex-row items-center justify-between px-5 pt-3 pb-3 gap-3">
        <Pressable
          onPress={() => (showLibrary ? setShowLibrary(false) : onBack())}
          hitSlop={8}
          className="min-h-touch min-w-touch rounded-full bg-surface border border-hairline items-center justify-center active:opacity-75"
        >
          <ArrowLeft size={ICON_SIZE} color={TOKENS.ink} />
        </Pressable>

        <View className="flex-1">
          <AppText
            className="text-lg font-inter-semibold tracking-tight text-ink"
            numberOfLines={1}
          >
            {showLibrary ? 'Tasbeeh Library' : activeTasbeeh.title}
          </AppText>
          <AppText className="text-xs text-muted" numberOfLines={1}>
            {showLibrary ? 'Select a tasbeeh preset' : activeTasbeeh.subtitle}
          </AppText>
        </View>

        {!showLibrary && (
          <Pressable
            onPress={() => {
              hapticSelection();
              onResetCount();
            }}
            hitSlop={8}
            className="min-h-touch flex-row items-center gap-1.5 rounded-full bg-surface border border-hairline px-3.5 py-2 active:opacity-75"
          >
            <RotateCcw size={14} color={TOKENS.muted} />
            <AppText className="text-xs font-inter-medium text-ink">
              Reset
            </AppText>
          </Pressable>
        )}
      </View>

      {showLibrary ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerClassName="px-5 pb-8 gap-3"
        >
          {presets.map((preset) => {
            const isSelected = preset.id === activeTasbeeh.id;
            return (
              <Pressable
                key={preset.id}
                onPress={() => {
                  hapticSelection();
                  onSelectTasbeeh(preset);
                  setShowLibrary(false);
                }}
                className={cn(
                  'rounded-xl bg-surface border p-4 gap-2 active:opacity-85',
                  isSelected ? 'border-brand' : 'border-hairline',
                )}
              >
                <View className="flex-row items-center justify-between gap-2">
                  <AppText className="text-base font-inter-medium text-ink flex-1">
                    {preset.title}
                  </AppText>
                  <View className="rounded-full bg-slate-100 px-2.5 py-0.5">
                    <AppText className="text-xs font-inter-medium text-slate-700 tabular-nums">
                      Goal {preset.goal}
                    </AppText>
                  </View>
                </View>

                <AppText
                  className="font-kanz text-xl leading-loose text-ink text-right"
                  style={{ writingDirection: 'rtl' }}
                >
                  {preset.arabic}
                </AppText>

                <AppText className="text-sm text-muted">{preset.subtitle}</AppText>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : (
        <View className="flex-1 px-5 pb-8 justify-between">
          {/* Center Sacred Counter Area */}
          <View className="flex-1 justify-center items-center gap-6">
            <AppText
              className="font-kanz text-2xl leading-loose text-ink text-center px-4"
              style={{ writingDirection: 'rtl' }}
            >
              {activeTasbeeh.arabic}
            </AppText>

            <View className="items-center gap-1">
              <AppText className="text-5xl font-inter-semibold text-ink tabular-nums">
                {currentCount}
              </AppText>
              <AppText className="text-sm text-muted tabular-nums">
                of {activeTasbeeh.goal}
              </AppText>
            </View>

            {/* Progress Bar */}
            <View className="w-full max-w-xs h-2 rounded-full bg-hairline overflow-hidden">
              <View
                style={{ width: `${progressPct}%` }}
                className="h-full rounded-full bg-brand"
              />
            </View>
          </View>

          {/* Bottom Action Controls */}
          <View className="gap-4">
            <Pressable
              onPress={handleTap}
              className="w-full rounded-2xl bg-brand py-5 items-center justify-center active:opacity-90"
            >
              <AppText className="text-base font-inter-semibold tracking-wider text-white">
                TAP
              </AppText>
            </Pressable>

            <View className="rounded-xl bg-surface border border-hairline p-4 flex-row items-center justify-between">
              <View className="flex-row items-center gap-1">
                {HEATMAP_CELLS.map((lvl, idx) => (
                  <View
                    key={idx}
                    className={cn(
                      'w-2.5 h-2.5 rounded-sm',
                      lvl === 4
                        ? 'bg-brand'
                        : lvl === 3
                          ? 'bg-slate-600'
                          : lvl === 2
                            ? 'bg-slate-400'
                            : 'bg-slate-200',
                    )}
                  />
                ))}
              </View>

              <View className="flex-row items-center gap-1.5">
                <Flame size={14} color={TOKENS.muted} />
                <AppText className="text-xs font-inter-medium text-ink tabular-nums">
                  {streakDays}-day streak
                </AppText>
              </View>
            </View>

            <Pressable
              onPress={() => setShowLibrary(true)}
              className="min-h-touch flex-row items-center justify-center gap-1 active:opacity-75"
            >
              <AppText className="text-sm font-inter-medium text-ink">
                Switch tasbeeh
              </AppText>
              <ChevronRight size={16} color={TOKENS.muted} />
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
};
