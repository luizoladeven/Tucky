// Global singleton audio coordinator to ensure only one MiniDisc / preview track
// plays at a time across Profile, Feed, and Private Chat, and to cancel any
// in-flight async audio loads immediately when superseded or stopped.

let activeToken = 0;
let activeStopCallback: (() => void) | null = null;

export function claimExclusiveAudio(onStop: () => void): number {
  const prevStop = activeStopCallback;
  activeToken += 1;
  const myToken = activeToken;
  activeStopCallback = onStop;

  if (prevStop && prevStop !== onStop) {
    try {
      prevStop();
    } catch {
      // Ignore cleanup errors from unmounted players
    }
  }

  return myToken;
}

export function isExclusiveAudioTokenActive(token: number): boolean {
  return token > 0 && token === activeToken;
}

export function releaseExclusiveAudio(token: number): void {
  if (token === activeToken) {
    activeStopCallback = null;
  }
}

export function stopAllTuckyAudio(): void {
  activeToken += 1;
  const prevStop = activeStopCallback;
  activeStopCallback = null;
  if (prevStop) {
    try {
      prevStop();
    } catch {
      // Ignore cleanup errors
    }
  }
}
