// Módulos de lógica compartida con el Worker (JavaScript sin tipos).
declare module '@pulso-core/*'
interface Window { RIVECT?: { id: string; csrf: string; access: 'viewer' | 'editor' | string } }
