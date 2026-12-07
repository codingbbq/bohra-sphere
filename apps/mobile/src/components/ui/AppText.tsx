import React from 'react';
import { Text, TextProps } from 'react-native';
import { cn } from './cn';

type Weight = 'regular' | 'medium' | 'semibold';

const WEIGHT_FONT: Record<Weight, string> = {
  regular: 'font-inter',
  medium: 'font-inter-medium',
  semibold: 'font-inter-semibold',
};

interface AppTextProps extends TextProps {
  weight?: Weight;
  /** Applies tabular-nums for numbers, dates, IDs and counts. */
  numeric?: boolean;
  className?: string;
}

/**
 * Inter-based text primitive. Maps weight to the loaded Inter font file so
 * Android renders true medium/semibold weights.
 */
export function AppText({
  weight = 'regular',
  numeric = false,
  className,
  ...rest
}: AppTextProps): React.JSX.Element {
  return (
    <Text
      className={cn('text-sm text-ink', WEIGHT_FONT[weight], numeric && 'tabular-nums', className)}
      {...rest}
    />
  );
}
