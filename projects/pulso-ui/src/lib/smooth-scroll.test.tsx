import { render } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach } from 'vitest'

const ctor = vi.fn()
vi.mock('lenis', () => ({
  default: class {
    constructor(opts: unknown) { ctor(opts) }
    on() {}
    raf() {}
    destroy() {}
  },
}))

import { SmoothScroll } from './smooth-scroll'

function mockReduced(reduced: boolean) {
  window.matchMedia = ((q: string) => ({ matches: reduced && q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia
}

describe('SmoothScroll', () => {
  beforeEach(() => ctor.mockClear())
  it('no crea Lenis con reduced motion', () => {
    mockReduced(true)
    render(<SmoothScroll><p>x</p></SmoothScroll>)
    expect(ctor).not.toHaveBeenCalled()
  })
  it('crea Lenis sin reduced motion', () => {
    mockReduced(false)
    render(<SmoothScroll><p>x</p></SmoothScroll>)
    expect(ctor).toHaveBeenCalledTimes(1)
  })
})
