import { useSyncExternalStore } from 'react'

// Clave temporal de Gemini: solo en memoria del módulo. Nunca va a localStorage ni a sessionStorage.
let current = ''
const listeners = new Set<() => void>()

export function getGeminiKey(): string {
  return current
}

function setGeminiKey(key: string) {
  if (key === current) return
  current = key
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export function useGeminiKey(): [string, (k: string) => void] {
  const key = useSyncExternalStore(subscribe, getGeminiKey, getGeminiKey)
  return [key, setGeminiKey]
}

/** Traduce el aviso del servidor para que apunte al campo visible. */
export function friendlyAiError(message: string, where = 'la pestaña Evidencia, en «Consultar el conocimiento guardado»'): string {
  return /clave temporal de Gemini/i.test(message) ? `Falta la clave de Gemini. Pegala en ${where}.` : message
}

/** Borra la clave (útil para pruebas y para «Quitar clave»). */
export function clearGeminiKey() {
  setGeminiKey('')
}
