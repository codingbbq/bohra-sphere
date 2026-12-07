import React from 'react';
import { Pressable, TextInput, TextInputProps, View } from 'react-native';
import { TOKENS } from '../../theme/tokens';
import { AppText } from './AppText';
import { cn } from './cn';

type Tone = 'active' | 'neutral' | 'danger' | 'warning';

const PILL_TONE: Record<Tone, { box: string; text: string }> = {
  active: { box: 'bg-emerald-50', text: 'text-emerald-800' },
  neutral: { box: 'bg-slate-100', text: 'text-slate-700' },
  danger: { box: 'bg-red-50', text: 'text-red-800' },
  warning: { box: 'bg-amber-50', text: 'text-amber-800' },
};

export function StatusPill({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  return (
    <View className={cn('rounded-full px-2.5 py-1', PILL_TONE[tone].box)}>
      <AppText weight="medium" numeric className={cn('text-xs', PILL_TONE[tone].text)}>
        {label}
      </AppText>
    </View>
  );
}

interface ChipProps {
  label: string;
  active: boolean;
  onPress: () => void;
}

/** Horizontal filter chip (rounded-full px-3.5 py-1.5 text-sm) with 44px touch target. */
export function Chip({ label, active, onPress }: ChipProps): React.JSX.Element {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      className="min-h-touch justify-center"
    >
      <View
        className={cn(
          'rounded-full border px-3.5 py-1.5',
          active ? 'border-brand bg-brand' : 'border-hairline bg-surface',
        )}
      >
        <AppText weight="medium" className={cn('text-sm', active ? 'text-white' : 'text-ink')}>
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}

interface FormFieldProps extends TextInputProps {
  label: string;
  hint?: string;
  className?: string;
}

export function FormField({
  label,
  hint,
  className,
  multiline,
  ...inputProps
}: FormFieldProps): React.JSX.Element {
  return (
    <View className={cn('gap-1.5', className)}>
      <AppText weight="medium" className="text-xs uppercase tracking-wider text-muted">
        {label}
      </AppText>
      <TextInput
        placeholderTextColor={TOKENS.placeholder}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        className={cn(
          'min-h-touch rounded-lg border border-hairline bg-surface px-3.5 py-2.5 font-inter text-base text-ink',
          multiline && 'min-h-24',
        )}
        {...inputProps}
      />
      {hint ? <AppText className="text-xs text-muted">{hint}</AppText> : null}
    </View>
  );
}

export function SectionLabel({ children }: { children: string }) {
  return (
    <AppText weight="medium" className="text-xs uppercase tracking-wider text-muted">
      {children}
    </AppText>
  );
}
