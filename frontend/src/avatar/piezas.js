// El personaje por piezas: qué se puede elegir y cómo se monta.
// Es pixel art hecho con formas vectoriales (ver lienzo.js) que al final se pasan todas juntas a
// píxeles. Para añadir un peinado o una prenda basta con una entrada más en su lista de cabeza.js
// o cuerpo.js: el servidor no las conoce una a una. Para añadir una clave nueva a AVATAR_INICIAL
// hay que ponerla también en PARTES_AVATAR (backend/src/auth/esquemas.js).

import { CAMBIOS } from './cambios.js'
import {
  BARBAS, BOCAS, CABEZAS, CARAS, CEJAS, GAFAS, MARCAS, MECHAS, NARICES, OJOS, PELOS, PENDIENTES, cara, ojos,
} from './cabeza.js'
import {
  ALTURAS, CALZADOS, CUERPOS, EQUIPAJES, ESTAMPAS, MANOS, PANTALONES, ROPAS, TATUAJES, brazo, cuello, medir, piernas,
} from './cuerpo.js'
import { COLORES, COLORES_OJOS, COLORES_PELO, CREMA, JOYAS, OSCURO, PIELES, TINTA, mezclar } from './formas.js'
import { contornear, pintar, trazos } from './lienzo.js'

/* ---------- Lo que se puede elegir ---------- */

const lista = (piezas) => Object.entries(piezas).map(([id, { nombre, color }]) => ({ id, nombre, color }))
const piezas = (titulo, clave, opciones, vista, mas) => ({ titulo, clave, opciones: lista(opciones), vista, ...mas })
const colores = (clave, opciones, mas) => ({ titulo: 'Color', clave, opciones: lista(opciones), ...mas })
const salvo = (clave, ...ids) => (avatar) => !ids.includes(avatar[clave])

// Cada parte tiene uno o varios grupos. 'vista' es el trozo que enseñan las miniaturas (los colores
// no llevan) y 'si', cuándo tiene sentido el grupo: sin gafas no se elige su color.
export const PARTES = [
  {
    titulo: 'Cuerpo',
    grupos: [
      colores('piel', PIELES, { titulo: 'Piel' }),
      piezas('Complexión', 'cuerpo', CUERPOS, 'cuerpo'),
      piezas('Altura', 'altura', ALTURAS, 'cuerpo'),
      piezas('Tatuajes', 'tatuaje', TATUAJES, 'cuerpo'),
    ],
  },
  {
    titulo: 'Cara',
    grupos: [
      piezas('Forma', 'cara', CARAS, 'cara'),
      piezas('Nariz', 'nariz', NARICES, 'cara'),
      piezas('Boca', 'boca', BOCAS, 'cara'),
      piezas('Marcas', 'marcas', MARCAS, 'cara'),
    ],
  },
  {
    titulo: 'Ojos',
    grupos: [
      piezas('Ojos', 'ojos', OJOS, 'cara'),
      colores('colorOjos', COLORES_OJOS),
      piezas('Cejas', 'cejas', CEJAS, 'cara'),
    ],
  },
  {
    titulo: 'Pelo',
    grupos: [
      colores('colorPelo', COLORES_PELO, { si: salvo('pelo', 'calvo') }),
      piezas('Peinado', 'pelo', PELOS, 'retrato'),
      piezas('Canas y mechas', 'mechas', MECHAS, 'retrato', { si: salvo('pelo', 'calvo') }),
      colores('colorMechas', COLORES_PELO, {
        titulo: 'Color de las mechas',
        si: (avatar) => avatar.mechas !== 'nada' && avatar.pelo !== 'calvo',
      }),
    ],
  },
  {
    titulo: 'Barba',
    grupos: [
      piezas('Barba', 'barba', BARBAS, 'cara'),
      colores(
        'colorBarba',
        { igual: { nombre: 'Como el pelo', color: 'linear-gradient(135deg, #33403f 50%, #dcb765 50%)' }, ...COLORES_PELO },
        { si: salvo('barba', 'ninguna') },
      ),
    ],
  },
  {
    titulo: 'Gafas',
    grupos: [
      piezas('Gafas', 'gafas', GAFAS, 'cara'),
      colores('colorGafas', COLORES, { si: salvo('gafas', 'ninguna') }),
      piezas('Pendientes', 'pendientes', PENDIENTES, 'cara'),
      colores('colorPendientes', JOYAS, { si: salvo('pendientes', 'nada') }),
    ],
  },
  {
    titulo: 'Ropa',
    grupos: [
      colores('colorRopa', COLORES),
      piezas('Ropa', 'ropa', ROPAS, 'cuerpo'),
      piezas('Dibujo', 'estampa', ESTAMPAS, 'retrato', { si: (avatar) => Boolean(ROPAS[avatar.ropa]?.estampa) }),
    ],
  },
  {
    titulo: 'Piernas',
    grupos: [
      piezas('Pantalón', 'pantalon', PANTALONES, 'cuerpo', { si: salvo('ropa', 'vestido', 'peto') }),
      colores('colorPantalon', COLORES, { titulo: 'Color del pantalón', si: salvo('ropa', 'vestido', 'peto') }),
      piezas('Calzado', 'calzado', CALZADOS, 'cuerpo'),
      colores('colorCalzado', COLORES, { titulo: 'Color del calzado' }),
    ],
  },
  {
    titulo: 'Cabeza',
    grupos: [
      piezas('En la cabeza', 'cabeza', CABEZAS, 'retrato'),
      colores('colorCabeza', COLORES, { si: salvo('cabeza', 'nada', 'corona', 'vikingo') }),
    ],
  },
  {
    titulo: 'Equipaje',
    grupos: [
      piezas('Equipaje', 'equipaje', EQUIPAJES, 'cuerpo'),
      piezas('En la mano', 'mano', MANOS, 'cuerpo'),
      colores('colorEquipaje', COLORES, { si: (avatar) => avatar.equipaje !== 'nada' || avatar.mano === 'maleta' }),
    ],
  },
]

export const AVATAR_INICIAL = {
  piel: 'clara',
  cuerpo: 'media',
  altura: 'media',
  tatuaje: 'nada',
  cara: 'ovalada',
  nariz: 'normal',
  boca: 'sonrisa',
  marcas: 'nada',
  ojos: 'normales',
  colorOjos: 'negros',
  cejas: 'normales',
  pelo: 'corto',
  colorPelo: 'castano',
  mechas: 'nada',
  colorMechas: 'gris',
  barba: 'ninguna',
  colorBarba: 'igual',
  gafas: 'ninguna',
  colorGafas: 'granate',
  pendientes: 'nada',
  colorPendientes: 'dorado',
  ropa: 'camiseta',
  colorRopa: 'verde',
  estampa: 'nada',
  pantalon: 'largo',
  colorPantalon: 'vaquero',
  calzado: 'zapatillas',
  colorCalzado: 'blanco',
  cabeza: 'nada',
  colorCabeza: 'mostaza',
  equipaje: 'mochila',
  colorEquipaje: 'teja',
  mano: 'nada',
}

// Deja solo las partes que existen: el servidor rechaza un personaje con alguna de más.
export function completar(guardado) {
  return Object.fromEntries(Object.entries(AVATAR_INICIAL).map(([clave, id]) => [clave, guardado?.[clave] ?? id]))
}

// Lo que solo sale a veces, para que no vaya siempre todo puesto. En todos, la primera opción es la discreta.
const A_VECES = ['tatuaje', 'marcas', 'mechas', 'barba', 'colorBarba', 'gafas', 'pendientes', 'cabeza', 'estampa', 'mano']
export function avatarAlAzar() {
  const alAzar = ({ clave, opciones }) =>
    opciones[A_VECES.includes(clave) && Math.random() < 0.65 ? 0 : Math.floor(Math.random() * opciones.length)].id
  return Object.fromEntries(PARTES.flatMap(({ grupos }) => grupos).map((grupo) => [grupo.clave, alAzar(grupo)]))
}

/* ---------- Dibujar ---------- */

// Los trozos del dibujo que se ven. Un píxel son dos unidades.
export const VISTAS = {
  retrato: { x: 10, y: 0, ancho: 90, alto: 112, pixel: 2 },
  cara: { x: 54, y: 58, ancho: 46, alto: 50, pixel: 2 },
  cuerpo: { x: -14, y: 0, ancho: 122, alto: 244, pixel: 2 },
}
const SUELO = 484 // en la vista de cuerpo, los pies quedan siempre aquí

// La pieza elegida o, si no existe (de otra versión de la app), la primera.
const elegida = (piezas, id) => (Object.hasOwn(piezas, id ?? '') ? piezas[id] : Object.values(piezas)[0])

// Todos los tonos salen de los colores elegidos.
function tonos(avatar, tinte) {
  const color = (clave) => elegida(COLORES, avatar[clave]).color
  const pielDeAntes = elegida(PIELES, avatar.piel).color
  const piel = tinte ? mezclar(pielDeAntes, ...tinte) : pielDeAntes
  const pelo = elegida(COLORES_PELO, avatar.colorPelo).color
  const barba = avatar.colorBarba === 'igual' ? pelo : elegida(COLORES_PELO, avatar.colorBarba).color
  const mechas = elegida(COLORES_PELO, avatar.colorMechas).color
  const [ropa, cabeza, equipaje] = [color('colorRopa'), color('colorCabeza'), color('colorEquipaje')]
  const calzado = color('colorCalzado')
  const pantalon = elegida(ROPAS, avatar.ropa).peto ? ropa : color('colorPantalon')
  const claro = (c, cuanto = 0.18) => mezclar(c, '#ffffff', cuanto)
  const oscuro = (c, cuanto) => mezclar(c, TINTA, cuanto)
  const camiseta = avatar.colorRopa === 'blanco' ? '#8cc2a8' : CREMA
  return {
    piel,
    pielDeAntes,
    pielLuz: claro(piel, 0.35),
    pielMedia: mezclar(piel, '#8a3f2c', 0.14),
    pielSombra: mezclar(piel, '#8a3f2c', 0.28),
    pielOscura: mezclar(piel, '#33130f', 0.38),
    blancoOjo: mezclar('#ffffff', piel, 0.18),
    boca: mezclar(piel, '#8a2430', 0.68),
    colorete: mezclar(piel, '#d0504a', 0.42),
    tatuaje: mezclar(piel, '#1f4048', 0.72),
    iris: elegida(COLORES_OJOS, avatar.colorOjos).color,
    joya: elegida(JOYAS, avatar.colorPendientes).color,
    barba,
    barbaLuz: claro(barba, 0.24),
    barbaSombra: oscuro(barba, 0.28),
    barbaMedia: mezclar(piel, barba, 0.62),
    barbaSuave: mezclar(piel, barba, 0.32),
    mechas,
    mechasSombra: oscuro(mechas, 0.2),
    pantalon,
    pantalonClaro: claro(pantalon, 0.55),
    pantalonSombra: oscuro(pantalon, 0.22),
    pantalonOscuro: oscuro(pantalon, 0.45),
    calzado,
    calzadoOscuro: oscuro(calzado, 0.45),
    pelo,
    peloLuz: claro(pelo, 0.24),
    peloSombra: oscuro(pelo, 0.28),
    peloOscuro: oscuro(pelo, 0.5),
    peloRapado: mezclar(pelo, piel, 0.28),
    ceja: mezclar(oscuro(pelo, 0.3), piel, 0.12),
    cejaOscura: mezclar(OSCURO, piel, 0.15),
    ropa,
    ropaClara: claro(ropa, 0.22),
    ropaSombra: oscuro(ropa, 0.2),
    ropaOscura: oscuro(ropa, 0.4),
    camiseta,
    camisetaSombra: oscuro(camiseta, 0.2),
    // El detalle es claro, menos en la ropa blanca, que no se vería.
    detalle: avatar.colorRopa === 'blanco' ? '#5a9cb8' : claro(ropa, 0.72),
    gafas: color('colorGafas'),
    cabeza,
    cabezaClara: claro(cabeza),
    cabezaSombra: oscuro(cabeza, 0.2),
    cabezaOscura: oscuro(cabeza, 0.42),
    equipaje,
    equipajeSombra: oscuro(equipaje, 0.22),
    equipajeOscuro: oscuro(equipaje, 0.45),
  }
}

// Baja un trazo unas unidades: sirve para la sombra del pelo sobre la frente.
const bajar = (d, cuanto) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${x} ${Number(y) + cuanto}`)

// Devuelve el dibujo y, aparte, los párpados para el parpadeo (solo si se piden).
// Cada uno es una lista de [color, trazo SVG]. 'paso' (de 0 a 1) es el momento de la zancada
// y 'cambios', lo que le está pasando en el viaje (ver cambios.js).
export function dibujar(guardado, { vista = 'retrato', parpados = false, paso = null, cambios = [] } = {}) {
  const encima = cambios.filter((id) => Object.hasOwn(CAMBIOS, id)).map((id) => CAMBIOS[id])
  const avatar = encima.reduce(
    (antes, { avatar: cambia = {} }) => ({ ...antes, ...(typeof cambia === 'function' ? cambia(antes) : cambia) }),
    completar(guardado),
  )
  const p = tonos(avatar, encima.find(({ piel }) => piel)?.piel)
  const pelo = elegida(PELOS, avatar.pelo)
  const cabeza = elegida(CABEZAS, avatar.cabeza)
  const equipaje = elegida(EQUIPAJES, avatar.equipaje)
  const forma = elegida(CARAS, avatar.cara)
  const ropa = elegida(ROPAS, avatar.ropa)
  const mano = elegida(MANOS, avatar.mano)
  const tatuados = elegida(TATUAJES, avatar.tatuaje).lados
  const { d: trazo, formas: aColor } = ropa.estampa ? elegida(ESTAMPAS, avatar.estampa) : {}
  const estampa = aColor ?? (trazo ? [{ d: trazo, c: p.detalle }] : [])
  const m = medir(elegida(CUERPOS, avatar.cuerpo), elegida(ALTURAS, avatar.altura), { paso, levanta: mano.levanta })
  const pantalon = ropa.sinPantalon
    ? { pierna: () => [], encima: () => [] }
    : elegida(PANTALONES, ropa.peto ? 'largo' : avatar.pantalon)

  const cortar = (formas) => formas.map((una) => ({ ...una, desde: cabeza.corte }))
  const colorear = ({ formas = [] }) =>
    formas.flatMap((una) => [
      { ...una, c: p.mechas, sobre: [p.pelo, p.peloLuz, p.peloRapado] },
      { ...una, c: p.mechasSombra, sobre: [p.peloSombra] },
    ])
  const mechas = colorear(elegida(MECHAS, avatar.mechas))
  const peloDelante = cortar(pelo.delante(p))
  const sombrero = cabeza.formas(p)
  const sombras = [avatar.pelo === 'calvo' ? null : peloDelante[0], cabeza.corte ? sombrero.at(-2) : null]
    .filter(Boolean)
    .map((una) => ({ ...una, d: bajar(una.d, 5), c: p.pielSombra, sobre: [p.piel, p.pielMedia] }))
  const camiseta = ropa.peto && { ropa: p.camiseta, sombra: p.camisetaSombra, borde: p.camisetaSombra }
  const unBrazo = (lado) => brazo(p, m, lado, ropa.manga, tatuados.includes(lado), camiseta || undefined)
  const subir = (formas) => formas.map((una) => ({ ...una, dy: (una.dy ?? 0) + m.bote }))

  const pinta = (cerrados) => {
    const formas = [
      ...subir([
        ...encima.flatMap((cambio) => cambio.detras?.(p) ?? []),
        ...(equipaje.detras?.(p, m) ?? []),
        ...cortar(pelo.detras?.(p) ?? []),
        ...mechas,
        ...unBrazo(-1),
      ]),
      ...piernas(p, m, pantalon, elegida(CALZADOS, avatar.calzado)),
      ...subir([
        ...cuello(p),
        ...ropa.formas(p, m),
        ...estampa,
        ...equipaje.formas(p, m),
        ...mano.formas(p, ...m.brazo(1)[2], m),
        ...unBrazo(1),
        ...(ropa.tela?.(p) ?? []),
        ...cara(p, forma),
        ...sombras,
        ...elegida(MARCAS, avatar.marcas).formas(p),
        ...elegida(BOCAS, avatar.boca).formas(p),
        ...elegida(BARBAS, avatar.barba).formas(p).map((una) => ({ ...una, dy: forma.baja ?? 0 })),
        ...elegida(NARICES, avatar.nariz).formas(p),
        ...ojos(p, elegida(OJOS, avatar.ojos), cerrados),
        ...elegida(CEJAS, avatar.cejas).formas(p),
        ...peloDelante,
        ...mechas,
        ...elegida(PENDIENTES, avatar.pendientes).formas(p),
        ...elegida(GAFAS, avatar.gafas).formas(p),
        ...sombrero,
        ...encima.flatMap((cambio) => cambio.formas?.(p) ?? []),
      ]),
    ]
    const marco = VISTAS[vista]
    return contornear(pintar(formas, vista === 'cuerpo' ? { ...marco, y: m.pies - SUELO } : marco), TINTA)
  }
  const abierto = pinta(false)
  if (!parpados) return { dibujo: trazos(abierto), parpados: [] }
  const cerrado = pinta(true).map((fila, y) => fila.map((color, x) => (color === abierto[y][x] ? null : color)))
  return { dibujo: trazos(abierto), parpados: trazos(cerrado) }
}
