import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export function NotFound() {
  const navigate = useNavigate();
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 text-center">
      <p className="eyebrow">Error</p>
      <p className="text-display">404</p>
      <h1 className="text-title tracking-[-0.02em]">No encontramos esa página</h1>
      <p className="text-body text-[#8AA2B0]">Puede que el enlace esté viejo o que la dirección tenga un error.</p>
      <Button onClick={() => navigate('/')}>Volver al inicio</Button>
    </section>
  );
}
