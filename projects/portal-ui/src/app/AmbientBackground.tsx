// Escenario de la capa fija detrás de todo: un único resplandor mandarín estático. Solo decorativo: aria-hidden y sin eventos.
export function AmbientBackground() {
  return (
    <div className="ambient-bg" aria-hidden="true">
      <div className="ambient-glow" />
    </div>
  );
}
