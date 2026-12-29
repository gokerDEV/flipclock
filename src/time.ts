import type {
  FlipClockController,
  FlipClockControllerOptions,
  FlipClockDateInput,
  FlipClockSegment,
  FlipClockSnapshot,
} from './types.js';

/**
 * Zero-pads a non-negative integer to at least `length` digits (default `2`).
 */
export function padDigits(value: number, length = 2): string {
  return String(Math.max(0, Math.floor(value))).padStart(length, '0');
}

/**
 * Parses a date input across all browsers including Safari (fixing PR #1).
 *
 * Supports:
 * - `Date` instances and epoch millisecond numbers
 * - Strict ISO-8601 strings with `T` or timezone (`2027-01-01T00:00:00Z`)
 * - Legacy space/dash/slash strings that Safari fails to parse natively:
 *   `"2027 08 18 12:00:00"`, `"2027-08-18 12:00:00"`, `"2027/08/18 12:00:00"`,
 *   and US `"MM/DD/YYYY HH:mm:ss"` (`"02/01/2027 00:00:00"`).
 *
 * Returns `null` if the input cannot be parsed into a valid `Date`.
 */
export function parseTargetDate(input: FlipClockDateInput | null | undefined): Date | null {
  if (input === null || input === undefined || input === '') return null;

  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? null : new Date(input.getTime());
  }

  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return null;
    const d = new Date(input);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const trimmed = String(input).trim();
  if (!trimmed) return null;

  // ISO-8601 strings containing T or explicit timezone offset parse reliably everywhere
  if (/^\d{4}-\d{2}-\d{2}T/i.test(trimmed)) {
    const iso = new Date(trimmed);
    return Number.isNaN(iso.getTime()) ? null : iso;
  }

  // YYYY[-/ ]MM[-/ ]DD([ T]HH:mm(:ss)?)? (fixes Safari Invalid Date from PR #1)
  const ymd = /^(\d{4})[-/\s](\d{1,2})[-/\s](\d{1,2})(?:[\sT]+(\d{1,2})(?::(\d{1,2}))?(?::(\d{1,2}))?)?$/.exec(
    trimmed
  );
  if (ymd) {
    const year = Number(ymd[1]);
    const month = Number(ymd[2]);
    const day = Number(ymd[3]);
    const hour = Number(ymd[4] ?? 0);
    const min = Number(ymd[5] ?? 0);
    const sec = Number(ymd[6] ?? 0);
    if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || min > 59 || sec > 59) {
      return null;
    }
    const d = new Date(year, month - 1, day, hour, min, sec);
    if (
      Number.isNaN(d.getTime()) ||
      d.getFullYear() !== year ||
      d.getMonth() !== month - 1 ||
      d.getDate() !== day
    ) {
      return null;
    }
    return d;
  }

  // Legacy US MM/DD/YYYY( HH:mm:ss)? format (used in 2012 index.html)
  const mdy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2})(?::(\d{1,2}))?(?::(\d{1,2}))?)?$/.exec(
    trimmed
  );
  if (mdy) {
    const month = Number(mdy[1]);
    const day = Number(mdy[2]);
    const year = Number(mdy[3]);
    const hour = Number(mdy[4] ?? 0);
    const min = Number(mdy[5] ?? 0);
    const sec = Number(mdy[6] ?? 0);
    if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || min > 59 || sec > 59) {
      return null;
    }
    const d = new Date(year, month - 1, day, hour, min, sec);
    if (
      Number.isNaN(d.getTime()) ||
      d.getFullYear() !== year ||
      d.getMonth() !== month - 1 ||
      d.getDate() !== day
    ) {
      return null;
    }
    return d;
  }

  const fallback = new Date(trimmed);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

/**
 * Decomposes a non-negative duration in milliseconds into `{ days, hours, minutes, seconds }`.
 */
export function decomposeDuration(ms: number): {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
} {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { days, hours, minutes, seconds };
}

/**
 * Computes a deterministic {@link FlipClockSnapshot} for any mode at a given
 * reference timestamp (`nowMs`).
 */
export function getClockSnapshot(
  options: {
    mode: 'clock' | 'countdown' | 'stopwatch';
    targetMs?: number | null;
    elapsedMs?: number;
    hour12?: boolean;
    showDays?: boolean;
  },
  nowMs: number = Date.now()
): FlipClockSnapshot {
  if (options.mode === 'countdown') {
    const remainingMs =
      typeof options.targetMs === 'number' ? Math.max(0, options.targetMs - nowMs) : 0;
    const completed = remainingMs <= 0;
    const displayMs = Math.ceil(remainingMs / 1000) * 1000;
    const { days, hours, minutes, seconds } = decomposeDuration(displayMs);
    const segments: FlipClockSegment[] = [];
    if (options.showDays || days > 0) {
      segments.push({ key: 'days', label: 'Days', value: padDigits(days) });
    }
    segments.push(
      { key: 'hours', label: 'Hours', value: padDigits(hours) },
      { key: 'minutes', label: 'Min', value: padDigits(minutes) },
      { key: 'seconds', label: 'Sec', value: padDigits(seconds) }
    );
    return {
      mode: 'countdown',
      segments,
      remainingMs,
      elapsedMs: 0,
      completed,
    };
  }

  if (options.mode === 'stopwatch') {
    const elapsedMs = Math.max(0, options.elapsedMs ?? 0);
    const { days, hours, minutes, seconds } = decomposeDuration(elapsedMs);
    const segments: FlipClockSegment[] = [];
    if (options.showDays || days > 0) {
      segments.push({ key: 'days', label: 'Days', value: padDigits(days) });
    }
    segments.push(
      { key: 'hours', label: 'Hours', value: padDigits(hours) },
      { key: 'minutes', label: 'Min', value: padDigits(minutes) },
      { key: 'seconds', label: 'Sec', value: padDigits(seconds) }
    );
    return {
      mode: 'stopwatch',
      segments,
      remainingMs: 0,
      elapsedMs,
      completed: false,
    };
  }

  // Live wall clock mode
  const d = new Date(nowMs);
  let hours = d.getHours();
  let meridiem: 'AM' | 'PM' | undefined;
  if (options.hour12) {
    meridiem = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
  }

  return {
    mode: 'clock',
    segments: [
      { key: 'hours', label: 'Hours', value: padDigits(hours) },
      { key: 'minutes', label: 'Min', value: padDigits(d.getMinutes()) },
      { key: 'seconds', label: 'Sec', value: padDigits(d.getSeconds()) },
    ],
    remainingMs: 0,
    elapsedMs: 0,
    completed: false,
    meridiem,
  };
}

/**
 * Creates a headless flip clock timer controller with automatic `clearInterval`
 * cleanup when countdown mode reaches zero (fixing Issue #2) and full
 * `start` / `stop` / `reset` lifecycle control.
 */
export function createFlipClockController(
  options: FlipClockControllerOptions = {}
): FlipClockController {
  const mode = options.mode ?? 'clock';
  const intervalMs = Math.max(50, options.intervalMs ?? 1000);
  const parsedTarget = options.target !== undefined ? parseTargetDate(options.target) : null;
  const durationMs =
    typeof options.seconds === 'number' && options.seconds >= 0
      ? Math.round(options.seconds * 1000)
      : null;

  let timer: ReturnType<typeof setTimeout> | null = null;
  let running = false;
  let targetMs: number | null =
    mode === 'countdown'
      ? parsedTarget
        ? parsedTarget.getTime()
        : durationMs !== null
          ? Date.now() + durationMs
          : null
      : null;
  let stopwatchStartMs = Date.now();
  let accumulatedElapsedMs = 0;
  let completedFired = false;

  const compute = (): FlipClockSnapshot => {
    const now = Date.now();
    const elapsedMs =
      mode === 'stopwatch'
        ? accumulatedElapsedMs + (running ? now - stopwatchStartMs : 0)
        : 0;
    return getClockSnapshot(
      {
        mode,
        targetMs,
        elapsedMs,
        hour12: options.hour12,
        showDays: options.showDays,
      },
      now
    );
  };

  let snapshot = compute();

  const stop = (): void => {
    if (running) {
      if (mode === 'stopwatch') {
        accumulatedElapsedMs += Date.now() - stopwatchStartMs;
      }
      running = false;
    }
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const computeNextDelay = (snap: FlipClockSnapshot): number => {
    // Respect explicit fast test intervals (< 1000ms) directly
    if (intervalMs < 1000) return intervalMs;

    const cushion = 15;
    if (mode === 'countdown') {
      const displayedSec = Math.ceil(snap.remainingMs / 1000);
      const nextBoundaryMs = Math.max(0, (displayedSec - 1) * 1000);
      const msUntilChange = Math.max(0, snap.remainingMs - nextBoundaryMs);
      return Math.min(intervalMs + cushion, msUntilChange + cushion);
    }

    if (mode === 'stopwatch') {
      const rem = 1000 - (snap.elapsedMs % 1000);
      return rem + cushion;
    }

    // Live wall clock aligned to exact second boundary
    const rem = 1000 - (Date.now() % 1000);
    return rem + cushion;
  };

  const scheduleNext = (): void => {
    if (!running) return;
    const delay = computeNextDelay(snapshot);
    timer = setTimeout(() => {
      timer = null;
      if (!running) return;
      tick();
      scheduleNext();
    }, delay);
  };

  const tick = (): void => {
    snapshot = compute();
    options.onTick?.(snapshot);

    // Issue #2: automatically clear timer once countdown reaches zero
    if (mode === 'countdown' && snapshot.completed) {
      stop();
      if (!completedFired) {
        completedFired = true;
        options.onComplete?.(snapshot);
      }
    }
  };

  const start = (): void => {
    if (running) return;
    if (mode === 'countdown' && completedFired) return;

    running = true;
    if (mode === 'stopwatch') {
      stopwatchStartMs = Date.now();
    } else if (mode === 'countdown' && !parsedTarget && durationMs !== null && snapshot.remainingMs > 0) {
      targetMs = Date.now() + snapshot.remainingMs;
    }

    tick();
    if (!running) return;
    scheduleNext();
  };

  const reset = (): void => {
    stop();
    completedFired = false;
    accumulatedElapsedMs = 0;
    stopwatchStartMs = Date.now();
    if (mode === 'countdown') {
      targetMs = parsedTarget
        ? parsedTarget.getTime()
        : durationMs !== null
          ? Date.now() + durationMs
          : null;
    }
    snapshot = compute();
    options.onTick?.(snapshot);
  };

  return {
    start,
    stop,
    reset,
    isRunning: () => running,
    getSnapshot: () => snapshot,
  };
}
