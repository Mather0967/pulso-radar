import { useState, type ReactElement } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLocation, useOutlet } from 'react-router-dom';
import { EASE_OUT } from '@/lib/motion';

/**
 * Transición entre rutas. Renderiza el <Outlet/> de la ruta actual.
 * Cada página congela su outlet al montar: si no, la página que sale mostraría
 * ya la ruta nueva y, al terminar la salida, la nueva se remontaría y perdería su estado.
 */
function FrozenOutlet({ outlet }: { outlet: ReactElement | null }) {
  const [frozen] = useState(outlet);
  return frozen;
}

export function PageTransition() {
  const location = useLocation();
  const outlet = useOutlet();
  const reduced = useReducedMotion() ?? false;

  if (reduced) return outlet;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0, transition: { duration: 0.24, ease: EASE_OUT } }}
        exit={{ opacity: 0, transition: { duration: 0.12 } }}
      >
        <FrozenOutlet outlet={outlet} />
      </motion.div>
    </AnimatePresence>
  );
}
