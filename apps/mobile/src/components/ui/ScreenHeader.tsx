import React from 'react';
import { Pressable, View } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { ICON_SIZE, TOKENS } from '../../theme/tokens';
import { AppText } from './AppText';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
}

/** Top header for stack sub-pages: back chevron, title, optional right action. */
export function ScreenHeader({
  title,
  subtitle,
  onBack,
  right,
}: ScreenHeaderProps): React.JSX.Element {
  return (
    <View className="flex-row items-center gap-2 border-b border-hairline bg-surface px-3 py-2">
      {onBack ? (
        <Pressable
          onPress={onBack}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          className="h-touch w-touch items-center justify-center rounded-lg active:bg-canvas"
        >
          <ChevronLeft size={ICON_SIZE} color={TOKENS.ink} />
        </Pressable>
      ) : (
        <View className="w-2" />
      )}
      <View className="flex-1">
        <AppText weight="semibold" className="text-base text-ink" numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText className="text-xs text-muted" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right ? <View className="flex-row items-center">{right}</View> : null}
    </View>
  );
}

interface IconButtonProps {
  icon: React.ComponentType<{ size?: number; color?: string }>;
  onPress: () => void;
  accessibilityLabel: string;
  color?: string;
}

export function IconButton({
  icon: Icon,
  onPress,
  accessibilityLabel,
  color = TOKENS.muted,
}: IconButtonProps): React.JSX.Element {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      className="h-touch w-touch items-center justify-center rounded-lg active:bg-canvas"
    >
      <Icon size={ICON_SIZE} color={color} />
    </Pressable>
  );
}
