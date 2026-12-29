'use client';

import * as React from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useFlipClock, type UseFlipClockOptions } from '@/hooks/use-flip-clock';
import { cn } from '@/lib/utils';

export type FlipClockTheme = 'classic-2012' | 'modern' | 'minimal';

export interface FlipClockProps extends UseFlipClockOptions {
  theme?: FlipClockTheme;
  showControls?: boolean;
  className?: string;
}

export function FlipClock({
  theme = 'modern',
  showControls = false,
  className,
  ...opts
}: FlipClockProps) {
  const { segments, running, start, stop, reset } = useFlipClock(opts);

  return (
    <div className={cn('inline-flex flex-col items-center gap-4', className)}>
      <div role="timer" aria-live="off" className="inline-flex flex-wrap items-center justify-center gap-2.5">
        {segments.map((seg, idx) => (
          <React.Fragment key={seg.key}>
            {idx > 0 && (
              <span aria-hidden="true" className={cn('text-2xl font-semibold text-muted-foreground', theme !== 'minimal' && '-mt-5')}>
                :
              </span>
            )}
            <div className="flex flex-col items-center gap-1.5">
              <div
                className={cn(
                  'relative grid place-items-center overflow-hidden rounded-lg border font-semibold tabular-nums select-none',
                  theme === 'minimal' ? 'h-16 w-14 text-3xl' : 'h-24 w-20 text-5xl',
                  theme === 'classic-2012'
                    ? 'border-white/10 bg-zinc-950 text-white'
                    : 'border-border bg-card text-card-foreground'
                )}
              >
                <span className="relative z-10">{seg.value}</span>
                <span
                  aria-hidden="true"
                  className={cn(
                    'pointer-events-none absolute inset-x-0 top-1/2 z-20 h-0.5 -translate-y-1/2',
                    theme === 'classic-2012' ? 'bg-black/90' : 'bg-border'
                  )}
                />
              </div>
              {theme !== 'minimal' && (
                <span className="font-mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                  {seg.label}
                </span>
              )}
            </div>
          </React.Fragment>
        ))}
      </div>

      {showControls && opts.mode !== 'clock' && (
        <div className="flex items-center gap-2">
          <Button size="sm" className="rounded-full" onClick={running ? stop : start}>
            {running ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
            {running ? 'Pause' : 'Start'}
          </Button>
          <Button size="sm" variant="outline" className="rounded-full" onClick={reset}>
            <RotateCcw className="size-3.5" />
            Reset
          </Button>
        </div>
      )}
    </div>
  );
}
