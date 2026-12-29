import { afterEach, describe, expect, it } from 'bun:test';
import { createFlipClockController, parseTargetDate } from '../src/time.js';
import { FlipClockElement, registerFlipClock } from '../src/element.js';

registerFlipClock();

afterEach(() => {
  document.body.innerHTML = '';
});

describe('GitHub PR #1 & Issue #2 regression suite', () => {
  describe('PR #1 — Safari date parsing compatibility ("Fix date parsing in Safari")', () => {
    it('parses legacy space-separated YYYY MM DD HH:mm:ss strings without NaN', () => {
      const parsed = parseTargetDate('2027 08 18 12:00:00');
      expect(parsed).not.toBeNull();
      expect(parsed!.getFullYear()).toBe(2027);
      expect(parsed!.getMonth()).toBe(7); // August (0-indexed)
      expect(parsed!.getDate()).toBe(18);
      expect(parsed!.getHours()).toBe(12);
      expect(parsed!.getMinutes()).toBe(0);
      expect(parsed!.getSeconds()).toBe(0);
    });

    it('parses dash-separated YYYY-MM-DD HH:mm:ss strings (Safari Invalid Date bug)', () => {
      const parsed = parseTargetDate('2027-08-18 14:35:22');
      expect(parsed).not.toBeNull();
      expect(parsed!.getFullYear()).toBe(2027);
      expect(parsed!.getMonth()).toBe(7);
      expect(parsed!.getDate()).toBe(18);
      expect(parsed!.getHours()).toBe(14);
      expect(parsed!.getMinutes()).toBe(35);
      expect(parsed!.getSeconds()).toBe(22);
    });

    it('parses slash-separated YYYY/MM/DD HH:mm:ss and legacy US MM/DD/YYYY HH:mm:ss', () => {
      const ymd = parseTargetDate('2027/08/18 09:15:05');
      expect(ymd).not.toBeNull();
      expect(ymd!.getFullYear()).toBe(2027);
      expect(ymd!.getMonth()).toBe(7);
      expect(ymd!.getDate()).toBe(18);
      expect(ymd!.getHours()).toBe(9);
      expect(ymd!.getMinutes()).toBe(15);
      expect(ymd!.getSeconds()).toBe(5);

      const mdy = parseTargetDate('02/01/2027 00:00:00');
      expect(mdy).not.toBeNull();
      expect(mdy!.getFullYear()).toBe(2027);
      expect(mdy!.getMonth()).toBe(1); // February
      expect(mdy!.getDate()).toBe(1);
    });

    it('parses strict ISO-8601 strings with T and Z timezone', () => {
      const iso = parseTargetDate('2027-01-01T00:00:00Z');
      expect(iso).not.toBeNull();
      expect(iso!.getTime()).toBe(Date.UTC(2027, 0, 1, 0, 0, 0));
    });

    it('rejects empty, malformed, and impossible calendar dates cleanly', () => {
      expect(parseTargetDate('')).toBeNull();
      expect(parseTargetDate(null)).toBeNull();
      expect(parseTargetDate(undefined)).toBeNull();
      expect(parseTargetDate('not-a-date')).toBeNull();
      expect(parseTargetDate('2027 13 40 12:00:00')).toBeNull();
      expect(parseTargetDate('2027-02-30 12:00:00')).toBeNull();
      expect(parseTargetDate('2027-08-18 25:00:00')).toBeNull();
    });
  });

  describe('Issue #2 — Automatic clearInterval when countdown reaches zero', () => {
    it('automatically stops interval, freezes at 00:00:00, and fires onComplete exactly once', async () => {
      let completeCount = 0;
      let tickCount = 0;

      const controller = createFlipClockController({
        mode: 'countdown',
        seconds: 0.12,
        intervalMs: 50,
        onTick: () => {
          tickCount++;
        },
        onComplete: (snap) => {
          completeCount++;
          expect(snap.completed).toBe(true);
          expect(snap.remainingMs).toBe(0);
          expect(snap.segments.map((s) => s.value)).toEqual(['00', '00', '00']);
        },
      });

      controller.start();
      expect(controller.isRunning()).toBe(true);

      // Wait long enough for completion + extra ticks to prove interval was cleared
      await Bun.sleep(280);

      expect(controller.isRunning()).toBe(false);
      expect(completeCount).toBe(1);
      const ticksAtStop = tickCount;

      await Bun.sleep(150);
      expect(tickCount).toBe(ticksAtStop);
      expect(controller.getSnapshot().remainingMs).toBe(0);
      expect(controller.getSnapshot().segments.map((s) => s.value)).toEqual(['00', '00', '00']);

      // Re-calling start() after completion remains a safe no-op without resetting
      controller.start();
      expect(controller.isRunning()).toBe(false);
      expect(completeCount).toBe(1);

      // Explicit reset() allows restarting cleanly
      controller.reset();
      expect(controller.getSnapshot().completed).toBe(false);
    });

    it('immediately completes and never schedules an interval for past target dates', () => {
      let completeCount = 0;
      const controller = createFlipClockController({
        mode: 'countdown',
        target: '2012 01 01 00:00:00',
        onComplete: () => {
          completeCount++;
        },
      });

      controller.start();
      expect(controller.isRunning()).toBe(false);
      expect(completeCount).toBe(1);
      expect(controller.getSnapshot().remainingMs).toBe(0);
    });

    it('supports manual stop(), start(), and reset() without leaking intervals', async () => {
      const controller = createFlipClockController({
        mode: 'stopwatch',
        intervalMs: 50,
      });

      controller.start();
      expect(controller.isRunning()).toBe(true);
      await Bun.sleep(130);

      controller.stop();
      expect(controller.isRunning()).toBe(false);
      const pausedElapsed = controller.getSnapshot().elapsedMs;
      expect(pausedElapsed).toBeGreaterThanOrEqual(50);

      await Bun.sleep(120);
      expect(controller.getSnapshot().elapsedMs).toBe(pausedElapsed);

      controller.reset();
      expect(controller.getSnapshot().elapsedMs).toBe(0);
    });
  });

  describe('<flip-clock> Web Component lifecycle & skins', () => {
    it('renders 3D split-flap cards in Shadow DOM and clears interval on disconnect', () => {
      const el = document.createElement('flip-clock') as FlipClockElement;
      el.setAttribute('mode', 'countdown');
      el.setAttribute('countdown', '2030 08 18 12:00:00');
      el.setAttribute('skin', 'classic-2012');
      document.body.appendChild(el);

      expect(el.running).toBe(true);
      const cards = el.shadowRoot!.querySelectorAll('.card');
      expect(cards.length).toBe(4); // days, hours, minutes, seconds

      // Stop and resume preserve state without resetting
      el.stop();
      expect(el.running).toBe(false);
      expect(el.hasAttribute('paused')).toBe(true);

      el.start();
      expect(el.running).toBe(true);
      expect(el.hasAttribute('paused')).toBe(false);

      // Removing element from DOM clears interval cleanly
      el.remove();
      expect(el.running).toBe(false);
    });

    it('fires fc:complete once and stops running when countdown reaches 0 on <flip-clock>', () => {
      const el = document.createElement('flip-clock') as FlipClockElement;
      let completed = 0;
      el.addEventListener('fc:complete', () => {
        completed++;
      });
      el.setAttribute('mode', 'countdown');
      el.setAttribute('countdown', '2012-08-18 12:00:00');
      document.body.appendChild(el);

      expect(completed).toBe(1);
      expect(el.running).toBe(false);
      expect(el.getSnapshot()?.segments.map((s) => s.value)).toEqual(['00', '00', '00']);
    });

    it('supports all 3 skins (classic-2012, modern, minimal) cleanly', () => {
      for (const skin of ['classic-2012', 'modern', 'minimal'] as const) {
        const el = document.createElement('flip-clock') as FlipClockElement;
        el.setAttribute('mode', 'clock');
        el.setAttribute('skin', skin);
        el.setAttribute('paused', '');
        document.body.appendChild(el);

        expect(el.skin).toBe(skin);
        expect(el.running).toBe(false);
        expect(el.shadowRoot!.querySelectorAll('.card').length).toBe(3);
      }
    });

    it('keeps top and bottom flap digits synchronized across consecutive second flips', async () => {
      const el = document.createElement('flip-clock') as FlipClockElement;
      el.setAttribute('mode', 'countdown');
      el.setAttribute('seconds', '10');
      document.body.appendChild(el);

      const cards = el.shadowRoot!.querySelectorAll('.card');
      const secCard = cards[cards.length - 1]!;
      const readCard = () => ({
        st: secCard.querySelector('.st')!.textContent,
        sb: secCard.querySelector('.sb')!.textContent,
        ft: secCard.querySelector('.ft')!.textContent,
        fb: secCard.querySelector('.fb')!.textContent,
        flipping: secCard.classList.contains('is-flipping'),
      });

      const initial = readCard();
      expect(initial.st).toBe(initial.sb);
      expect(initial.ft).toBe(initial.st);

      // Wait for first second tick + settle (~1.6s)
      await Bun.sleep(1650);
      const afterFirst = readCard();
      expect(afterFirst.flipping).toBe(false);
      // Critical regression check: flapTop MUST match staticTop & staticBottom after settling
      expect(afterFirst.st).toBe(afterFirst.sb);
      expect(afterFirst.ft).toBe(afterFirst.st);
      expect(afterFirst.fb).toBe(afterFirst.st);

      el.remove();
    });

    it('ticks countdown seconds monotonically every ~1s without stalling or skipping', async () => {
      const seen: string[] = [];
      const controller = createFlipClockController({
        mode: 'countdown',
        seconds: 10,
        onTick: (snap) => {
          const sec = snap.segments[snap.segments.length - 1]?.value;
          if (sec && seen[seen.length - 1] !== sec) {
            seen.push(sec);
          }
        },
      });

      controller.start();
      await Bun.sleep(3200);
      controller.stop();

      // Should cleanly step 10 -> 09 -> 08 -> 07 with zero skipped or stalled seconds
      expect(seen.slice(0, 4)).toEqual(['10', '09', '08', '07']);
    });
  });
});
