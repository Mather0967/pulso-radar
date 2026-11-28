import { Bot, CheckCheck, MessageCircle, Send } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { go, useRoute } from '../router';
import { readConversation, reply, resolveConversation, simulateIncoming, useStore } from '../store';
import type { Conversation } from '../types';
import { Button, Chip, PageHead, Panel, cx } from '../ui/kit';

const CH: Record<Conversation['channel'], string> = { WhatsApp: 'bg-[#2f7d4f]', Instagram: 'bg-[#8a3f8f]', MercadoLibre: 'bg-[#e0b400] text-tinta', Web: 'bg-patente' };

export function Bandeja() {
  const { query } = useRoute();
  const convs = useStore((s) => s.conversations);
  const autoOn = useStore((s) => s.automations.find((a) => a.id === 'a_respuesta')?.active);
  const [tab, setTab] = useState<'abiertas' | 'resueltas'>('abiertas');
  const [sel, setSel] = useState<string | null>(query.get('c'));
  useEffect(() => { const c = query.get('c'); if (c) { setSel(c); readConversation(c); } }, [query]);

  const list = convs.filter((c) => (tab === 'abiertas' ? !c.resolved : c.resolved));
  const conv = convs.find((c) => c.id === sel);
  const open = (id: string) => { setSel(id); readConversation(id); };

  return (
    <div>
      <PageHead title="Bandeja" sub="WhatsApp, Instagram, MercadoLibre y la web en un solo lugar. Cada mensaje queda unido a la consulta de esa persona."
        actions={<Button onClick={() => open(simulateIncoming())}>Simular consulta entrante</Button>} />
      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <Panel bodyClass="">
          <div className="flex gap-1 border-b border-linea p-2" role="tablist">
            {(['abiertas', 'resueltas'] as const).map((t) => (
              <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cx('h-8 rounded-[6px] px-3 text-[14px] capitalize', tab === t ? 'bg-asfalto text-white' : 'text-gris hover:bg-hormigon')}>{t}</button>
            ))}
          </div>
          <ul className="divide-y divide-linea">
            {list.length === 0 && <li className="p-6 text-center text-[14px] text-gris">{tab === 'abiertas' ? 'No hay conversaciones abiertas. Las nuevas aparecen acá.' : 'Todavía no resolviste ninguna.'}</li>}
            {list.map((c) => {
              const last = c.messages[c.messages.length - 1];
              return (
                <li key={c.id}><button onClick={() => open(c.id)} aria-current={sel === c.id} className={cx('flex w-full gap-3 px-3 py-3 text-left', sel === c.id ? 'bg-patente-claro' : 'hover:bg-hormigon/50')}>
                  <span className={cx('grid size-9 shrink-0 place-items-center rounded-full text-white', CH[c.channel])}><MessageCircle className="size-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2"><span className={cx('truncate', c.unread ? 'font-semibold' : 'font-medium')}>{c.name}</span><span className="shrink-0 text-[12px] text-gris">{last.at}</span></span>
                    <span className="block truncate text-[13.5px] text-gris">{last.from === 'auto' ? 'Respuesta automática: ' : last.from === 'equipo' ? 'Vos: ' : ''}{last.text}</span>
                    <span className="mt-1 flex items-center gap-2"><Chip className="bg-hormigon text-gris">{c.tag}</Chip><span className="text-[12px] text-gris-2">{c.channel}</span>{c.unread && <span className="ml-auto size-2 rounded-full bg-senal" aria-label="Sin leer" />}</span>
                  </span>
                </button></li>
              );
            })}
          </ul>
        </Panel>

        {conv ? <Thread conv={conv} /> : (
          <Panel bodyClass="grid place-items-center px-6 py-16 text-center">
            <div><MessageCircle className="mx-auto size-8 text-gris-2" /><p className="mt-2 font-medium">Elegí una conversación</p>
              <p className="mt-1 max-w-[44ch] text-[14px] text-gris">{autoOn ? 'Las consultas nuevas reciben ficha, precio y horarios en segundos. Vos seguís desde ahí.' : 'La primera respuesta automática está apagada: cada consulta espera a que alguien la conteste.'}</p></div>
          </Panel>
        )}
      </div>
    </div>
  );
}

function Thread({ conv }: { conv: Conversation }) {
  const lead = useStore((s) => s.leads.find((l) => l.id === conv.leadId));
  const v = useStore((s) => s.vehicles.find((x) => x.id === lead?.vehicleId));
  const [text, setText] = useState('');
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [conv.messages.length]);
  const first = conv.name.split(' ')[0];
  const quick = v ? [
    `Hola ${first}, sí, el ${v.model} está disponible. ¿Te queda bien venir hoy a las 16:00 a manejarlo?`,
    `Te paso la simulación: con ${v.priceUSD >= 30000 ? 'U$S 12.000' : 'U$S 6.000'} de entrega podés financiar el resto hasta en 48 cuotas.`,
    `Para tasar tu auto mandame año, kilómetros y 4 fotos (frente, atrás, interior y tablero).`,
  ] : ['Hola, gracias por escribir. ¿En qué te podemos ayudar?'];

  return (
    <Panel className="flex flex-col" title={conv.name} sub={`${conv.channel}${v ? ` · consulta por ${v.brand} ${v.model} ${v.year}` : ''}`}
      action={<div className="flex gap-2">{lead && <Button variant="quiet" onClick={() => go('/consultas?l=' + lead.id)}>Ver consulta</Button>}{!conv.resolved && <Button onClick={() => resolveConversation(conv.id)}><CheckCheck className="size-4" />Resolver</Button>}</div>} bodyClass="flex flex-1 flex-col">
      <div className="scroll-thin max-h-[52vh] min-h-[280px] flex-1 space-y-2 overflow-y-auto bg-[#eef0ec] p-4">
        {conv.messages.map((m, i) => (
          <div key={i} className={cx('flex', m.from === 'cliente' ? 'justify-start' : 'justify-end')}>
            <div className={cx('max-w-[78%] rounded-[12px] px-3 py-2 text-[14.5px]', m.from === 'cliente' ? 'rounded-bl-[4px] bg-chapa' : m.from === 'auto' ? 'rounded-br-[4px] border border-dashed border-patente/40 bg-patente-claro' : 'rounded-br-[4px] bg-asfalto text-white')}>
              {m.from === 'auto' && <div className="mb-0.5 flex items-center gap-1 text-[12px] font-medium text-patente"><Bot className="size-3.5" />Respuesta automática</div>}
              {m.text}<div className={cx('mt-0.5 text-right text-[11.5px]', m.from === 'equipo' ? 'text-white/50' : 'text-gris-2')}>{m.at}</div>
            </div>
          </div>
        ))}
        <div ref={end} />
      </div>
      <div className="border-t border-linea p-3">
        <div className="mb-2 flex flex-wrap gap-1.5">{quick.map((q) => <button key={q} onClick={() => setText(q)} className="max-w-full truncate rounded-full border border-linea px-3 py-1 text-[13px] text-gris hover:border-gris-2 hover:text-tinta">{q.slice(0, 48)}…</button>)}</div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { reply(conv.id, text.trim()); setText(''); } }}>
          <input aria-label="Mensaje" value={text} onChange={(e) => setText(e.target.value)} placeholder={`Escribile a ${first}`} className="h-10 flex-1 rounded-[8px] border border-linea px-3 outline-none focus:border-patente" />
          <Button type="submit" variant="primary" disabled={!text.trim()} className="h-10"><Send className="size-4" />Enviar</Button>
        </form>
        <p className="mt-2 text-[12px] text-gris-2">Demo: el mensaje se guarda acá y no sale por ningún canal hasta conectar las cuentas.</p>
      </div>
    </Panel>
  );
}
