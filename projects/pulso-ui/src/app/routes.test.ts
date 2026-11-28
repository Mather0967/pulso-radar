import { describe, expect, it } from 'vitest'
import { buildHash, parseHash } from './routes'

describe('parseHash', () => {
  it('lee vista y empresa desde el hash', () => {
    expect(parseHash('#/workspace/abc')).toEqual({ view: 'workspace', companyId: 'abc' })
  })

  it('lee una vista sin empresa', () => {
    expect(parseHash('#/companies')).toEqual({ view: 'companies', companyId: null })
  })

  it('un hash desconocido o vacío abre Inicio', () => {
    expect(parseHash('#/no-existe')).toEqual({ view: 'command', companyId: null })
    expect(parseHash('')).toEqual({ view: 'command', companyId: null })
    expect(parseHash('#/')).toEqual({ view: 'command', companyId: null })
  })

  it('no rompe con un id mal codificado', () => {
    expect(parseHash('#/research/%E0%A4%A')).toEqual({ view: 'research', companyId: null })
  })
})

describe('buildHash', () => {
  it('es el inverso de parseHash', () => {
    expect(parseHash(buildHash('benchmark', 'emp 1/x'))).toEqual({ view: 'benchmark', companyId: 'emp 1/x' })
    expect(buildHash('radar')).toBe('#/radar')
  })
})
