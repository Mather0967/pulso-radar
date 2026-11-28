import { MotionConfig } from 'motion/react'
import { Toaster } from '@/components/ui/sonner'
import { PulsoStoreProvider } from '@/data/store'
import { SmoothScroll } from '@/lib/smooth-scroll'
import Shell from '@/app/Shell'
import { initTheme } from '@/app/theme'

// Antes del primer render: el tema guardado (pulso-theme) ya está en <html data-theme>.
initTheme()

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <SmoothScroll>
        <PulsoStoreProvider>
          <Shell />
          <Toaster />
        </PulsoStoreProvider>
      </SmoothScroll>
    </MotionConfig>
  )
}
