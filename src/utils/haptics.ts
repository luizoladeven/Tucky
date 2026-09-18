/**
 * Haptic Feedback Helper for Tucky
 * Safely invokes navigator.vibrate when enabled by the user in settings,
 * with subtle tactile audio fallback for iOS Safari and restricted iframes.
 */

let audioCtx: AudioContext | null = null;

function playTactileClick() {
  try {
    if (typeof window === 'undefined') return;
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(40, audioCtx.currentTime + 0.025);
    gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.025);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.028);
  } catch {
    // Ignore audio context errors in restricted contexts
  }
}

export function triggerHaptic(enabled: boolean = true, pattern: number | number[] = 50) {
  // Check localStorage if enabled is not explicitly false
  if (enabled === false) return;
  try {
    if (typeof window !== 'undefined' && localStorage.getItem('tucky_haptic_enabled') === 'false') {
      return;
    }
  } catch {}

  let vibrated = false;
  try {
    if (typeof window !== 'undefined' && 'vibrate' in navigator && typeof navigator.vibrate === 'function') {
      vibrated = navigator.vibrate(pattern);
    }
  } catch {
    vibrated = false;
  }

  // Fallback for iOS WebKit / blocked iframe policy
  if (!vibrated) {
    playTactileClick();
  }
}

