/**
 * Color tokens mirrored from tailwind.config.js for props that cannot take a
 * className (e.g. Lucide icon `color`, TextInput `placeholderTextColor`).
 */
export const TOKENS = {
  canvas: '#F6F7F9',
  surface: '#FFFFFF',
  hairline: '#E5E7EB',
  ink: '#0F172A',
  muted: '#64748B',
  placeholder: '#94A3B8',
  brand: '#18181B',
  cobalt: '#2563EB',
  white: '#FFFFFF',
  danger: '#B91C1C',
  success: '#047857',
} as const;

export const ICON_SIZE = 20;
