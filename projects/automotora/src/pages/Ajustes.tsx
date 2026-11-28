import { RotateCcw } from 'lucide-react';
import { reset } from '../store';
import { Button, Chip, PageHead, Panel } from '../ui/kit';

const INTEGRATIONS = [
  ['WhatsApp Business', 'Recibir y responder consultas, recordatorios de prueba y de service'],
  ['MercadoLibre', 'Preguntas de las publicaciones y actualización de precios'],
  ['Instagram', 'Mensajes directos del perfil de la automotora'],
  ['Google Calendar', 'Agenda de pruebas de manejo de cada vendedor'],
  ['Banco o financiera', 'Envío de solicitudes de crédito y respuesta'],
  ['Facturación electrónica (DGI)', 'Emisión de la factura al cerrar la venta'],
];

export function Ajustes() {
  return (
    <div className="max-w-[900px]">
      <PageHead title="Ajustes e integraciones" />
      <Panel title="Integraciones" sub="En esta demo todo funciona con datos de ejemplo. Ninguna cuenta real está conectada." bodyClass="">
        <ul className="divide-y divide-linea">
          {INTEGRATIONS.map(([name, what]) => (
            <li key={name} className="flex flex-wrap items-center gap-3 px-4 py-3"><div className="flex-1"><div className="font-medium">{name}</div><div className="text-[14px] text-gris">{what}</div></div><Chip className="bg-hormigon text-gris">Simulado</Chip></li>
          ))}
        </ul>
      </Panel>
      <Panel className="mt-5" title="Datos de la demo" sub="Los cambios se guardan en este navegador." bodyClass="p-4">
        <Button onClick={() => { if (confirm('Se borran los cambios de esta demo y vuelve el escenario inicial. ¿Seguimos?')) reset(); }}><RotateCcw className="size-4" />Restaurar escenario inicial</Button>
      </Panel>
    </div>
  );
}
