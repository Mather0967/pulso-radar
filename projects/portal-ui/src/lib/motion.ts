export const SPRING = { type: 'spring', stiffness: 380, damping: 32, mass: 0.8 } as const

export const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1]

const RISE_DISTANCE = 8
const RISE_DURATION = 0.24
const RISE_STAGGER = 0.04
const RISE_MAX_STEPS = 7

const COUNT_STEPS = 12

export function riseIn(
  index: number,
  reduced: boolean,
): {
  initial: false | { opacity: number; y: number }
  animate: { opacity: number; y: number }
  transition: { duration: number; delay: number; ease: [number, number, number, number] }
} {
  if (reduced) {
    return {
      initial: false,
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0, delay: 0, ease: EASE_OUT },
    }
  }
  return {
    initial: { opacity: 0, y: RISE_DISTANCE },
    animate: { opacity: 1, y: 0 },
    transition: {
      duration: RISE_DURATION,
      delay: Math.min(index, RISE_MAX_STEPS) * RISE_STAGGER,
      ease: EASE_OUT,
    },
  }
}

export function countFrames(target: number, reduced: boolean): number[] {
  if (reduced || target <= 0) return [target]
  const frames: number[] = []
  for (let i = 1; i <= COUNT_STEPS; i++) {
    const t = i / COUNT_STEPS
    const eased = 1 - Math.pow(1 - t, 3)
    frames.push(i === COUNT_STEPS ? target : Math.round(target * eased))
  }
  return frames
}
