/**
 * Todo el contenido de la página vive acá, con su fuente.
 * Regla: si un dato no tiene fuente, no se muestra o va como «a confirmar».
 * La tabla completa de verificación está en la Sheet «Mauro Stendel · Fuentes para verificar».
 */

export type Fuente = { titulo: string; url: string; fecha: string };

/** Interruptor de SEO. Mientras sea false: noindex/nofollow y robots.txt bloquea todo. Ver README. */
export const SEO_INDEXABLE = false;

export const evento = {
  nombre: 'Párense de Manos IV',
  fecha: '2026-12-18',
  fechaTexto: 'Viernes 18 de diciembre',
  sede: 'Estadio Ciudad de Vicente López',
  sedeCorta: 'Platense',
  localidad: 'Vicente López, Buenos Aires',
  rounds: 3,
  pelea: 'Mauro Stendel vs Momo',
  organiza: 'Luquitas Rodríguez y Paren la Mano',
  transmision: { texto: 'Kick, canal de Luquita Rodríguez', url: 'https://kick.com/luquitarodriguez' },
};

/**
 * El resultado (18/12/2026). Fuentes: Infobae, Minutouno y Ahora Misiones (ver «fuentes»).
 * Un medio dice 44 s: se usa 45 s, como la mayoría.
 */
export const resultado = {
  ganador: 'Mauro Stendel',
  metodo: 'KO técnico',
  tiempo: '0:45',
  segundos: 45,
  round: 1,
  resumen: 'Lo mandó dos veces a la lona y el árbitro detuvo el combate.',
  // Momo era el favorito (1xBet, según apuestasonline.net).
  cuotas: { casa: '1xBet', momo: '1.35', mauro: '2.70' },
  // Cinturón: lo afirma Nil, no está verificado en medios. La imagen usa uno dorado genérico, sin logos.
  cinturonConfirmado: false,
};

/**
 * Clip oficial del KO. Vacío = «El video llega pronto» + botón al canal de Kick.
 * Con una URL oficial (YouTube, Instagram, X o Kick) aparece una imagen fija que carga el video solo al tocarla.
 * Nunca descargar ni recortar la transmisión.
 */
export const clipKO = '';

export const redes = [
  { red: 'Instagram', usuario: '@itsmaurito', url: 'https://www.instagram.com/itsmaurito/' },
  { red: 'X', usuario: '@MauroStendel', url: 'https://x.com/MauroStendel' },
  // Link de la bio de Instagram de @itsmaurito (19/11/2026).
  { red: 'NUM', usuario: 'somosnum.com', url: 'https://www.somosnum.com' },
];

export const rounds = [
  {
    n: 1,
    dedo: 'Pulgar',
    lugar: 'Caballito → Israel',
    titulo: 'Se fue a los 17',
    texto: 'Dejó Caballito apenas terminó el secundario y entró a Duvdevan, la unidad de élite del ejército israelí: uno de 25 elegidos entre 5.000, según cuenta.',
  },
  {
    n: 2,
    dedo: 'Índice',
    lugar: 'Nueva York, 2018',
    titulo: 'Con 500 dólares',
    texto: 'Después de cinco años en Israel llegó a Estados Unidos con 500 dólares en el bolsillo. Hubo noches de dormir en un auto prestado.',
  },
  {
    n: 3,
    dedo: 'Mayor',
    lugar: 'Amazon FBA',
    titulo: 'Hasta 100 tiendas',
    texto: 'Descubrió Amazon FBA y llegó a armar hasta 100 tiendas virtuales en Amazon y Marketplace.',
  },
  {
    n: 4,
    dedo: 'Anular',
    lugar: 'NUM',
    titulo: 'Enseñar lo que nadie enseña',
    texto: 'Desde 2022 enseña negocios y e-commerce en NUM, junto a otros empresarios.',
  },
  {
    n: 5,
    dedo: 'Meñique',
    lugar: 'Vicente López, 18/12',
    titulo: 'El ring',
    texto: 'Sin experiencia en el boxeo, desafió a Momo frente a todos. Cumplió: KO técnico a los 45 segundos del primer round.',
  },
];


export const fuentes: Fuente[] = [
  { titulo: 'Saavedra Online: Párense de Manos IV en Platense', url: 'https://www.saavedraonline.com.ar/parense-de-manos-iv-en-platense-momo-el-polaco-y-cami-mayan-entre-los-protagonistas/', fecha: 'sep 2026' },
  { titulo: 'parensedemanos.com: cartelera', url: 'https://parensedemanos.com/', fecha: 'sep 2026' },
  { titulo: 'Infobae: presentación de PDM IV (foto de Momo: Jaime Olivos / Infobae)', url: 'https://www.infobae.com/fotos/2026/09/19/30-fotos-de-la-presentacion-del-parense-de-manos-iv-los-cara-a-cara-y-el-tenso-momento-que-vivio-momo-con-un-empresario/', fecha: '19/09/2026' },
  { titulo: 'Cierre con Momo, cara a cara PDM 4 (video)', url: 'https://www.youtube.com/watch?v=QOiB3J__uZQ', fecha: '18/09/2026' },
  { titulo: 'Momo sobre el miedo (clip en X)', url: 'https://x.com/mattsalic/status/2101813716350308368', fecha: '19/09/2026' },
  { titulo: 'Momo acepta la pelea (clip en X)', url: 'https://x.com/mattsalic/status/2104279827260047642', fecha: 'sep 2026' },
  { titulo: 'Perfil: quién es Mauro Stendel', url: 'https://www.perfil.com/noticias/politica/ex-soldado-de-israel-y-empresario-millonario-quien-es-mauro-stendel-el-argentino-que-envio-palas-al-congreso.phtml', fecha: '2023' },
  { titulo: 'La Nación (Paraguay): Mauro Stendel', url: 'https://www.lanacion.com.py/revista-vos/2021/12/08/mauro-stendel-empresario-exitoso-a-los-26-anos', fecha: '08/12/2021' },
  { titulo: 'El Economista: Amazon FBA y US$ 500', url: 'https://eleconomista.com.ar/negocios/como-mauro-stendel-hizo-multi-millonario-amazon-fba-negocio-oculto-pocos-entienden-n93749', fecha: '2026' },
  { titulo: 'Infobae: 100 tiendas virtuales', url: 'https://www.infobae.com/politica/2023/11/21/tras-el-triunfo-de-milei-un-empresario-vuelve-al-pais-promete-generar-empleos-y-pide-que-sus-colegas-hagan-lo-mismo/', fecha: '21/11/2023' },
  { titulo: 'Mauro Stendel en X: «con mis 10 dedos»', url: 'https://x.com/MauroStendel/status/1758336792544129049', fecha: 'feb 2024' },
  { titulo: 'Foto real de base del encabezado (Instagram @itsmaurito, «Se viene…»)', url: 'https://www.instagram.com/p/DfU8oTFvRft/', fecha: '04/11/2026' },
  { titulo: 'Link de NUM (somosnum.com) en la bio de Instagram @itsmaurito', url: 'https://www.instagram.com/itsmaurito/', fecha: '19/11/2026' },
  { titulo: 'Fotos del barco y de estudio (Instagram @itsmaurito)', url: 'https://www.instagram.com/p/DffHm6ZG9RT/', fecha: '08/11/2026' },
  { titulo: 'Foto con el protector bucal (Instagram @itsmaurito)', url: 'https://www.instagram.com/p/Dfzz479vqSh/', fecha: '16/11/2026' },
  { titulo: 'Mauro en Instagram: «bola de fraile»', url: 'https://www.instagram.com/p/Df2L1LFFYd2/', fecha: '17/11/2026' },
  { titulo: 'Infobae: Párense de Manos IV en vivo (resultado de Stendel vs Momo)', url: 'https://www.infobae.com/teleshow/2026/12/18/parense-de-manos-iv-en-vivo-asi-comenzo-el-evento-que-reune-influencers-streamers-y-futbolistas-en-el-ring/', fecha: '18/12/2026' },
  { titulo: 'Minutouno: Stendel le ganó a Momo por KOT en el primer round', url: 'https://www.minutouno.com/espectaculos/sorpresa-la-pelea-del-parense-manos-2026-momo-benavides-y-maurito-stendel-kot-el-primer-round-n6357646', fecha: '18/12/2026' },
  { titulo: 'Ahora Misiones: resultados de Párense de Manos IV', url: 'https://www.ahoramisiones.com.ar/2026/12/25-segundos-y-dormir-andoni-noqueo.html', fecha: '18/12/2026' },
  { titulo: 'Apuestasonline.net: cuotas de Párense de Manos (1xBet: Momo 1.35, Stendel 2.70)', url: 'https://apuestasonline.net/blog/apuestas-parense-de-manos/', fecha: 'dic 2026' },
  { titulo: 'Minutouno: el Cara a Cara por Kick', url: 'https://www.minutouno.com/espectaculos/como-ver-vivo-el-cara-cara-parense-manos-4-n6323819', fecha: 'sep 2026' },
];

/** Sus números. Cada uno sale de una fuente de arriba (Perfil, La Nación PY, El Economista, Infobae; el 45, de las crónicas del 18/12). */
export const numeros = [
  { valor: 17, antes: '', despues: '', texto: 'años tenía cuando dejó Caballito' },
  { valor: 5000, antes: '1 de 25 entre', despues: '', texto: 'postulantes para Duvdevan, según cuenta' },
  { valor: 500, antes: 'US$', despues: '', texto: 'en el bolsillo al llegar a Estados Unidos, en 2018' },
  { valor: 100, antes: 'hasta', despues: '', texto: 'tiendas virtuales llegó a armar' },
  { valor: 45, antes: '', despues: '', texto: 'segundos le alcanzaron, el 18/12' },
];

/** Capítulos: alimentan la barra, el indicador «01 — …», el menú del celular y el pie. */
export const capitulos = [
  { id: 'inicio', n: '01', nombre: 'La pregunta' },
  { id: 'estadio', n: '02', nombre: 'La entrada' },
  { id: 'historia', n: '03', nombre: 'Los rounds' },
  { id: 'numeros', n: '04', nombre: 'Sus números' },
  { id: 'la-pelea', n: '05', nombre: 'Momo tiene miedo' },
  { id: 'cara-a-cara', n: '06', nombre: 'Cara a cara' },
  { id: 'golpe', n: '07', nombre: 'Cargá el golpe' },
  { id: 'ko', n: '08', nombre: 'Los 45 segundos' },
  { id: 'seguilo', n: '09', nombre: 'Seguilo' },
];

/** TriWeb: bloque del final de la página. */
export const triweb = { web: 'https://triweb.com.ar', instagram: 'https://instagram.com/triweb_73', usuario: '@triweb_73' };
