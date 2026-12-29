import { useCallback, useEffect, useRef, useState } from 'react';

export type FlipClockMode = 'clock' | 'countdown' | 'stopwatch';

export interface FlipSegment {
  key: 'days' | 'hours' | 'minutes' | 'seconds';
  label: string;
  value: string;
}

export interface UseFlipClockOptions {
  mode?: FlipClockMode;
  target?: Date | number | string;
  seconds?: number;
  hour12?: boolean;
  showDays?: boolean;
  autoStart?: boolean;
  onComplete?: () => void;
}

function pad(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

function parseDateSafe(input?: Date | number | string): number | null {
  if (input === undefined || input === '') return null;
  if (input instanceof Date) return Number.isNaN(input.getTime()) ? null : input.getTime();
  if (typeof input === 'number') return Number.isFinite(input) ? input : null;
  const s = input.trim();
  if (/^\d{4}-\d{2}-\d{2}T/i.test(s)) {
    const t = Date.parse(s);
    return Number.isNaN(t) ? null : t;
  }
  const ymd = /^(\d{4})[-/\s](\d{1,2})[-/\s](\d{1,2})(?:[\sT]+(\d{1,2})(?::(\d{1,2}))?(?::(\d{1,2}))?)?$/.exec(s);
  if (ymd) {
    return new Date(
      Number(ymd[1]),
      Number(ymd[2]) - 1,
      Number(ymd[3]),
      Number(ymd[4] ?? 0),
      Number(ymd[5] ?? 0),
      Number(ymd[6] ?? 0)
    ).getTime();
  }
  const parsed = Date.parse(s);
  return Number.isNaN(parsed) ? null : parsed;
}

function toSegments(totalMs: number, showDays?: boolean): FlipSegment[] {
  const sec = Math.max(0, Math.floor(totalMs / 1000));
  const days = Math.floor(sec / 86400);
  const hours = Math.floor((sec % 86400) / 3600);
  const minutes = Math.floor((sec % 3600) / 60);
  const seconds = sec % 60;
  const out: FlipSegment[] = [];
  if (showDays || days > 0) out.push({ key: 'days', label: 'Days', value: pad(days) });
  out.push(
    { key: 'hours', label: 'Hours', value: pad(hours) },
    { key: 'minutes', label: 'Min', value: pad(minutes) },
    { key: 'seconds', label: 'Sec', value: pad(seconds) }
  );
  return out;
}

export function useFlipClock(options: UseFlipClockOptions = {}) {
  const { mode = 'clock', target, seconds, hour12 = false, showDays = false, autoStart = true, onComplete } = options;

  const fixedTarget = parseDateSafe(target);
  const initialMs = typeof seconds === 'number' ? Math.max(0, Math.round(seconds * 1000)) : 0;

  const [running, setRunning] = useState(autoStart);
  const [completed, setCompleted] = useState(false);
  const [segments, setSegments] = useState<FlipSegment[]>(() => {
    if (mode === 'countdown') {
      const rem = fixedTarget !== null ? Math.max(0, fixedTarget - Date.now()) : initialMs;
      return toSegments(rem, showDays);
    }
    if (mode === 'stopwatch') return toSegments(0, showDays);
    const d = new Date();
    const h = hour12 ? d.getHours() % 12 || 12 : d.getHours();
    return [
      { key: 'hours', label: 'Hours', value: pad(h) },
      { key: 'minutes', label: 'Min', value: pad(d.getMinutes()) },
      { key: 'seconds', label: 'Sec', value: pad(d.getSeconds()) },
    ];
  });

  const endAtRef = useRef<number | null>(
    mode === 'countdown' ? (fixedTarget ?? (initialMs > 0 ? Date.now() + initialMs : null)) : null
  );
  const remainingRef = useRef<number>(initialMs);
  const elapsedRef = useRef<number>(0);
  const startedAtRef = useRef<number>(Date.now());
  const doneRef = useRef(false);

  const compute = useCallback(() => {
    const now = Date.now();
    if (mode === 'countdown') {
      const rem = endAtRef.current !== null ? Math.max(0, endAtRef.current - now) : 0;
      remainingRef.current = rem;
      setSegments(toSegments(rem, showDays));
      if (rem <= 0) {
        setRunning(false);
        setCompleted(true);
        if (!doneRef.current) {
          doneRef.current = true;
          onComplete?.();
        }
      }
      return;
    }
    if (mode === 'stopwatch') {
      const total = elapsedRef.current + (now - startedAtRef.current);
      setSegments(toSegments(total, showDays));
      return;
    }
    const d = new Date(now);
    const h = hour12 ? d.getHours() % 12 || 12 : d.getHours();
    setSegments([
      { key: 'hours', label: 'Hours', value: pad(h) },
      { key: 'minutes', label: 'Min', value: pad(d.getMinutes()) },
      { key: 'seconds', label: 'Sec', value: pad(d.getSeconds()) },
    ]);
  }, [hour12, mode, onComplete, showDays]);

  useEffect(() => {
    if (!running) return;
    startedAtRef.current = Date.now();
    if (mode === 'countdown' && fixedTarget === null && remainingRef.current > 0) {
      endAtRef.current = Date.now() + remainingRef.current;
    }
    compute();
    const id = window.setInterval(compute, 1000);
    return () => {
      window.clearInterval(id);
      if (mode === 'stopwatch') {
        elapsedRef.current += Date.now() - startedAtRef.current;
      }
    };
  }, [compute, fixedTarget, mode, running]);

  const start = useCallback(() => {
    if (!completed) setRunning(true);
  }, [completed]);

  const stop = useCallback(() => setRunning(false), []);

  const reset = useCallback(() => {
    setRunning(false);
    setCompleted(false);
    doneRef.current = false;
    elapsedRef.current = 0;
    remainingRef.current = initialMs;
    endAtRef.current = fixedTarget ?? (initialMs > 0 ? Date.now() + initialMs : null);
    setSegments(toSegments(mode === 'countdown' ? (fixedTarget ? Math.max(0, fixedTarget - Date.now()) : initialMs) : 0, showDays));
  }, [fixedTarget, initialMs, mode, showDays]);

  return { segments, running, completed, start, stop, reset };
}
