import { useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { countFrames } from '@/lib/motion';
import { cn } from '@/lib/utils';

const COUNT_DURATION_MS = 600;

interface CountUpProps {
  value: number;
  className?: string;
}

export function CountUp({ value, className }: CountUpProps) {
  const reduced = useReducedMotion() ?? false;
  const [shown, setShown] = useState<number>(() => (reduced || value <= 0 ? value : 0));

  useEffect(() => {
    const frames = countFrames(value, reduced);
    if (frames.length === 1) {
      setShown(value);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    setShown(frames[0]);

    const tick = (now: number) => {
      const progress = Math.min((now - start) / COUNT_DURATION_MS, 1);
      if (progress >= 1) {
        setShown(value);
        return;
      }
      const index = Math.min(Math.floor(progress * frames.length), frames.length - 1);
      setShown(frames[index]);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, reduced]);

  return (
    <span aria-live="off" className={cn('tabular-nums', className)}>
      {shown}
    </span>
  );
}
