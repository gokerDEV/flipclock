/**
 * Zero-dependency accessible `<flip-clock>` Web Component with authentic 3D
 * mechanical split-flap animations, `clock` / `countdown` / `stopwatch` modes,
 * Safari-safe date parsing, automatic `clearInterval` completion, and optional
 * Web Audio mechanical click sound.
 *
 * @example
 * ```html
 * <script type="module" src="https://unpkg.com/@goker/flipclock/dist/element.js"></script>
 * <flip-clock mode="countdown" countdown="2027-01-01 00:00:00" skin="classic-2012"></flip-clock>
 * ```
 *
 * @module
 */

import { playMechanicalClick } from './sound.js';
import { applyElementStyles } from './styles.js';
import { createFlipClockController } from './time.js';
import type {
  FlipClockController,
  FlipClockMode,
  FlipClockSkin,
  FlipClockSnapshot,
} from './types.js';

const BaseHTMLElement =
  typeof HTMLElement !== 'undefined' ? HTMLElement : (class {} as unknown as typeof HTMLElement);

interface CardRefs {
  card: HTMLDivElement;
  staticTop: HTMLSpanElement;
  staticBottom: HTMLSpanElement;
  flapTop: HTMLSpanElement;
  flapBottom: HTMLSpanElement;
  value: string;
  settleTimer: ReturnType<typeof setTimeout> | null;
}

/**
 * Accessible mechanical split-flap `<flip-clock>` Custom Element.
 */
export class FlipClockElement extends BaseHTMLElement {
  /** HTML attributes observed by the custom element lifecycle. */
  static readonly observedAttributes = [
    'mode',
    'countdown',
    'seconds',
    'hour12',
    'show-days',
    'skin',
    'sound',
    'paused',
  ] as const;

  #controller: FlipClockController | null = null;
  #clockEl!: HTMLDivElement;
  #cards = new Map<string, CardRefs>();
  #layoutKey = '';

  /** Initializes the open Shadow DOM and clock container. */
  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    applyElementStyles(root);
    root.innerHTML = `<div class="clock" part="clock" role="timer" aria-live="off"></div>`;
    this.#clockEl = root.querySelector('.clock')!;
  }

  /** Starts the clock controller when inserted into the DOM. */
  connectedCallback(): void {
    this.#rebuildController();
  }

  /** Clears the active interval and pending flip timers when removed from the DOM. */
  disconnectedCallback(): void {
    this.#controller?.stop();
    this.#controller = null;
    for (const ref of this.#cards.values()) {
      if (ref.settleTimer !== null) {
        clearTimeout(ref.settleTimer);
        ref.settleTimer = null;
      }
    }
  }

  /** Reconfigures the controller whenever an observed attribute changes. */
  attributeChangedCallback(name: string, oldVal: string | null, newVal: string | null): void {
    if (oldVal === newVal || !this.isConnected) return;
    if (name === 'skin' || name === 'sound') return;
    if (name === 'paused') {
      if (newVal !== null) this.#controller?.stop();
      else this.#controller?.start();
      return;
    }
    this.#rebuildController();
  }

  /** Operating mode (`clock`, `countdown`, or `stopwatch`). */
  get mode(): FlipClockMode {
    const attr = this.getAttribute('mode');
    if (attr === 'countdown' || attr === 'stopwatch' || attr === 'clock') return attr;
    if (this.hasAttribute('countdown') || this.hasAttribute('seconds')) return 'countdown';
    return 'clock';
  }
  set mode(val: FlipClockMode) {
    this.setAttribute('mode', val);
  }

  /** Target date string for countdown mode (supports Safari-safe formats). */
  get countdown(): string {
    return this.getAttribute('countdown') ?? '';
  }
  set countdown(val: string) {
    if (val) this.setAttribute('countdown', val);
    else this.removeAttribute('countdown');
  }

  /** Countdown duration in seconds (alternative to `countdown` date). */
  get seconds(): number {
    const raw = this.getAttribute('seconds');
    return raw !== null ? Math.max(0, Number(raw) || 0) : 0;
  }
  set seconds(val: number) {
    this.setAttribute('seconds', String(Math.max(0, Math.round(val))));
  }

  /** Whether 12-hour format with AM/PM badge is enabled in clock mode. */
  get hour12(): boolean {
    return this.hasAttribute('hour12');
  }
  set hour12(on: boolean) {
    this.toggleAttribute('hour12', Boolean(on));
  }

  /** Whether the `days` card is always displayed in countdown/stopwatch modes. */
  get showDays(): boolean {
    return this.hasAttribute('show-days');
  }
  set showDays(on: boolean) {
    this.toggleAttribute('show-days', Boolean(on));
  }

  /** Visual skin name (`classic-2012`, `modern`, or `minimal`). */
  get skin(): FlipClockSkin {
    return (this.getAttribute('skin') as FlipClockSkin) || 'classic-2012';
  }
  set skin(val: FlipClockSkin) {
    this.setAttribute('skin', val);
  }

  /** Whether synthesized mechanical click sound plays on flap transitions. */
  get sound(): boolean {
    return this.hasAttribute('sound');
  }
  set sound(on: boolean) {
    this.toggleAttribute('sound', Boolean(on));
  }

  /** Returns `true` when the internal interval timer is actively running. */
  get running(): boolean {
    return this.#controller?.isRunning() ?? false;
  }

  /** Starts or resumes the clock/countdown/stopwatch timer. */
  start(): void {
    this.removeAttribute('paused');
    this.#controller?.start();
  }

  /** Stops and clears the active interval timer. */
  stop(): void {
    this.setAttribute('paused', '');
    this.#controller?.stop();
  }

  /** Resets stopwatch or duration-based countdown to its starting value. */
  reset(): void {
    this.#controller?.reset();
  }

  /** Returns the latest {@link FlipClockSnapshot}, or `null` before connection. */
  getSnapshot(): FlipClockSnapshot | null {
    return this.#controller?.getSnapshot() ?? null;
  }

  #rebuildController(): void {
    this.#controller?.stop();
    const hasSeconds = this.hasAttribute('seconds');

    this.#controller = createFlipClockController({
      mode: this.mode,
      target: this.countdown || undefined,
      seconds: hasSeconds ? this.seconds : undefined,
      hour12: this.hour12,
      showDays: this.showDays,
      onTick: (snap) => {
        this.#render(snap);
        this.dispatchEvent(new CustomEvent('fc:tick', { detail: snap, bubbles: true, composed: true }));
      },
      onComplete: (snap) => {
        this.dispatchEvent(new CustomEvent('fc:complete', { detail: snap, bubbles: true, composed: true }));
      },
    });

    this.#render(this.#controller.getSnapshot());
    if (!this.hasAttribute('paused')) {
      this.#controller.start();
    }
  }

  #render(snapshot: FlipClockSnapshot): void {
    const key = snapshot.segments.map((s) => s.key).join(':') + (snapshot.meridiem ? ':m' : '');
    if (key !== this.#layoutKey) {
      this.#buildCards(snapshot);
      this.#layoutKey = key;
    }

    let flipped = false;
    for (const seg of snapshot.segments) {
      const ref = this.#cards.get(seg.key);
      if (!ref || ref.value === seg.value) continue;

      if (ref.settleTimer !== null) {
        clearTimeout(ref.settleTimer);
        ref.settleTimer = null;
      }

      const prev = ref.value;
      ref.value = seg.value;
      ref.staticTop.textContent = seg.value;
      ref.staticBottom.textContent = prev;
      ref.flapTop.textContent = prev;
      ref.flapBottom.textContent = seg.value;

      ref.card.classList.remove('is-flipping');
      void ref.card.offsetWidth;
      ref.card.classList.add('is-flipping');
      flipped = true;

      ref.settleTimer = setTimeout(() => {
        ref.settleTimer = null;
        if (ref.value === seg.value) {
          ref.staticTop.textContent = seg.value;
          ref.staticBottom.textContent = seg.value;
          ref.flapTop.textContent = seg.value;
          ref.flapBottom.textContent = seg.value;
          ref.card.classList.remove('is-flipping');
        }
      }, 520);
    }

    const merEl = this.#clockEl.querySelector<HTMLSpanElement>('.meridiem');
    if (merEl && snapshot.meridiem) {
      merEl.textContent = snapshot.meridiem;
    }

    this.#clockEl.setAttribute(
      'aria-label',
      snapshot.segments.map((s) => `${s.value} ${s.label}`).join(', ')
    );

    if (flipped && this.sound) {
      playMechanicalClick();
    }
  }

  #buildCards(snapshot: FlipClockSnapshot): void {
      for (const existing of this.#cards.values()) {
        if (existing.settleTimer !== null) {
          clearTimeout(existing.settleTimer);
        }
      }
      this.#clockEl.innerHTML = '';
      this.#cards.clear();

    snapshot.segments.forEach((seg, idx) => {
      if (idx > 0) {
        const sep = document.createElement('span');
        sep.className = 'sep';
        sep.setAttribute('aria-hidden', 'true');
        sep.textContent = ':';
        this.#clockEl.appendChild(sep);
      }

      const unit = document.createElement('div');
      unit.className = 'unit';

      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <div class="half top"><span class="st"></span></div>
        <div class="half bottom"><span class="sb"></span></div>
        <div class="half top flap-top"><span class="ft"></span></div>
        <div class="half bottom flap-bottom"><span class="fb"></span></div>
        <div class="hinge" aria-hidden="true"></div>
      `;

      const staticTop = card.querySelector<HTMLSpanElement>('.st')!;
      const staticBottom = card.querySelector<HTMLSpanElement>('.sb')!;
      const flapTop = card.querySelector<HTMLSpanElement>('.ft')!;
      const flapBottom = card.querySelector<HTMLSpanElement>('.fb')!;
      staticTop.textContent = seg.value;
      staticBottom.textContent = seg.value;
      flapTop.textContent = seg.value;
      flapBottom.textContent = seg.value;

      const label = document.createElement('span');
      label.className = 'label';
      label.textContent = seg.label;

      unit.append(card, label);
      this.#clockEl.appendChild(unit);
      this.#cards.set(seg.key, {
        card,
        staticTop,
        staticBottom,
        flapTop,
        flapBottom,
        value: seg.value,
        settleTimer: null,
      });
    });

    if (snapshot.meridiem) {
      const badge = document.createElement('span');
      badge.className = 'meridiem';
      badge.textContent = snapshot.meridiem;
      this.#clockEl.appendChild(badge);
    }
  }
}

/**
 * Registers the `<flip-clock>` custom element under `tagName` if it is not
 * already defined in the browser's `CustomElementRegistry`.
 */
export function registerFlipClock(tagName = 'flip-clock'): typeof FlipClockElement {
  if (typeof customElements !== 'undefined' && !customElements.get(tagName)) {
    customElements.define(tagName, FlipClockElement);
  }
  return FlipClockElement;
}

registerFlipClock();
