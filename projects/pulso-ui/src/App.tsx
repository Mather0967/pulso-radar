import { MotionConfig } from 'motion/react'
import { SmoothScroll } from '@/lib/smooth-scroll'

// Shell provisorio: lo reemplaza Task 4 (src/app/Shell.tsx).
export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <SmoothScroll>
        <main className="p-8"><h1 className="text-display">Pulso</h1></main>
      </SmoothScroll>
    </MotionConfig>
  )
}
