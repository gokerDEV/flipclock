import { describe, expect, it } from 'bun:test';
import {
  decomposeDuration,
  getClockSnapshot,
  padDigits,
  parseTargetDate,
} from '../src/time.js';

describe('flipclock time utilities', () => {
  it('pads integers to at least 2 digits and clamps negatives to 00', () => {
    expect(padDigits(0)).toBe('00');
    expect(padDigits(7)).toBe('07');
    expect(padDigits(42)).toBe('42');
    expect(padDigits(123)).toBe('123');
    expect(padDigits(-5)).toBe('00');
    expect(padDigits(9.9)).toBe('09');
  });

  it('decomposes milliseconds into days, hours, minutes, and seconds', () => {
    const ms = ((2 * 86400) + (5 * 3600) + (17 * 60) + 9) * 1000 + 850;
    expect(decomposeDuration(ms)).toEqual({
      days: 2,
      hours: 5,
      minutes: 17,
      seconds: 9,
    });
    expect(decomposeDuration(-1000)).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    });
  });

  it('builds 24h and 12h live clock snapshots accurately', () => {
    const morning = new Date(2027, 4, 10, 0, 5, 9).getTime();
    const snap24 = getClockSnapshot({ mode: 'clock', hour12: false }, morning);
    expect(snap24.segments.map((s) => s.value)).toEqual(['00', '05', '09']);
    expect(snap24.meridiem).toBeUndefined();

    const snap12Midnight = getClockSnapshot({ mode: 'clock', hour12: true }, morning);
    expect(snap12Midnight.segments.map((s) => s.value)).toEqual(['12', '05', '09']);
    expect(snap12Midnight.meridiem).toBe('AM');

    const afternoon = new Date(2027, 4, 10, 15, 30, 45).getTime();
    const snap12Pm = getClockSnapshot({ mode: 'clock', hour12: true }, afternoon);
    expect(snap12Pm.segments.map((s) => s.value)).toEqual(['03', '30', '45']);
    expect(snap12Pm.meridiem).toBe('PM');
  });

  it('builds countdown snapshots with and without days segment', () => {
    const now = Date.UTC(2027, 0, 1, 0, 0, 0);
    const twoHours = now + (2 * 3600 + 15 * 60 + 30) * 1000;

    const noDays = getClockSnapshot({ mode: 'countdown', targetMs: twoHours }, now);
    expect(noDays.segments.map((s) => s.key)).toEqual(['hours', 'minutes', 'seconds']);
    expect(noDays.segments.map((s) => s.value)).toEqual(['02', '15', '30']);
    expect(noDays.completed).toBe(false);

    const forceDays = getClockSnapshot(
      { mode: 'countdown', targetMs: twoHours, showDays: true },
      now
    );
    expect(forceDays.segments.map((s) => s.key)).toEqual(['days', 'hours', 'minutes', 'seconds']);
    expect(forceDays.segments[0]?.value).toBe('00');

    const threeDays = now + (3 * 86400 + 4 * 3600) * 1000;
    const autoDays = getClockSnapshot({ mode: 'countdown', targetMs: threeDays }, now);
    expect(autoDays.segments.map((s) => s.key)).toEqual(['days', 'hours', 'minutes', 'seconds']);
    expect(autoDays.segments.map((s) => s.value)).toEqual(['03', '04', '00', '00']);
  });

  it('builds stopwatch snapshots accurately', () => {
    const snap = getClockSnapshot({ mode: 'stopwatch', elapsedMs: 3661_000 });
    expect(snap.mode).toBe('stopwatch');
    expect(snap.segments.map((s) => s.value)).toEqual(['01', '01', '01']);
    expect(snap.completed).toBe(false);
  });

  it('accepts Date objects and epoch timestamps in parseTargetDate', () => {
    const ref = new Date(2027, 6, 4, 18, 30, 0);
    expect(parseTargetDate(ref)?.getTime()).toBe(ref.getTime());
    expect(parseTargetDate(ref.getTime())?.getTime()).toBe(ref.getTime());
    expect(parseTargetDate(Number.NaN)).toBeNull();
    expect(parseTargetDate(new Date('invalid'))).toBeNull();
  });
});
