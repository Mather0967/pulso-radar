import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { useGeminiKey, getGeminiKey, friendlyAiError } from './geminiKey'

function Field({ id }: { id: string }) {
  const [key, setKey] = useGeminiKey()
  return <input aria-label={id} value={key} onChange={(e) => setKey(e.target.value)} />
}

afterEach(() => cleanup())

describe('geminiKey', () => {
  it('una clave cargada en un componente aparece en los otros y no toca el storage', () => {
    render(<><Field id="a" /><Field id="b" /></>)
    fireEvent.change(screen.getByLabelText('a'), { target: { value: 'k'.repeat(30) } })
    expect((screen.getByLabelText('b') as HTMLInputElement).value).toBe('k'.repeat(30))
    expect(getGeminiKey()).toBe('k'.repeat(30))
    expect(localStorage.length + sessionStorage.length).toBe(0)
    fireEvent.change(screen.getByLabelText('a'), { target: { value: '' } })
  })
  it('traduce el aviso del servidor', () => {
    expect(friendlyAiError('Configurá la clave temporal de Gemini en Asistente IA.')).toMatch(/Pegala en/)
    expect(friendlyAiError('otro')).toBe('otro')
  })
})
