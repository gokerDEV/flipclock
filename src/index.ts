/**
 * Zero-dependency accessible mechanical split-flap clock, countdown, and
 * stopwatch — resurrected from the 2012 jQuery/CSS3 `flipclock` plugin.
 *
 * Includes Safari-safe date parsing (`parseTargetDate`), automatic
 * `clearInterval` countdown completion (`createFlipClockController`),
 * synthesized mechanical click sound (`playMechanicalClick`), and the
 * `<flip-clock>` Web Component (`@goker/flipclock/element`).
 *
 * @example
 * ```ts
 * import { createFlipClockController } from "@goker/flipclock";
 *
 * const clock = createFlipClockController({
 *   mode: "countdown",
 *   target: "2027 01 01 00:00:00",
 *   onTick: (snap) => console.log(snap.segments),
 *   onComplete: () => console.log("Done!"),
 * });
 * clock.start();
 * ```
 *
 * @module
 */

export { playMechanicalClick } from './sound.js';
export {
  createFlipClockController,
  decomposeDuration,
  getClockSnapshot,
  padDigits,
  parseTargetDate,
} from './time.js';
export type {
  FlipClockController,
  FlipClockControllerOptions,
  FlipClockDateInput,
  FlipClockMode,
  FlipClockSegment,
  FlipClockSkin,
  FlipClockSnapshot,
} from './types.js';
