let sharedCtx: AudioContext | null = null;

/**
 * Plays a crisp, subtle mechanical split-flap click synthesized via Web Audio
 * API — zero external `.mp3` assets required. Silently no-ops if Web Audio is
 * unavailable or blocked before user interaction.
 */
export function playMechanicalClick(): void {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    if (!sharedCtx) sharedCtx = new AudioCtx();
    if (sharedCtx.state === 'suspended') {
      void sharedCtx.resume();
    }

    const now = sharedCtx.currentTime;
    const osc = sharedCtx.createOscillator();
    const gain = sharedCtx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.032);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.036);

    osc.connect(gain);
    gain.connect(sharedCtx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  } catch {
    // Ignore autoplay restrictions
  }
}
