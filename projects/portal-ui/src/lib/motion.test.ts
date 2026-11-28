import { describe, expect, it } from 'vitest'
import { countFrames, riseIn } from './motion'

describe('motion', () => {
  it('reduced motion no anima', () => {
    expect(riseIn(3, true).initial).toBe(false)
    expect(countFrames(42, true)).toEqual([42])
  })

  it('el retardo se topa en 7 pasos', () => {
    expect(riseIn(20, false).transition.delay).toBeCloseTo(0.28)
  })

  it('el conteo termina exacto y es monótono', () => {
    const f = countFrames(137, false)
    expect(f.at(-1)).toBe(137)
    expect(f.every((v, i) => i === 0 || v >= f[i - 1])).toBe(true)
  })
})
