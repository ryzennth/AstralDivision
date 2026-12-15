import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

/**
 * Picu getaran haptic singkat (Heavy) saat berjalan di platform native Capacitor.
 */
export function triggerHeavyHaptic() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => {});
  } catch {
    // Abaikan jika plugin haptics tidak tersedia di perangkat
  }
}
