// Copia el build (dist/) a projects/studio/public/automotora/, que es lo que sirve el portal.
import { cpSync, rmSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const from = fileURLToPath(new URL('../dist/', import.meta.url))
const to = fileURLToPath(new URL('../../studio/public/automotora/', import.meta.url))
if (!existsSync(from + 'index.html')) throw new Error('Falta dist/index.html: correr el build primero.')
rmSync(to, { recursive: true, force: true })
cpSync(from, to, { recursive: true })
console.log('Demo copiada a', to)
