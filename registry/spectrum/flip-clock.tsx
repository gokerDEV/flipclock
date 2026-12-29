'use client';

import * as React from 'react';
import { ActionButton, Button } from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import { useFlipClock, type UseFlipClockOptions } from '@/hooks/use-flip-clock';

export type FlipClockTheme = 'classic-2012' | 'modern' | 'minimal';

export interface FlipClockProps extends UseFlipClockOptions {
  theme?: FlipClockTheme;
  showControls?: boolean;
}

export function FlipClock({ theme = 'modern', showControls = false, ...opts }: FlipClockProps) {
  const { segments, running, start, stop, reset } = useFlipClock(opts);

  return (
    <div className={style({ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 16 })}>
      <div
        role="timer"
        aria-live="off"
        className={style({ display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 })}
      >
        {segments.map((seg, idx) => (
          <React.Fragment key={seg.key}>
            {idx > 0 && <span aria-hidden="true" style={{ fontSize: 28, fontWeight: 600 }}>:</span>}
            <div className={style({ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 })}>
              <div
                className={style({
                  display: 'grid',
                  placeItems: 'center',
                  borderRadius: 'lg',
                  backgroundColor: 'layer-2',
                  color: 'neutral',
                })}
                style={{
                  position: 'relative',
                  width: theme === 'minimal' ? 56 : 80,
                  height: theme === 'minimal' ? 66 : 92,
                  fontSize: theme === 'minimal' ? 32 : 48,
                  fontWeight: 600,
                  fontVariantNumeric: 'tabular-nums',
                  backgroundColor: theme === 'classic-2012' ? '#0c0c0d' : undefined,
                  color: theme === 'classic-2012' ? '#ffffff' : undefined,
                }}
              >
                <span>{seg.value}</span>
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    insetInline: 0,
                    top: '50%',
                    height: 2,
                    background: 'rgba(0,0,0,0.45)',
                  }}
                />
              </div>
              {theme !== 'minimal' && (
                <span className={style({ font: 'code-xs' })}>{seg.label.toUpperCase()}</span>
              )}
            </div>
          </React.Fragment>
        ))}
      </div>

      {showControls && opts.mode !== 'clock' && (
        <div className={style({ display: 'flex', gap: 8 })}>
          <Button variant="premium" onPress={running ? stop : start}>
            {running ? 'Pause' : 'Start'}
          </Button>
          <ActionButton onPress={reset}>Reset</ActionButton>
        </div>
      )}
    </div>
  );
}
