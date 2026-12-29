<a href="https://goker.dev">
  <img align="right" src="https://raw.githubusercontent.com/gokerDEV/flipclock/master/assets/logo-animation.svg" width="44" alt="goker" />
</a>

[![License: MIT](https://img.shields.io/badge/license-MIT-111113.svg)](./LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-111113.svg)](#)
[![Registry: ui.goker.dev](https://img.shields.io/badge/registry-ui.goker.dev-111113.svg)](https://ui.goker.dev)
[![Series: The Return of the Living Dead](https://img.shields.io/badge/series-living%20dead-111113.svg)](https://goker.me/the-return-of-the-living-dead)

# flipclock

Zero-dependency accessible mechanical split-flap clock, countdown, and stopwatch (`<flip-clock>` Web Component + ESM controller + copy-paste React components for **coss ui**, **shadcn/ui**, and **React Spectrum 2**) — resurrected from a 2012 jQuery/CSS3 plugin.

**[Live Demo & Copy-Paste Docs →](https://gokerdev.github.io/flipclock/)**

---

## 4 Ecosystems, One Clean Philosophy

| Ecosystem | Format | Install / Copy-Paste |
| :--- | :--- | :--- |
| **Native JS / HTML** (`index.html`) | ESM API + `<flip-clock>` Web Component | `bun add @goker/flipclock` or `bunx jsr add @goker/flipclock` |
| **coss ui** (`coss.html`) | Base UI + Tailwind CSS (2 files) | `bunx shadcn@latest add https://ui.goker.dev/r/coss/flipclock.json` |
| **shadcn/ui** (`shadcn.html`) | Base UI + Tailwind CSS (2 files) | `bunx shadcn@latest add https://ui.goker.dev/r/shadcn/flipclock.json` |
| **React Spectrum 2** (`spectrum.html`) | `@react-spectrum/s2` (2 files) | Copy `registry/shared/use-flip-clock.ts` + `registry/spectrum/flip-clock.tsx` |

---

## Quick Start

```html
<script type="module" src="https://unpkg.com/@goker/flipclock/dist/element.js"></script>

<!-- Live 24h mechanical clock -->
<flip-clock mode="clock" skin="classic-2012"></flip-clock>

<!-- Safari-safe countdown with automatic clearInterval & fc:complete -->
<flip-clock mode="countdown" countdown="2027 01 01 00:00:00" skin="modern"></flip-clock>
```

### Headless Controller API

```ts
import { createFlipClockController } from '@goker/flipclock';

const clock = createFlipClockController({
  mode: 'countdown',
  target: '2027 01 01 00:00:00',
  onTick: (snap) => console.log(snap.segments),
  onComplete: () => console.log('Countdown complete — interval cleared!'),
});

clock.start();
```

---

## Bundle Size (Transparent Numbers)

| Artifact | Raw (Minified) | Gzip | Brotli |
| :--- | :---: | :---: | :---: |
| `dist/flipclock.js` (Core ESM) | **4.60 KB** | **1.84 KB** | **1.63 KB** |
| `dist/flipclock.iife.js` (Script tag) | **5.17 KB** | **2.14 KB** | **1.90 KB** |
| `dist/element.js` (`<flip-clock>` Web Component) | **12.56 KB** | **4.44 KB** | **3.84 KB** |

> **2012 vs 2026 note:** The 2012 release only animated in WebKit browsers (`-webkit-` prefixes), required jQuery 1.8.3 (93.6 KB) plus an external `click.mp3`. v3.0 works across all modern browsers with standard 3D CSS, zero dependencies, `prefers-reduced-motion` support, and synthesized Web Audio click sound.

---

## Development (Powered by Bun)

```bash
bun install
bun run dev        # Serves all 4 HTML pages + /r/*.json locally
bun run verify     # CSS + registry + typecheck + bun test + build + size report
bun run build:demo # Builds all 4 pages + static registry into dist-demo/
```

## Legacy 2012 Archive

The original 2012–2015 jQuery / Zepto / CSS3 implementation (`v2.0.0`) is preserved intact in the [`legacy-2012`](https://github.com/gokerDEV/flipclock/tree/legacy-2012) branch and [`v2.0.0-legacy`](https://github.com/gokerDEV/flipclock/releases/tag/v2.0.0-legacy) git tag.

---

This is part of my ["The Return of the Living Dead"](https://goker.me/the-return-of-the-living-dead) project — returning 10+ year-old projects back to life with vibecoding (Gemini).

If you love free and open source software, [support me on GitHub](https://github.com/sponsors/gokerDEV).

---
<p>
  <a href="https://goker.dev">
    <img src="https://raw.githubusercontent.com/gokerDEV/flipclock/master/assets/logo.svg" height="28" alt="goker" align="right" />
  </a>
</p>
