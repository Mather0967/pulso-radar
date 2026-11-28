import type { Scenario, Simulation } from '../../engine/types';
import { act, chain, edge, ev, fail, macro, msg, st, tok, wait } from '../dsl';

/*
 Map (col,row), misma grilla que la clínica:
   ads(0,0) → web(1,0)        stock(2,0)
                 ↓          ↗
   wa(0,1)  → asis(1,1) → pruebas(2,1) → conf(3,1)
                     ↘                   ↙    ↓
                       crm(2,2)   ←   seg(3,2)
*/

const nodes = [
  macro('ads', 'ads', [0, 0], 'Anuncios de la automotora', 'Unidades que se muestran solas', [
    st('pieza', 'Anuncio del modelo', 'system', 0, 0, 'Un anuncio muestra una unidad real del stock a gente de la zona.'),
    st('destino', 'Ficha del auto', 'system', 1, 0, 'Quien toca el anuncio llega a la ficha de esa unidad, con precio y fotos.'),
    st('origen', 'Origen registrado', 'system', 2, 0, 'Cada consulta queda unida a la campaña que la trajo.'),
  ]),
  macro('web', 'web', [1, 0], 'Web y publicaciones', 'Stock visible las 24 horas', [
    st('ficha', 'Ficha completa', 'system', 0, 0, 'Año, kilómetros, precio, fotos y si acepta usado en parte de pago.'),
    st('cuota', 'Cuota estimada', 'system', 1, 0, 'Muestra cuánto queda por mes según la entrega, sin llamar a nadie.'),
    st('form', 'Pedir prueba de manejo', 'system', 2, 0, 'La persona elige un horario y llega al vendedor con contexto.'),
  ]),
  macro('catalog', 'stock', [2, 0], 'Stock y patio', 'Qué hay, dónde está y cuánto deja', [
    st('disp', 'Unidad disponible', 'system', 0, 0, 'Confirma que el auto sigue en el patio y no está reservado.'),
    st('toma', 'Tasación del usado', 'human', 1, 0, 'El encargado revisa el auto que entrega el cliente y decide la oferta.'),
    st('dias', 'Días en el patio', 'system', 2, 0, 'Marca las unidades quietas para mover el precio a tiempo.'),
  ]),
  macro('whatsapp', 'wa', [0, 1], 'WhatsApp e Instagram', 'Consultas de compradores', [
    st('in', 'Consulta recibida', 'system', 0, 0, 'Cada mensaje entra a una bandeja, aunque llegue un domingo a la noche.'),
    st('motivo', 'Qué pide', 'ai', 1, 0, 'Distingue precio, prueba de manejo, financiación o un usado para entregar.'),
    st('derivar', 'Vendedor asignado', 'human', 1, 1, 'La negociación siempre la lleva una persona del equipo.'),
  ], [edge('in', 'motivo'), edge('motivo', 'derivar')]),
  macro('assistant', 'asis', [1, 1], 'Primera respuesta', 'Responde con datos reales del stock', [
    st('leer', 'Leer la consulta', 'ai', 0, 0, 'Lee el mensaje como lo escribió el cliente.'),
    st('datos', 'Responder con la ficha', 'ai', 1, 0, 'Precio, kilómetros y horarios para venir, en segundos.'),
    st('usado', 'Detectar usado', 'ai', 2, 0, 'Si menciona un auto para entregar, pide año, kilómetros y fotos.'),
    st('revision', 'Revisión del encargado', 'human', 2, 1, 'El precio del usado lo pone una persona. El asistente no tasa.'),
  ]),
  macro('agenda', 'pruebas', [2, 1], 'Pruebas de manejo', 'Horarios por vendedor', [
    st('buscar', 'Buscar horario', 'system', 0, 0, 'Ofrece horarios donde el auto y el vendedor están libres.'),
    st('reservar', 'Reservar prueba', 'system', 1, 0, 'Guarda la prueba en la agenda del vendedor.'),
    st('liberar', 'Liberar el auto', 'system', 2, 0, 'Si se cancela, el auto vuelve a estar disponible para otra prueba.'),
    st('reprog', 'Mover la prueba', 'ai', 1, 1, 'Si el cliente no puede, ofrece otro horario.'),
  ], [edge('buscar', 'reservar'), edge('reservar', 'liberar', 'si cancela'), edge('reservar', 'reprog', 'si no puede')]),
  macro('confirm', 'conf', [3, 1], 'Confirmaciones', 'Recordatorio antes de la prueba', [
    st('pedir', 'Pedir confirmación', 'system', 0, 0, 'Tres horas antes, pregunta si viene y qué tiene que traer.'),
    st('recordar', 'Enviar recordatorio', 'system', 1, 0, 'Dirección, libreta vigente y nombre del vendedor.'),
    st('silencio', 'Detectar silencio', 'system', 1, 1, 'Identifica quién no respondió antes de que el vendedor espere de más.'),
    st('avisar', 'Avisar al vendedor', 'human', 2, 1, 'Crea una tarea para llamar solo a quien hace falta.'),
  ], [edge('pedir', 'recordar'), edge('pedir', 'silencio'), edge('silencio', 'avisar')]),
  macro('followup', 'seg', [3, 2], 'Después de la venta', 'Entrega, service y reseña', [
    st('service', 'Service a los 10.000 km', 'system', 0, 0, 'Propone el turno del taller sin depender de la memoria.'),
    st('resena', 'Cómo le fue', 'ai', 1, 0, 'Pregunta cómo le fue con el auto una semana después.'),
    st('tarea', 'Tarea del equipo', 'human', 1, 1, 'Si algo no está bien, avisa al encargado.'),
  ], [edge('service', 'resena'), edge('resena', 'tarea')]),
  macro('crm', 'crm', [2, 2], 'Consultas y ventas', 'Cada comprador, en qué etapa está', [
    st('nueva', 'Consulta nueva', 'system', 0, 0, 'Registra quién preguntó, por qué auto y desde dónde.'),
    st('prueba', 'Prueba agendada', 'system', 1, 0, 'Todo el equipo ve quién viene a manejar y cuándo.'),
    st('pendiente', 'Próximo paso', 'system', 2, 0, 'Señala qué falta para cerrar y quién lo tiene que hacer.'),
  ]),
];

const edges = [
  edge('ads', 'web'), edge('web', 'asis'), edge('wa', 'asis'), edge('asis', 'stock'), edge('asis', 'pruebas'),
  edge('pruebas', 'conf'), edge('asis', 'crm'), edge('conf', 'crm'), edge('conf', 'seg'), edge('seg', 'crm'),
];

/* ── simulations ── */

const problema: Simulation = {
  id: 'problema', label: 'Así se pierde hoy una venta',
  steps: [
    ...msg('chat', 'Buenas, ¿el Corolla Cross híbrido lo tienen para entrega inmediata?'),
    act('wa', 'Mensaje nuevo · domingo 22:10'),
    ...msg('chat', 'Tengo un Onix 2019 para entregar, 72 mil km.'),
    wait(2600, 'Es domingo: nadie lo ve hasta el lunes', 'wa'),
    wait(2800, 'Lunes 11:20 · el vendedor está con un cliente en el patio', 'wa'),
    ...msg('chat', 'Hola Gonzalo, recién vemos tu mensaje. Sí, lo tenemos. ¿Cuándo querés venir?', 'business'),
    ...msg('chat', 'Gracias, ya reservé uno en otra automotora.'),
    fail('wa', 'Gonzalo compró en otro lado', { dur: 1200 }),
    wait(2600, '11:30 · la prueba de Lucía nunca se confirmó', 'conf'),
    ev({ surface: 'agenda', type: 'calendar.book', id: 'l1130', day: 'Hoy', time: '11:30', label: 'Tracker · Lucía F. · No vino' }),
    ev({ surface: 'agenda', type: 'calendar.cancel', id: 'l1130' }),
    fail('conf', 'El vendedor esperó 40 minutos con el auto lavado', { dur: 1400 }),
  ],
};

const solicitud: Simulation = {
  id: 'solicitud', label: 'La consulta se responde sola',
  steps: [
    ...msg('chat', 'Buenas, ¿el Corolla Cross híbrido lo tienen para entrega inmediata?'),
    act('wa/in', 'Consulta recibida · domingo 22:10', { dur: 700 }),
    ...msg('chat', 'Tengo un Onix 2019 para entregar, 72 mil km.', 'customer', undefined, { par: true }),
    tok('wa/in>motivo'),
    act('wa/motivo', 'Pregunta disponibilidad y entrega un usado'),
    tok('wa>asis', 'Consulta de Gonzalo'),
    act('asis/leer', 'Leyendo el mensaje completo'),
    tok('asis>stock', 'Corolla Cross'),
    act('stock/disp', 'Hay uno en el showroom, sin reservar', { dur: 1100 }),
    ev({ surface: 'consulta', type: 'panel.row', id: 'auto', cells: ['Auto', 'Toyota Corolla Cross XEi Híbrido 0 km'] }, { par: true }),
    ev({ surface: 'consulta', type: 'panel.row', id: 'precio', cells: ['Precio', 'U$S 41.900'] }),
    tok('asis/leer>datos'),
    act('asis/datos', 'Responde con precio y horarios', { dur: 1000 }),
    ...msg('chat', 'Hola Gonzalo 👋 Sí, el Corolla Cross híbrido está en el showroom, para entrega inmediata: U$S 41.900. ¿Querés venir a manejarlo? Tenemos lugar mañana a las 10:30 o a las 16:00.', 'bot'),
    tok('asis/datos>usado'),
    act('asis/usado', 'Hay un Onix 2019 para entregar', { dur: 1100 }),
    ...msg('chat', 'Para darte un valor por tu Onix mandame 4 fotos: frente, atrás, interior y tablero encendido.', 'bot'),
    wait(1400, 'Gonzalo manda las fotos'),
    ev({ surface: 'consulta', type: 'panel.row', id: 'usado', cells: ['Usado', 'Chevrolet Onix 2019 · 72.000 km'], status: 'Revisión humana' }, { par: true }),
    tok('asis/usado>revision'),
    wait(2600, 'Esperando al encargado', 'asis/revision'),
    act('asis/revision', 'Martín revisa las fotos y pone la oferta', { dur: 1000 }),
    act('stock/toma', 'Oferta por el Onix: U$S 10.700', { dur: 1000, par: true }),
    ev({ surface: 'consulta', type: 'panel.status', id: 'usado', status: 'Ofertado por Martín' }, { par: true }),
    tok('asis>crm', 'Consulta nueva'),
    act('crm/nueva', undefined, { dur: 700 }),
    ev({ surface: 'crm', type: 'crm.card', id: 'gonzalo', stage: 'Consultas', title: 'Gonzalo P.', note: 'Corolla Cross · entrega Onix 2019' }, { par: true }),
    wait(800),
  ],
};

const turno: Simulation = {
  id: 'turno', label: 'Prueba de manejo agendada', continues: 'solicitud',
  steps: [
    ...msg('chat', 'Mañana 10:30 me sirve 👍'),
    tok('asis>pruebas', 'Mañana 10:30'),
    act('pruebas/buscar', 'Auto y vendedor libres a esa hora', { dur: 1200 }),
    tok('pruebas/buscar>reservar'),
    act('pruebas/reservar', 'Prueba reservada: mañana 10:30'),
    ev({ surface: 'agenda', type: 'calendar.book', id: 'g1030', day: 'Mañana', time: '10:30', label: 'Corolla Cross · Gonzalo P. · Sin confirmar' }, { par: true }),
    ev({ surface: 'crm', type: 'crm.move', id: 'gonzalo', stage: 'Prueba de manejo', note: 'Mañana 10:30 · Martín' }),
    act('crm/prueba', 'Todo el equipo sabe quién viene', { dur: 900, par: true }),
    wait(900),
  ],
};

const confirmar: Simulation = {
  id: 'confirmar', label: 'Pedir confirmación', continues: 'turno',
  steps: [
    tok('pruebas>conf', 'Prueba de Gonzalo'),
    act('conf/pedir', 'Tres horas antes, por WhatsApp'),
    ...msg('chat', 'Hola Gonzalo, te esperamos hoy a las 10:30 para manejar el Corolla Cross. Traé tu libreta vigente.', 'bot', {
      title: 'Prueba de manejo',
      lines: [
        { label: 'Hora', value: 'Hoy 10:30' },
        { label: 'Auto', value: 'Corolla Cross XEi Híbrido' },
        { label: 'Dónde', value: 'Av. Italia 4410' },
        { label: 'Vendedor', value: 'Martín Olivera' },
      ],
      total: 'Confirmo · Cambiar hora',
    }),
    tok('conf>crm', 'Esperando confirmación'),
    act('crm/pendiente', 'Queda a la vista del vendedor', { dur: 1000 }),
  ],
};

const recordar: Simulation = {
  id: 'recordar', label: '¿Y si no confirma?', continues: 'confirmar',
  steps: [
    wait(2200, 'Pasa una hora y Gonzalo no responde', 'conf/pedir'),
    {
      do: 'choice', id: 'sin-confirmar', prompt: '¿Qué pasa si Gonzalo no confirma?',
      options: [
        {
          id: 'recordatorio', label: 'Enviar un recordatorio',
          steps: [
            act('conf/pedir', undefined, { dur: 400 }),
            tok('conf/pedir>recordar'),
            act('conf/recordar', 'Recordatorio breve, con la dirección'),
            ...msg('chat', 'Te recordamos la prueba de hoy a las 10:30. Si necesitás otro horario, avisá por acá.', 'bot'),
            wait(1600, 'Gonzalo responde'),
            ...msg('chat', 'Confirmo, voy con mi señora.'),
            ev({ surface: 'agenda', type: 'calendar.book', id: 'g1030', day: 'Mañana', time: '10:30', label: 'Corolla Cross · Gonzalo P. · Confirmado' }),
            tok('conf>crm'),
            ev({ surface: 'crm', type: 'crm.move', id: 'gonzalo', stage: 'Negociación', note: 'Manejó el Corolla · oferta por el Onix' }),
            act('crm/pendiente', 'Después de manejar, la negociación sigue con Martín', { dur: 1200, par: true }),
            tok('conf>seg'),
            act('seg/service', 'Si compra, el service ya queda programado', { dur: 1300 }),
          ],
        },
        {
          id: 'tarea', label: 'Avisar al vendedor',
          steps: [
            act('conf/pedir', undefined, { dur: 400 }),
            tok('conf/pedir>silencio'),
            act('conf/silencio', 'Sin respuesta a una hora de la prueba'),
            tok('conf/silencio>avisar'),
            act('conf/avisar', 'Tarea para Martín: llamar a Gonzalo', { dur: 1600 }),
            tok('conf>crm'),
            ev({ surface: 'crm', type: 'crm.move', id: 'gonzalo', stage: 'Seguimiento', note: 'Llamar antes de las 10 · Martín' }),
            act('crm/pendiente', 'Nadie tiene que acordarse: está anotado', { dur: 1400, par: true }),
          ],
        },
        {
          id: 'liberar', label: 'Liberar el auto',
          steps: [
            act('conf/pedir', undefined, { dur: 400 }),
            tok('conf/pedir>silencio'),
            act('conf/silencio', 'Sin respuesta a la hora de la prueba'),
            ...msg('chat', 'Gonzalo, como no tuvimos respuesta liberamos el horario de hoy. Si querés, te buscamos otro.', 'bot'),
            act('pruebas/liberar', 'El Corolla queda libre para otra prueba', { dur: 1200 }),
            ev({ surface: 'agenda', type: 'calendar.cancel', id: 'g1030' }, { par: true }),
            ev({ surface: 'agenda', type: 'calendar.book', id: 'g1030b', day: 'Mañana', time: '10:30', label: 'Disponible' }),
            tok('conf>crm'),
            ev({ surface: 'crm', type: 'crm.move', id: 'gonzalo', stage: 'Seguimiento', note: 'Prueba liberada · ofrecer otro día' }),
            act('crm/pendiente', 'Otro cliente puede manejarlo a esa hora', { dur: 1400, par: true }),
          ],
        },
      ],
    },
  ],
};

const web: Simulation = {
  id: 'web', label: 'Del anuncio a la prueba', surfaces: ['store', 'crm'],
  steps: [
    ev({ surface: 'ad', type: 'ad.show', headline: 'Hilux SRV 4x4 2021, 68.000 km, lista para entregar', body: 'Costanera Autos · Av. Italia 4410 · aceptamos tu usado', cta: 'Ver la ficha' }),
    act('ads/pieza', 'Anuncio de una unidad real del patio'),
    tok('ads/pieza>destino'),
    act('ads/destino'),
    ev({ surface: 'ad', type: 'ad.click' }),
    tok('ads>web', 'Rodrigo tocó el anuncio'),
    act('web/ficha', 'Rodrigo mira fotos, kilómetros y precio', { dur: 1200 }),
    ev({ surface: 'store', type: 'store.view', product: 'Toyota Hilux SRV 4x4 2021', detail: '68.400 km · U$S 46.500 · acepta usado', cta: 'Pedir prueba de manejo' }, { par: true }),
    wait(1800),
    tok('web/ficha>cuota'),
    act('web/cuota', 'Con U$S 18.000 de entrega: 48 cuotas', { dur: 1400 }),
    tok('web/cuota>form'),
    act('web/form', 'Rodrigo pide manejarla el sábado · 23:05', { dur: 1200 }),
    tok('web>asis'),
    act('asis/datos', 'Confirma disponibilidad y horario', { dur: 1200 }),
    tok('asis>crm', 'Consulta nueva'),
    act('crm/nueva', 'Rodrigo queda registrado, con origen: anuncio'),
    ev({ surface: 'crm', type: 'crm.card', id: 'rodrigo', stage: 'Consultas', title: 'Rodrigo C.', note: 'Hilux 2021 · desde anuncio' }, { par: true }),
    act('ads/origen', 'La campaña sabe qué consulta trajo', { par: true, dur: 1200 }),
    tok('asis>pruebas', 'Sábado'),
    act('pruebas/reservar', 'Prueba agendada', { dur: 1000 }),
    ev({ surface: 'agenda', type: 'calendar.book', id: 's1000', day: 'Sábado', time: '10:00', label: 'Hilux · Rodrigo C. · Diego' }, { par: true }),
    ev({ surface: 'crm', type: 'crm.move', id: 'rodrigo', stage: 'Prueba de manejo', note: 'Sábado 10:00 · Diego' }),
    wait(1000),
  ],
};

const cierre: Simulation = {
  id: 'cierre', label: 'Todo conectado',
  steps: [
    tok(['wa>asis', 'web>asis'], undefined, { dur: 900 }),
    ev({ surface: 'resumen', type: 'panel.row', id: 'r1', cells: ['Cada consulta respondida en minutos, también el domingo'] }, { par: true }),
    tok(['asis>stock', 'asis>pruebas'], undefined, { dur: 900 }),
    ev({ surface: 'resumen', type: 'panel.row', id: 'r2', cells: ['El precio del usado lo decide una persona'] }, { par: true }),
    tok('pruebas>conf', undefined, { dur: 900 }),
    tok(['conf>crm', 'conf>seg'], undefined, { dur: 900 }),
    ev({ surface: 'resumen', type: 'panel.row', id: 'r3', cells: ['Pruebas de manejo confirmadas sin llamar una por una'] }, { par: true }),
    tok('seg>crm', undefined, { dur: 900 }),
    ev({ surface: 'resumen', type: 'panel.row', id: 'r4', cells: ['Los vendedores venden, no persiguen mensajes'] }, { dur: 1800 }),
  ],
};

/* Before / after: same case, two lanes. Same col = same stage. */
const antes: Simulation = {
  id: 'antes', label: 'Hoy',
  steps: [
    wait(2400, 'Gonzalo escribe el domingo · se lee el lunes', 'cmp/leer'),
    act('cmp/leer', undefined, { dur: 500 }),
    tok('cmp/leer>buscar', undefined, { dur: 1000 }),
    wait(2400, '¿Sigue el Corolla? El vendedor va a ver al patio', 'cmp/buscar'),
    act('cmp/buscar', 'Está, pero nadie anotó el precio actualizado', { dur: 1400 }),
    tok('cmp/buscar>tasar', undefined, { dur: 900 }),
    act('cmp/tasar', 'Tasar el Onix por teléfono, a ojo', { dur: 1600 }),
    tok('cmp/tasar>anotar', undefined, { dur: 900 }),
    act('cmp/anotar', 'Anotar la prueba en un cuaderno', { dur: 1200 }),
    tok('cmp/anotar>recordar', undefined, { dur: 900 }),
    wait(2400, 'La mañana de la prueba, si alguien se acuerda', 'cmp/recordar'),
    act('cmp/recordar', undefined, { dur: 600 }),
    tok('cmp/recordar>esperar', undefined, { dur: 900 }),
    wait(2200, 'El vendedor espera con el auto lavado', 'cmp/esperar'),
    fail('cmp/esperar', 'Gonzalo ya había comprado en otro lado', { dur: 1200 }),
  ],
};

const despues: Simulation = {
  id: 'despues', label: 'Con RIVECT',
  steps: [
    act('cmp/respuesta', 'Respuesta con ficha y precio en segundos', { dur: 1000 }),
    tok('cmp/respuesta>revision', undefined, { dur: 800 }),
    wait(1600, 'El encargado pone la oferta por el usado', 'cmp/revision'),
    act('cmp/revision', undefined, { dur: 500 }),
    tok('cmp/revision>horario', undefined, { dur: 800 }),
    act('cmp/horario', 'Horarios reales de prueba', { dur: 1000 }),
    tok('cmp/horario>recordatorio', undefined, { dur: 1300 }),
    act('cmp/recordatorio', 'Confirmación tres horas antes', { dur: 1200 }),
    tok('cmp/recordatorio>tarea', undefined, { dur: 800 }),
    act('cmp/tarea', 'El vendedor llama solo si hace falta', { dur: 1200 }),
  ],
};

const consulta: Simulation = {
  id: 'consulta', label: 'Simular una consulta', surfaces: ['chat', 'agenda'],
  steps: [...solicitud.steps, ...turno.steps, ...confirmar.steps, ...recordar.steps],
};

export const automotora: Scenario = {
  id: 'automotora',
  business: { label: 'Automotora', icon: 'car', tagline: 'Consultas, pruebas de manejo y usados' },
  nodes,
  edges,
  surfaces: {
    chat: { kind: 'chat', title: 'WhatsApp', contact: 'Gonzalo P.', integration: 'whatsapp' },
    consulta: { kind: 'panel', title: 'Consulta organizada', columns: ['Dato', 'Detalle'], integration: 'assistant' },
    agenda: {
      kind: 'calendar', title: 'Pruebas de manejo', integration: 'calendar',
      seed: [
        { surface: 'agenda', type: 'calendar.book', id: 'l1130', day: 'Hoy', time: '11:30', label: 'Tracker · Lucía F. · Sin confirmar' },
        { surface: 'agenda', type: 'calendar.book', id: 'g1030', day: 'Mañana', time: '10:30', label: 'Disponible' },
        { surface: 'agenda', type: 'calendar.book', id: 'm1500', day: 'Mañana', time: '15:00', label: 'Kicks · Camila R. · Confirmado' },
        { surface: 'agenda', type: 'calendar.book', id: 'm1600', day: 'Mañana', time: '16:00', label: 'Disponible' },
        { surface: 'agenda', type: 'calendar.book', id: 's1100', day: 'Sábado', time: '11:00', label: 'Disponible' },
      ],
    },
    crm: {
      kind: 'crm', title: 'Consultas', integration: 'crm', stages: ['Consultas', 'Prueba de manejo', 'Negociación', 'Seguimiento'],
      seed: [
        { surface: 'crm', type: 'crm.card', id: 'lucia', stage: 'Prueba de manejo', title: 'Lucía F.', note: 'Tracker hoy 11:30 · sin respuesta' },
        { surface: 'crm', type: 'crm.card', id: 'florencia', stage: 'Negociación', title: 'Florencia S.', note: 'HR-V · entrega Celerio 2017' },
        { surface: 'crm', type: 'crm.card', id: 'andres', stage: 'Seguimiento', title: 'Andrés V.', note: 'Ranger · avisar si baja de precio' },
      ],
    },
    ad: { kind: 'ad', title: 'Anuncio en redes', integration: 'ads' },
    store: { kind: 'store', title: 'Web de la automotora', integration: 'web' },
    resumen: { kind: 'panel', title: 'Lo que vimos hoy', columns: ['Qué cambia'] },
  },
  sims: { problema, solicitud, turno, confirmar, recordar, web, cierre, antes, despues, consulta },
  quickSims: ['consulta', 'web'],
  comparisons: [
    {
      id: 'cmp', title: 'Antes y después', caseLabel: 'Gonzalo pregunta por el Corolla Cross un domingo',
      before: {
        nodes: [
          { ...st('leer', 'Se lee el lunes', 'human', 0, 0), fate: 'automated' },
          { ...st('buscar', 'Ir al patio a ver si está', 'human', 1, 0), fate: 'removed' },
          { ...st('tasar', 'Tasar el usado a ojo', 'human', 2, 0), fate: 'human' },
          { ...st('anotar', 'Anotar en el cuaderno', 'human', 3, 0), fate: 'removed' },
          { ...st('recordar', 'Llamar para recordar', 'human', 4, 0), fate: 'automated' },
          { ...st('esperar', 'Esperar a quien no viene', 'human', 5, 0), fate: 'removed' },
        ],
        edges: chain('leer', 'buscar', 'tasar', 'anotar', 'recordar', 'esperar'),
      },
      after: {
        nodes: [
          st('respuesta', 'Respuesta con la ficha', 'ai', 0, 0),
          st('revision', 'Oferta del encargado', 'human', 2, 1),
          st('horario', 'Horarios reales', 'system', 3, 0),
          st('recordatorio', 'Confirmación automática', 'system', 4, 0),
          st('tarea', 'Tarea si hace falta', 'human', 5, 0),
        ],
        edges: [edge('respuesta', 'horario'), edge('respuesta', 'revision'), edge('revision', 'horario'), ...chain('horario', 'recordatorio', 'tarea')],
      },
      beforeSim: 'antes',
      afterSim: 'despues',
    },
  ],
  diagnosis: [
    { id: 'tarde', label: 'Respondemos tarde las consultas', blurb: 'Veamos qué pasa con un mensaje de domingo a la noche.', nodes: ['wa', 'asis'], chapter: 'problema' },
    { id: 'plantones', label: 'Clientes que no vienen a la prueba', blurb: 'Miremos el recorrido antes de que el vendedor espere de más.', nodes: ['conf', 'pruebas'], chapter: 'agenda' },
    { id: 'usados', label: 'Tasar usados nos lleva tiempo', blurb: 'Veamos cómo llega el usado con fotos y datos.', nodes: ['asis', 'stock'], chapter: 'solicitud' },
    { id: 'quietos', label: 'Autos quietos en el patio', blurb: 'Veamos cómo marcar las unidades que no se mueven.', nodes: ['stock'], chapter: 'solicitud' },
    { id: 'seguimiento', label: 'Se pierden interesados', blurb: 'Veamos dónde queda anotado el próximo paso.', nodes: ['crm', 'seg'], chapter: 'agenda' },
    { id: 'origen', label: 'No sabemos qué anuncio vende', blurb: 'Veamos cómo registrar el origen de cada consulta.', nodes: ['crm', 'ads'], chapter: 'ecosistema' },
  ],
  services: [
    { id: 'marketing', label: 'Marketing digital', blurb: 'Anuncios de unidades reales, con el origen de cada consulta.', nodes: ['ads'], chapter: 'ecosistema' },
    { id: 'webdev', label: 'Páginas web', blurb: 'El stock publicado con ficha, cuota y pedido de prueba.', nodes: ['web'], chapter: 'ecosistema' },
    { id: 'ia', label: 'Inteligencia artificial', blurb: 'Primera respuesta con datos reales y pedido de fotos del usado.', nodes: ['asis'], chapter: 'solicitud' },
    { id: 'auto', label: 'Automatización', blurb: 'Confirmaciones de prueba, service y reseñas sin llamar uno por uno.', nodes: ['pruebas', 'conf', 'seg'], chapter: 'agenda' },
    { id: 'software', label: 'Software a medida', blurb: 'Stock, tasaciones y consultas en un solo sistema.', nodes: ['stock', 'crm'], chapter: 'agenda' },
  ],
  tour: {
    chapters: [
      {
        id: 'problema', title: 'La consulta del domingo',
        beats: [
          { dur: 4200, camera: 'all', highlight: ['wa', 'pruebas', 'conf'], caption: 'Así se ve una automotora por dentro.' },
          { dur: 3800, camera: { nodes: ['wa', 'asis', 'pruebas', 'conf'], maxZoom: 1.1 }, surfaces: ['chat', 'agenda'], sim: { sim: 'problema' }, caption: 'Las consultas llegan cuando el salón está cerrado.' },
          { dur: 5000, caption: 'Gonzalo escribe un domingo: quiere el Corolla y entregar su Onix.' },
          { dur: 5000, caption: 'Primero hay que confirmar stock, precio y valor del usado.' },
          { dur: 'sim', caption: 'Y una prueba sin confirmar deja al vendedor esperando.' },
        ],
      },
      {
        id: 'solicitud', title: 'Responder con datos reales',
        beats: [
          { dur: 4200, sim: null, surfaces: [], camera: 'all', highlight: ['wa', 'asis', 'stock', 'pruebas', 'conf', 'crm'], caption: 'Ahora, el mismo mensaje con la automotora conectada.' },
          { dur: 4600, expanded: ['wa'], camera: { nodes: ['wa', 'asis'] }, surfaces: ['chat'], sim: { sim: 'solicitud' }, caption: 'La consulta se entiende apenas llega.' },
          { dur: 6000, expanded: ['asis'], camera: { nodes: ['asis', 'stock'] }, surfaces: ['chat', 'consulta'], caption: 'Precio y disponibilidad salen del stock, no de la memoria.' },
          { dur: 5000, highlight: ['asis', 'asis/usado', 'asis/revision', 'stock'], caption: 'El usado llega con fotos y datos para tasarlo.' },
          { dur: 'sim', caption: 'La oferta la pone el encargado. El asistente no tasa.' },
        ],
      },
      {
        id: 'agenda', title: 'Agendar, confirmar, no esperar',
        beats: [
          { dur: 4000, expanded: ['pruebas'], camera: { nodes: ['asis', 'pruebas'] }, surfaces: ['chat', 'agenda'], sim: { sim: 'turno' }, highlight: ['asis', 'pruebas', 'conf'], caption: 'La agenda ofrece horarios reales de prueba.' },
          { dur: 'sim', caption: 'Gonzalo elige y la prueba queda reservada.' },
          { dur: 3600, expanded: ['conf'], camera: { nodes: ['pruebas', 'conf', 'crm'] }, surfaces: ['chat', 'crm'], sim: { sim: 'confirmar' }, highlight: ['pruebas', 'conf', 'crm'], caption: 'Cada prueba tiene su confirmación.' },
          { dur: 'sim', caption: 'Si necesita cambiarla, la agenda se actualiza.' },
          { dur: 'sim', hold: true, surfaces: ['chat', 'agenda'], highlight: ['pruebas', 'conf', 'crm', 'seg'], camera: { nodes: ['pruebas', 'conf', 'crm', 'seg'] }, sim: { sim: 'recordar' }, caption: '¿Qué pasa si Gonzalo no confirma?' },
          { dur: 'sim', surfaces: ['chat', 'crm'], sim: { sim: 'recordar', choices: { 'sin-confirmar': 'recordatorio' } }, caption: 'Un recordatorio corto, y la prueba queda confirmada.' },
          { dur: 4800, highlight: ['conf', 'conf/silencio', 'conf/avisar'], camera: { nodes: ['conf'] }, caption: 'Si no responde, el vendedor sabe a quién llamar.' },
          { dur: 4200, caption: 'La negociación sigue siendo de una persona.' },
        ],
      },
      {
        id: 'ecosistema', title: 'Del anuncio al patio',
        beats: [
          { dur: 4200, expanded: [], camera: 'all', highlight: ['ads', 'web', 'asis', 'pruebas', 'crm'], surfaces: [], sim: null, caption: 'La venta puede empezar antes del primer mensaje.' },
          { dur: 7000, expanded: ['ads', 'web'], camera: { nodes: ['ads', 'web'] }, surfaces: ['ad', 'store'], sim: { sim: 'web' }, caption: 'Un anuncio de la Hilux lleva a su ficha real.' },
          { dur: 6500, expanded: ['web'], camera: { nodes: ['web', 'asis'] }, surfaces: ['store', 'crm'], caption: 'Precio y cuota a la vista bajan las preguntas repetidas.' },
          { dur: 'sim', expanded: [], camera: { nodes: ['web', 'asis', 'pruebas', 'crm'] }, surfaces: ['agenda', 'crm'], caption: 'La consulta llega al vendedor con contexto.' },
        ],
      },
      {
        id: 'comparar', title: 'Antes y después',
        beats: [
          { dur: 3600, view: { kind: 'compare', id: 'cmp', phase: 'before' }, expanded: [], camera: 'all', highlight: null, surfaces: [], sim: null, caption: 'Es la misma consulta, con dos recorridos distintos.' },
          { dur: 7000, sim: { sim: 'antes' }, caption: 'Hoy, la venta depende de que alguien lea a tiempo.' },
          { dur: 'sim', caption: 'Las esperas aparecen entre el patio, el teléfono y el cuaderno.' },
          { dur: 5200, view: { kind: 'compare', id: 'cmp', phase: 'shift' }, sim: null, caption: 'Algunos pasos desaparecen. Otros se hacen solos.' },
          { dur: 'sim', view: { kind: 'compare', id: 'cmp', phase: 'after' }, sim: { sim: 'despues' }, caption: 'El recorrido deja de depender de un cuaderno.' },
          { dur: 5600, highlight: ['cmp/revision', 'cmp/tarea', 'cmp/tasar'], caption: 'El precio del usado y la negociación siguen en manos del equipo.' },
          { dur: 4200, highlight: null, caption: 'El patio y los clientes siguen siendo de la automotora.' },
        ],
      },
      {
        id: 'impacto', title: 'Lo que cambia',
        beats: [
          { dur: 4200, view: { kind: 'map' }, expanded: [], camera: 'all', highlight: null, surfaces: ['resumen'], sim: { sim: 'cierre' }, caption: 'No se trata de reemplazar vendedores.' },
          { dur: 4600, caption: 'Se trata de que ninguna consulta quede sin respuesta.' },
          { dur: 4400, caption: 'Cada automotora define qué se automatiza primero.' },
          { dur: 5000, camera: { nodes: ['wa', 'asis', 'pruebas', 'conf'] }, caption: 'RIVECT diseña el recorrido con vos.' },
        ],
      },
    ],
  },
};
