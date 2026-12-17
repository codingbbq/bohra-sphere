import * as Haptics from 'expo-haptics';

/** Haptics wrapped in try/catch: simulators and web targets may not support them. */
export function hapticSelection(): void {
  try {
    void Haptics.selectionAsync();
  } catch {
    // Unsupported platform
  }
}

export function hapticSuccess(): void {
  try {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // Unsupported platform
  }
}

export function hapticImpactLight(): void {
  try {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // Unsupported platform
  }
}
