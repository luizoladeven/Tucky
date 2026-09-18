/**
 * Haptic Feedback Helper for Tucky
 * Safely invokes navigator.vibrate when enabled by the user in settings.
 */

export function triggerHaptic(enabled: boolean, pattern: number | number[] = 25) {
  if (!enabled) return;
  try {
    if (typeof window !== 'undefined' && 'vibrate' in navigator && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore environments where vibrate is restricted or unsupported
  }
}
