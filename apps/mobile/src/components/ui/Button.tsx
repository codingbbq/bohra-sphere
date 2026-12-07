import React from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { ICON_SIZE, TOKENS } from '../../theme/tokens';
import { AppText } from './AppText';
import { cn } from './cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: LucideIcon;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
  accessibilityLabel?: string;
}

const CONTAINER: Record<Variant, string> = {
  primary: 'bg-brand border border-brand',
  secondary: 'bg-surface border border-hairline',
  ghost: 'bg-transparent border border-transparent',
  danger: 'bg-surface border border-red-200',
};

const LABEL: Record<Variant, string> = {
  primary: 'text-white',
  secondary: 'text-ink',
  ghost: 'text-ink',
  danger: 'text-red-700',
};

const ICON_COLOR: Record<Variant, string> = {
  primary: TOKENS.white,
  secondary: TOKENS.ink,
  ghost: TOKENS.ink,
  danger: TOKENS.danger,
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon: Icon,
  disabled = false,
  loading = false,
  className,
  accessibilityLabel,
}: ButtonProps): React.JSX.Element {
  const inactive = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: inactive }}
      className={cn(
        'min-h-touch flex-row items-center justify-center gap-2 rounded-lg px-4 py-2.5 active:opacity-80',
        CONTAINER[variant],
        inactive && 'opacity-50',
        className,
      )}
    >
      {loading ? (
        <ActivityIndicator size="small" color={ICON_COLOR[variant]} />
      ) : Icon ? (
        <Icon size={ICON_SIZE} color={ICON_COLOR[variant]} />
      ) : null}
      <View className="flex-shrink">
        <AppText weight="medium" className={cn('text-sm', LABEL[variant])} numberOfLines={1}>
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}
