/**
 * Operating mode of a flip clock instance.
 *
 * - `'clock'` — Live local wall clock (`HH:MM:SS`, 24-hour or 12-hour).
 * - `'countdown'` — Counts down to a target date or from a duration in seconds, automatically stopping at `00:00:00`.
 * - `'stopwatch'` — Counts elapsed time upward from `00:00:00`.
 */
export type FlipClockMode = 'clock' | 'countdown' | 'stopwatch';

/**
 * Built-in visual skin names for `<flip-clock>`.
 */
export type FlipClockSkin = 'classic-2012' | 'modern' | 'minimal' | (string & {});

/**
 * Date input accepted by {@link parseTargetDate} and countdown mode.
 */
export type FlipClockDateInput = Date | number | string;

/**
 * Individual rendered time segment (e.g. Days, Hours, Minutes, Seconds).
 */
export interface FlipClockSegment {
  /** Machine key for the segment (`days`, `hours`, `minutes`, `seconds`). */
  readonly key: 'days' | 'hours' | 'minutes' | 'seconds';
  /** Human-readable unit label displayed below the flap card. */
  readonly label: string;
  /** Zero-padded string digits rendered on the card (e.g. `"09"`). */
  readonly value: string;
}

/**
 * Snapshot computed on every tick by {@link getClockSnapshot}.
 */
export interface FlipClockSnapshot {
  /** Active clock mode. */
  readonly mode: FlipClockMode;
  /** Ordered list of visible segments to render. */
  readonly segments: FlipClockSegment[];
  /** Remaining milliseconds (`0` when finished or not in countdown mode). */
  readonly remainingMs: number;
  /** Elapsed milliseconds (in stopwatch mode). */
  readonly elapsedMs: number;
  /** Whether a countdown has reached `00:00:00`. */
  readonly completed: boolean;
  /** Optional `"AM"` / `"PM"` indicator when `hour12` is enabled in clock mode. */
  readonly meridiem?: 'AM' | 'PM';
}

/**
 * Configuration options for {@link createFlipClockController}.
 */
export interface FlipClockControllerOptions {
  /** Operating mode (`'clock'`, `'countdown'`, or `'stopwatch'`). Defaults to `'clock'`. */
  mode?: FlipClockMode;
  /** Target date/timestamp/string for `'countdown'` mode (supports Safari-safe formats). */
  target?: FlipClockDateInput;
  /** Duration in seconds for `'countdown'` mode (alternative to `target`). */
  seconds?: number;
  /** Use 12-hour format with AM/PM in `'clock'` mode. Defaults to `false`. */
  hour12?: boolean;
  /** Show the `days` segment in `'countdown'` mode (always shown when days > 0). */
  showDays?: boolean;
  /** Tick interval in milliseconds. Defaults to `1000`. */
  intervalMs?: number;
  /** Called on every snapshot update. */
  onTick?: (snapshot: FlipClockSnapshot) => void;
  /** Called once when a countdown reaches zero and automatically clears its interval. */
  onComplete?: (snapshot: FlipClockSnapshot) => void;
}

/**
 * Imperative handle returned by {@link createFlipClockController}.
 */
export interface FlipClockController {
  /** Starts or resumes the interval timer. */
  start(): void;
  /** Stops/clears the active interval timer (`clearInterval`). */
  stop(): void;
  /** Resets stopwatch or duration-based countdown back to its initial value. */
  reset(): void;
  /** Returns whether the internal interval timer is currently active. */
  isRunning(): boolean;
  /** Returns the latest {@link FlipClockSnapshot}. */
  getSnapshot(): FlipClockSnapshot;
}
