import '../src/element.js';
import type { FlipClockElement } from '../src/element.js';
import { playMechanicalClick } from '../src/sound.js';
import cossReg from '../r/coss/flipclock.json';
import shadcnReg from '../r/shadcn/flipclock.json';
import spectrumReg from '../r/spectrum/flipclock.json';

const SUN_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`;
const MOON_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/></svg>`;

function initThemeToggle(): void {
  const btn = document.getElementById('theme-toggle');
  if (!btn) return;

  const isDark = () => {
    const explicit = document.documentElement.dataset.theme;
    if (explicit) return explicit === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  };

  const render = () => {
    const dark = isDark();
    btn.innerHTML = dark ? SUN_ICON : MOON_ICON;
    btn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  };

  const saved = localStorage.getItem('goker-ui-theme');
  if (saved === 'light' || saved === 'dark') {
    document.documentElement.dataset.theme = saved;
  }
  render();

  btn.addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('goker-ui-theme', next);
    render();
  });
}

function initShowcase(): void {
  const clock = document.getElementById('preview-clock') as FlipClockElement | null;
  if (!clock) return;

  const modeBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-mode]'));
  const themeBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-skin]'));
  const toggleBtn = document.getElementById('clock-toggle');
  const resetBtn = document.getElementById('clock-reset');
  const soundBtn = document.getElementById('clock-sound');

  const syncToggle = () => {
    if (toggleBtn) toggleBtn.textContent = clock.running ? 'Pause' : 'Start';
  };

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.mode;
      modeBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      clock.removeAttribute('countdown');
      clock.removeAttribute('seconds');
      clock.removeAttribute('paused');
      clock.hour12 = false;

      if (m === 'clock-24') {
        clock.mode = 'clock';
      } else if (m === 'clock-12') {
        clock.mode = 'clock';
        clock.hour12 = true;
      } else if (m === 'countdown') {
        clock.mode = 'countdown';
        clock.seconds = 90;
      } else if (m === 'stopwatch') {
        clock.mode = 'stopwatch';
      }
      syncToggle();
    });
  });

  themeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      clock.skin = btn.dataset.skin || 'classic-2012';
      themeBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    });
  });

  toggleBtn?.addEventListener('click', () => {
    if (clock.running) clock.stop();
    else clock.start();
    syncToggle();
  });

  resetBtn?.addEventListener('click', () => {
    clock.reset();
    clock.start();
    syncToggle();
  });

  const syncSound = () => {
    if (!soundBtn) return;
    const enabled = clock.sound;
    soundBtn.textContent = enabled ? 'Sound: On' : 'Sound: Off';
    soundBtn.setAttribute('aria-pressed', String(enabled));
    soundBtn.classList.toggle('is-primary', enabled);
  };

  soundBtn?.addEventListener('click', () => {
    const next = !clock.sound;
    clock.sound = next;
    syncSound();
    if (next) {
      // Unlock Web Audio synchronously inside user gesture & confirm sound is active
      playMechanicalClick();
    }
  });

  clock.addEventListener('fc:complete', syncToggle);
  syncToggle();
  syncSound();
}

function hydrateRegistryPanels(): void {
  const eco = document.body.dataset.eco;
  const reg = eco === 'coss' ? cossReg : eco === 'shadcn' ? shadcnReg : eco === 'spectrum' ? spectrumReg : null;
  if (!reg) return;

  const hookEl = document.querySelector<HTMLElement>('[data-panel="hook"] code');
  const compEl = document.querySelector<HTMLElement>('[data-panel="component"] code');
  const hookFile = reg.files.find((f) => f.path.includes('use-flip-clock'));
  const compFile = reg.files.find((f) => f.path.includes('flip-clock.tsx'));
  if (hookEl && hookFile) hookEl.textContent = hookFile.content;
  if (compEl && compFile) compEl.textContent = compFile.content;
}

function initCodePanels(): void {
  document.querySelectorAll<HTMLElement>('[data-code-panel]').forEach((panel) => {
    const tabs = Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-tab]'));
    const views = Array.from(panel.querySelectorAll<HTMLElement>('[data-panel]'));
    const copyBtn = panel.querySelector<HTMLButtonElement>('[data-copy]');

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const key = tab.dataset.tab;
        tabs.forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
        views.forEach((v) => {
          v.hidden = v.dataset.panel !== key;
        });
      });
    });

    copyBtn?.addEventListener('click', async () => {
      const active = views.find((v) => !v.hidden);
      if (!active) return;
      await navigator.clipboard.writeText(active.textContent ?? '');
      const prev = copyBtn.textContent;
      copyBtn.textContent = 'Copied';
      setTimeout(() => {
        copyBtn.textContent = prev;
      }, 1400);
    });
  });
}

function initGokerLogo(): void {
  const pupils = Array.from(document.querySelectorAll<SVGCircleElement>('.goker-logo .pupil'));
  if (pupils.length === 0) return;

  let raf = 0;
  let mx = 0;
  let my = 0;

  const update = () => {
    raf = 0;
    for (const pupil of pupils) {
      const rect = pupil.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = mx - cx;
      const dy = my - cy;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(dist, 20);
      const ang = Math.atan2(dy, dx);
      const tx = clamped * Math.cos(ang);
      const ty = clamped * Math.sin(ang);
      const scale = Math.min(Math.max(0.75 + (1 - Math.min(dist / 1600, 1)) * 0.75, 0.75), 1.5);
      pupil.style.transformOrigin = 'center';
      pupil.style.transformBox = 'fill-box';
      pupil.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
    }
  };

  document.addEventListener(
    'mousemove',
    (e) => {
      mx = e.clientX;
      my = e.clientY;
      if (!raf) raf = requestAnimationFrame(update);
    },
    { passive: true }
  );
}

initThemeToggle();
hydrateRegistryPanels();
initCodePanels();
initShowcase();
initGokerLogo();
