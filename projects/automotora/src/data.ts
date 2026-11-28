import type { Automation, State, Vehicle } from './types';

/** Lugares del predio: showroom (0 km bajo techo), patio de usados, preparación (taller) y entregas. */
export const SPOTS = {
  showroom: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'],
  patioA: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8'],
  patioB: ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8'],
  prep: ['P1', 'P2', 'P3'],
  delivery: ['E1', 'E2'],
} as const;

export const SELLERS = ['Martín Olivera', 'Carolina Suárez', 'Diego Pintos'] as const;

const v = (p: Partial<Vehicle> & Pick<Vehicle, 'id' | 'plate' | 'brand' | 'model' | 'version' | 'year' | 'km' | 'priceUSD' | 'spot'>): Vehicle => ({
  fuel: 'Nafta', gearbox: 'Manual', color: { name: 'Gris plata', hex: '#B9BEC4' }, body: 'hatch', condition: p.km === 0 ? '0 km' : 'Usado',
  costUSD: Math.round(p.priceUSD * 0.84), prepUSD: p.km === 0 ? 0 : 450, status: 'disponible', daysInStock: 12, views7d: 140, published: true, ...p,
});

export const seedVehicles = (): Vehicle[] => [
  v({ id: 'v01', plate: '0 KM', brand: 'Toyota', model: 'Corolla Cross', version: 'XEi Híbrido', year: 2026, km: 0, priceUSD: 41900, spot: 'S1', fuel: 'Híbrido', gearbox: 'Automática', body: 'suv', color: { name: 'Blanco perla', hex: '#EEEDE8' }, daysInStock: 9, views7d: 612 }),
  v({ id: 'v02', plate: '0 KM', brand: 'Volkswagen', model: 'Polo Track', version: 'MSI 1.6', year: 2026, km: 0, priceUSD: 21490, spot: 'S2', color: { name: 'Azul Biscay', hex: '#2C4C7E' }, daysInStock: 21, views7d: 388 }),
  v({ id: 'v03', plate: '0 KM', brand: 'BYD', model: 'Dolphin Mini', version: 'GL', year: 2026, km: 0, priceUSD: 24990, spot: 'S3', fuel: 'Eléctrico', gearbox: 'Automática', color: { name: 'Verde agua', hex: '#8FC3B5' }, daysInStock: 4, views7d: 920, status: 'reservado' }),
  v({ id: 'v04', plate: '0 KM', brand: 'Chevrolet', model: 'Onix', version: 'LT Turbo', year: 2026, km: 0, priceUSD: 22990, spot: 'S4', body: 'sedan', color: { name: 'Rojo Carmín', hex: '#A3262A' }, daysInStock: 33, views7d: 254 }),
  v({ id: 'v05', plate: '0 KM', brand: 'Renault', model: 'Kardian', version: 'Evolution', year: 2026, km: 0, priceUSD: 25690, spot: 'S5', body: 'suv', color: { name: 'Gris Cassiopée', hex: '#7D8187' }, daysInStock: 15, views7d: 301 }),
  v({ id: 'v06', plate: '0 KM', brand: 'Fiat', model: 'Pulse', version: 'Drive 1.3', year: 2026, km: 0, priceUSD: 23290, spot: 'S6', body: 'suv', color: { name: 'Negro Vesubio', hex: '#2A2B2E' }, daysInStock: 48, views7d: 176 }),

  v({ id: 'v07', plate: 'SCB 4821', brand: 'Toyota', model: 'Hilux', version: 'SRV 4x4 2.8', year: 2021, km: 68400, priceUSD: 46500, spot: 'A1', fuel: 'Diésel', gearbox: 'Automática', body: 'pickup', color: { name: 'Gris plata', hex: '#B9BEC4' }, daysInStock: 6, views7d: 845, status: 'prueba' }),
  v({ id: 'v08', plate: 'SBV 1077', brand: 'Volkswagen', model: 'Amarok', version: 'Highline V6', year: 2019, km: 112300, priceUSD: 39800, spot: 'A2', fuel: 'Diésel', gearbox: 'Automática', body: 'pickup', color: { name: 'Negro', hex: '#26282B' }, daysInStock: 74, views7d: 133 }),
  v({ id: 'v09', plate: 'SDA 3390', brand: 'Peugeot', model: '208', version: 'Allure 1.6', year: 2020, km: 54200, priceUSD: 15900, spot: 'A3', color: { name: 'Azul Vertigo', hex: '#2F5FA8' }, daysInStock: 18, views7d: 402 }),
  v({ id: 'v10', plate: 'SCZ 8812', brand: 'Chevrolet', model: 'Tracker', version: 'Premier 1.2T', year: 2022, km: 39800, priceUSD: 26900, spot: 'A4', gearbox: 'Automática', body: 'suv', color: { name: 'Blanco', hex: '#F1F1EF' }, daysInStock: 11, views7d: 518, status: 'reservado' }),
  v({ id: 'v11', plate: 'SBH 5524', brand: 'Suzuki', model: 'Swift', version: 'GLX 1.2', year: 2019, km: 71500, priceUSD: 12900, spot: 'A5', color: { name: 'Rojo', hex: '#B8312F' }, daysInStock: 27, views7d: 289 }),
  v({ id: 'v12', plate: 'SDF 2045', brand: 'Hyundai', model: 'HB20', version: 'Comfort Plus', year: 2021, km: 46300, priceUSD: 14800, spot: 'A6', color: { name: 'Gris grafito', hex: '#5A5F66' }, daysInStock: 9, views7d: 366 }),
  v({ id: 'v13', plate: 'SCK 7701', brand: 'Nissan', model: 'Kicks', version: 'Advance CVT', year: 2022, km: 33100, priceUSD: 23400, spot: 'A7', gearbox: 'Automática', body: 'suv', color: { name: 'Naranja Monarca', hex: '#D3692C' }, daysInStock: 3, views7d: 210 }),
  v({ id: 'v14', plate: 'SBR 9938', brand: 'Ford', model: 'Ranger', version: 'XLT 3.2 4x4', year: 2020, km: 98200, priceUSD: 37900, spot: 'A8', fuel: 'Diésel', body: 'pickup', color: { name: 'Azul Lightning', hex: '#23497F' }, daysInStock: 66, views7d: 152 }),
  v({ id: 'v15', plate: 'SAY 3012', brand: 'Kia', model: 'Rio', version: 'EX 1.4', year: 2018, km: 88900, priceUSD: 11900, spot: 'B1', body: 'sedan', color: { name: 'Gris plata', hex: '#B9BEC4' }, daysInStock: 92, views7d: 61 }),
  v({ id: 'v16', plate: 'SDB 6650', brand: 'Fiat', model: 'Cronos', version: 'Drive 1.3', year: 2021, km: 51700, priceUSD: 14500, spot: 'B2', body: 'sedan', color: { name: 'Blanco', hex: '#F1F1EF' }, daysInStock: 23, views7d: 244 }),
  v({ id: 'v17', plate: 'SBM 4417', brand: 'Renault', model: 'Duster', version: 'Privilege 2.0', year: 2019, km: 83600, priceUSD: 17200, spot: 'B3', body: 'suv', color: { name: 'Marrón Vison', hex: '#6C5442' }, daysInStock: 41, views7d: 198 }),
  v({ id: 'v18', plate: 'SAX 2290', brand: 'Honda', model: 'HR-V', version: 'EX CVT', year: 2018, km: 79300, priceUSD: 19900, spot: 'B4', gearbox: 'Automática', body: 'suv', color: { name: 'Azul noche', hex: '#22304F' }, daysInStock: 16, views7d: 337 }),
  v({ id: 'v19', plate: 'SDG 1184', brand: 'Citroën', model: 'C3', version: 'Feel Pack', year: 2022, km: 28700, priceUSD: 16400, spot: 'B6', color: { name: 'Gris Aluminio', hex: '#A6ABB1' }, daysInStock: 8, views7d: 273 }),
  v({ id: 'v20', plate: 'SAP 8073', brand: 'Volkswagen', model: 'Gol', version: 'Trendline 1.6', year: 2016, km: 121400, priceUSD: 8900, spot: 'B7', color: { name: 'Blanco', hex: '#F1F1EF' }, daysInStock: 63, views7d: 96 }),

  v({ id: 'v21', plate: 'SCT 5509', brand: 'Toyota', model: 'Yaris', version: 'XLS CVT', year: 2020, km: 61200, priceUSD: 17900, spot: 'P1', gearbox: 'Automática', color: { name: 'Rojo', hex: '#B8312F' }, daysInStock: 2, views7d: 0, status: 'preparacion', published: false, prepUSD: 620 }),
  v({ id: 'v22', plate: 'SDC 7246', brand: 'Jeep', model: 'Renegade', version: 'Sport 1.8', year: 2021, km: 44800, priceUSD: 21900, spot: 'P2', body: 'suv', color: { name: 'Verde Recon', hex: '#5D6B4E' }, daysInStock: 1, views7d: 0, status: 'preparacion', published: false, prepUSD: 880 }),
  v({ id: 'v23', plate: 'SCM 3361', brand: 'Volkswagen', model: 'T-Cross', version: 'Comfortline', year: 2022, km: 30500, priceUSD: 25400, spot: 'E1', gearbox: 'Automática', body: 'suv', color: { name: 'Azul', hex: '#355A8C' }, daysInStock: 19, views7d: 0, status: 'entrega' }),
];

const auto = (a: Automation) => a;

export const seedAutomations = (): Automation[] => [
  auto({
    id: 'a_respuesta', name: 'Primera respuesta en 2 minutos', icon: 'zap', active: true,
    summary: 'Cada consulta que entra por MercadoLibre, Instagram o la web recibe ficha, precio y horarios del showroom, y queda asignada a un vendedor.',
    trigger: 'Entra una consulta nueva', condition: 'El vehículo sigue disponible', actions: ['Responder con ficha, precio y fotos', 'Asignar vendedor por turno'], result: 'Consulta en el tablero, etapa Nuevo',
    sample: 'Hola Sofía, gracias por escribir. El Peugeot 208 Allure 2020 sigue disponible: 54.200 km, U$S 15.900. Te mando fotos y la ficha. ¿Querés venir a manejarlo? Tenemos lugar hoy a las 16:00 o mañana a las 10:30.',
    template: 'Hola {nombre}, gracias por escribir. El {vehiculo} sigue disponible: {km}, {precio}. ¿Querés venir a manejarlo? Tenemos lugar {horarios}.',
    history: [{ at: 'hoy 10:42', text: 'Respondió a Sofía Bentancor (Peugeot 208) en 40 s' }, { at: 'hoy 09:15', text: 'Respondió a Rodrigo Cal (Hilux) y lo asignó a Diego' }], impact: [{ label: 'Tiempo de primera respuesta', value: '40 s' }, { label: 'Consultas atendidas este mes', value: '186' }],
  }),
  auto({
    id: 'a_prueba', name: 'Confirmación de prueba de manejo', icon: 'clock', active: true,
    summary: 'Tres horas antes, el cliente recibe la dirección, qué documentos traer y botones para confirmar o mover el horario.',
    trigger: '3 h antes de cada prueba de manejo', condition: 'La prueba no está confirmada', actions: ['WhatsApp con Confirmo / Cambiar hora', 'Avisar al vendedor si no contesta en 1 h'], result: 'Estado actualizado en la agenda',
    sample: 'Hola Lucía, te esperamos hoy a las 11:30 para manejar la Chevrolet Tracker en Av. Italia 4410. Traé tu libreta vigente. Respondé CONFIRMO o CAMBIAR.',
    template: 'Hola {nombre}, te esperamos {dia} a las {hora} para manejar el {vehiculo} en Av. Italia 4410. Traé tu libreta vigente. Respondé CONFIRMO o CAMBIAR.',
    history: [{ at: 'hoy 08:30', text: '4 recordatorios enviados, 3 confirmados' }], impact: [{ label: 'Pruebas que se concretan', value: '9 de cada 10' }, { label: 'Llamadas evitadas por semana', value: '≈ 25' }],
  }),
  auto({
    id: 'a_estancado', name: 'Unidades quietas más de 60 días', icon: 'car', active: true,
    summary: 'Cuando un auto pasa 60 días en el patio, propone una baja de precio con margen calculado y avisa a quienes lo consultaron.',
    trigger: 'Una unidad cumple 60 días en stock', condition: 'Margen después de la baja mayor a U$S 1.000', actions: ['Proponer nuevo precio al encargado', 'Avisar a consultas anteriores del modelo'], result: 'Precio actualizado en las publicaciones',
    sample: 'Hola Andrés, hace un tiempo nos consultaste por la Ford Ranger XLT. Esta semana bajó a U$S 36.900. Si querés verla, te reservo un horario.',
    template: 'Hola {nombre}, hace un tiempo nos consultaste por la {vehiculo}. Esta semana bajó a {precio}. Si querés verla, te reservo un horario.',
    history: [{ at: 'ayer 18:00', text: 'Detectó 4 unidades con más de 60 días' }], impact: [{ label: 'Días promedio en stock', value: '−11 días' }, { label: 'Capital liberado este trimestre', value: 'U$S 84.000' }],
  }),
  auto({
    id: 'a_service', name: 'Recordatorio de service', icon: 'wrench', active: true,
    summary: 'A los 10.000 km o al año de la compra, cada cliente recibe un turno propuesto para el taller.',
    trigger: 'Se cumplen 11 meses de la entrega', condition: 'No tiene service agendado', actions: ['WhatsApp con dos horarios del taller', 'Reservar el box elegido'], result: 'Turno en la agenda del taller',
    sample: 'Hola Federico, tu Onix ya está por cumplir un año. Tenemos lugar para el service el martes 8:00 o el jueves 14:00. ¿Cuál te queda mejor?',
    template: 'Hola {nombre}, tu {modelo} ya está por cumplir un año. Tenemos lugar para el service {opciones}. ¿Cuál te queda mejor?',
    history: [{ at: 'lunes 09:00', text: '12 recordatorios, 7 turnos tomados' }], impact: [{ label: 'Clientes que vuelven al taller', value: '6 de cada 10' }],
  }),
  auto({
    id: 'a_tasacion', name: 'Tasación previa por WhatsApp', icon: 'tag', active: false,
    summary: 'Si el cliente menciona un usado en parte de pago, pide año, kilómetros y cuatro fotos, y arma una tasación previa para el encargado.',
    trigger: 'El cliente menciona un usado para entregar', condition: '—', actions: ['Pedir año, km y fotos', 'Calcular rango con el valor de mercado'], result: 'Tasación pendiente en Tasaciones',
    sample: 'Para darte un valor de tu auto necesito el año, los kilómetros y 4 fotos: frente, atrás, interior y tablero encendido.',
    template: 'Para darte un valor de tu {vehiculo_cliente} necesito el año, los kilómetros y 4 fotos: frente, atrás, interior y tablero encendido.',
    history: [], impact: [{ label: 'Se activa al conectar WhatsApp Business', value: 'Pendiente' }],
  }),
  auto({
    id: 'a_resena', name: 'Pedido de reseña después de la entrega', icon: 'message', active: true,
    summary: 'Siete días después de entregar un auto, pregunta cómo le fue. Si la respuesta es buena, comparte el enlace de Google.',
    trigger: '7 días después de la entrega', condition: 'Sin reclamos abiertos', actions: ['Preguntar cómo le fue', 'Si responde 4 o 5, enviar enlace de reseña'], result: 'Reseña registrada',
    sample: '¡Hola Valentina! ¿Cómo te está yendo con la T-Cross? Contanos del 1 al 5 cómo fue la compra.',
    template: '¡Hola {nombre}! ¿Cómo te está yendo con {vehiculo}? Contanos del 1 al 5 cómo fue la compra.',
    history: [{ at: 'jueves 11:00', text: '3 reseñas nuevas en Google (5, 5, 4)' }], impact: [{ label: 'Calificación en Google', value: '4,8' }],
  }),
];

export const seed = (): State => ({
  vehicles: seedVehicles(),
  leads: [
    { id: 'l01', name: 'Sofía Bentancor', phone: '099 412 338', source: 'MercadoLibre', vehicleId: 'v09', stage: 'nuevo', seller: 'Carolina Suárez', minutesAgo: 18, lastContactMin: null, financing: true },
    { id: 'l02', name: 'Rodrigo Cal', phone: '098 771 205', source: 'Instagram', vehicleId: 'v07', stage: 'prueba', seller: 'Diego Pintos', minutesAgo: 1440, lastContactMin: 40, tradeIn: 'Toyota Hilux 2016' },
    { id: 'l03', name: 'Lucía Ferreira', phone: '094 330 912', source: 'Web', vehicleId: 'v10', stage: 'negociacion', seller: 'Martín Olivera', minutesAgo: 4320, lastContactMin: 180, financing: true },
    { id: 'l04', name: 'Andrés Viera', phone: '091 228 640', source: 'MercadoLibre', vehicleId: 'v14', stage: 'contactado', seller: 'Diego Pintos', minutesAgo: 2880, lastContactMin: 2600 },
    { id: 'l05', name: 'Valeria Núñez', phone: '099 653 017', source: 'Showroom', vehicleId: 'v03', stage: 'cerrado', seller: 'Carolina Suárez', minutesAgo: 7200, lastContactMin: 300 },
    { id: 'l06', name: 'Gonzalo Píriz', phone: '098 104 552', source: 'WhatsApp', vehicleId: 'v01', stage: 'nuevo', seller: 'Martín Olivera', minutesAgo: 6, lastContactMin: null, tradeIn: 'Chevrolet Onix 2019' },
    { id: 'l07', name: 'Camila Rodríguez', phone: '092 885 341', source: 'Referido', vehicleId: 'v13', stage: 'prueba', seller: 'Carolina Suárez', minutesAgo: 1600, lastContactMin: 90 },
    { id: 'l08', name: 'Nicolás Acosta', phone: '099 201 776', source: 'MercadoLibre', vehicleId: 'v12', stage: 'contactado', seller: 'Martín Olivera', minutesAgo: 720, lastContactMin: 600, financing: true },
    { id: 'l09', name: 'Florencia Silva', phone: '094 117 908', source: 'Instagram', vehicleId: 'v18', stage: 'negociacion', seller: 'Diego Pintos', minutesAgo: 5000, lastContactMin: 1300, tradeIn: 'Suzuki Celerio 2017' },
    { id: 'l10', name: 'Joaquín Méndez', phone: '091 554 230', source: 'Web', vehicleId: 'v02', stage: 'contactado', seller: 'Carolina Suárez', minutesAgo: 300, lastContactMin: 200 },
    { id: 'l11', name: 'Paula Techera', phone: '098 330 418', source: 'MercadoLibre', vehicleId: 'v08', stage: 'perdido', seller: 'Diego Pintos', minutesAgo: 20000, lastContactMin: 15000, note: 'Compró en otra automotora' },
    { id: 'l12', name: 'Ignacio Bruno', phone: '092 671 093', source: 'Showroom', vehicleId: 'v05', stage: 'nuevo', seller: 'Diego Pintos', minutesAgo: 45, lastContactMin: null },
    { id: 'l13', name: 'Valentina Sosa', phone: '099 840 266', source: 'Referido', vehicleId: 'v23', stage: 'cerrado', seller: 'Martín Olivera', minutesAgo: 9000, lastContactMin: 60 },
  ],
  drives: [
    { id: 'd1', leadId: 'l02', vehicleId: 'v07', time: '10:00', seller: 'Diego Pintos', status: 'en ruta' },
    { id: 'd2', leadId: 'l03', vehicleId: 'v10', time: '11:30', seller: 'Martín Olivera', status: 'sin confirmar' },
    { id: 'd3', leadId: 'l07', vehicleId: 'v13', time: '15:00', seller: 'Carolina Suárez', status: 'confirmado' },
    { id: 'd4', leadId: 'l09', vehicleId: 'v18', time: '17:30', seller: 'Diego Pintos', status: 'confirmado' },
  ],
  conversations: [
    { id: 'c1', name: 'Gonzalo Píriz', channel: 'WhatsApp', leadId: 'l06', tag: 'Tasación', unread: true, resolved: false, messages: [
      { from: 'cliente', text: 'Buenas, ¿el Corolla Cross híbrido lo tienen para entrega inmediata?', at: '10:51' },
      { from: 'cliente', text: 'Tengo un Onix 2019 para entregar, 72 mil km.', at: '10:52' }] },
    { id: 'c2', name: 'Sofía Bentancor', channel: 'MercadoLibre', leadId: 'l01', tag: 'Financiación', unread: true, resolved: false, messages: [
      { from: 'cliente', text: '¿El 208 se puede financiar? ¿Con cuánto de entrega?', at: '10:39' },
      { from: 'auto', text: 'Hola Sofía, gracias por escribir. El Peugeot 208 Allure 2020 sigue disponible: 54.200 km, U$S 15.900. ¿Querés venir a manejarlo? Tenemos lugar hoy a las 16:00 o mañana a las 10:30.', at: '10:40' }] },
    { id: 'c3', name: 'Ignacio Bruno', channel: 'Web', leadId: 'l12', tag: 'Prueba de manejo', unread: true, resolved: false, messages: [
      { from: 'cliente', text: 'Quiero probar la Kardian el sábado de mañana. ¿Se puede?', at: '10:05' }] },
    { id: 'c4', name: 'mauri.taller', channel: 'Instagram', tag: 'Taller', unread: false, resolved: false, messages: [
      { from: 'cliente', text: '¿Hacen service a autos que no compré con ustedes?', at: 'ayer' },
      { from: 'equipo', text: 'Sí, el taller atiende todas las marcas. ¿Qué auto tenés?', at: 'ayer' }] },
  ],
  appraisals: [
    { id: 't1', client: 'Rodrigo Cal', vehicle: 'Toyota Hilux SR 2.4', year: 2016, km: 164000, state: 4, marketUSD: 27500, offerUSD: 24000, status: 'ofertada', leadId: 'l02' },
    { id: 't2', client: 'Florencia Silva', vehicle: 'Suzuki Celerio GL', year: 2017, km: 82000, state: 3, marketUSD: 8600, offerUSD: null, status: 'pendiente', leadId: 'l09' },
    { id: 't3', client: 'Gonzalo Píriz', vehicle: 'Chevrolet Onix LT', year: 2019, km: 72000, state: 4, marketUSD: 13200, offerUSD: null, status: 'pendiente', leadId: 'l06' },
  ],
  finance: [
    { id: 'f1', leadId: 'l03', amountUSD: 14000, months: 48, status: 'en análisis', lender: 'Banco (simulado)' },
    { id: 'f2', leadId: 'l05', amountUSD: 10000, months: 36, status: 'aprobada', lender: 'Financiera (simulada)' },
  ],
  service: [
    { id: 's1', plate: 'SCT 5509', vehicle: 'Toyota Yaris 2020', client: 'Stock propio', kind: 'Preparación para venta', time: '08:30', bay: 'Box 1', status: 'en box', vehicleId: 'v21' },
    { id: 's2', plate: 'SDC 7246', vehicle: 'Jeep Renegade 2021', client: 'Stock propio', kind: 'Chapa y pintura', time: '09:00', bay: 'Box 2', status: 'en box', vehicleId: 'v22' },
    { id: 's3', plate: 'SBZ 2210', vehicle: 'Chevrolet Onix 2025', client: 'Federico Lima', kind: 'Service 10.000 km', time: '11:00', bay: 'Box 3', status: 'agendado' },
    { id: 's4', plate: 'SCM 3361', vehicle: 'VW T-Cross 2022', client: 'Valentina Sosa', kind: 'Preparación para venta', time: '08:00', bay: 'Lavadero', status: 'listo', vehicleId: 'v23' },
    { id: 's5', plate: 'SAV 6631', vehicle: 'Renault Sandero 2023', client: 'Mariana Costa', kind: 'Alineación y balanceo', time: '14:30', bay: 'Box 3', status: 'agendado' },
  ],
  automations: seedAutomations(),
  activity: [
    { at: '10:52', text: 'Gonzalo Píriz preguntó por el Corolla Cross por WhatsApp', kind: 'consulta' },
    { at: '10:40', text: 'Respuesta automática a Sofía Bentancor (Peugeot 208)', kind: 'auto' },
    { at: '10:02', text: 'Rodrigo Cal salió a probar la Hilux con Diego', kind: 'venta' },
    { at: '09:12', text: 'Jeep Renegade entró a chapa y pintura (Box 2)', kind: 'taller' },
    { at: '08:30', text: 'Toyota Yaris 2020 ingresó al stock desde una toma', kind: 'stock' },
  ],
  sales: [
    { month: 'Jun', units: 17, revenueUSD: 398000, marginUSD: 41800 },
    { month: 'Jul', units: 14, revenueUSD: 322000, marginUSD: 33100 },
    { month: 'Ago', units: 19, revenueUSD: 451000, marginUSD: 47300 },
    { month: 'Set', units: 16, revenueUSD: 377000, marginUSD: 40200 },
    { month: 'Oct', units: 21, revenueUSD: 503000, marginUSD: 52900 },
    { month: 'Nov', units: 15, revenueUSD: 361000, marginUSD: 38600 },
  ],
  done: {},
  dismissedMissions: [],
});
