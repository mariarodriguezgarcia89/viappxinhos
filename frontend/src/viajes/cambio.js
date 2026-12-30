// A cuánto está cada moneda, con Frankfurter: el cambio oficial de los bancos centrales, gratis y sin clave.
// Solo se le manda la moneda y el día.
import { useEffect, useState } from 'react'
import { fechaDeHoy } from './fechas.js'

const FRANKFURTER = import.meta.env?.VITE_CAMBIO_URL || 'https://api.frankfurter.dev/v2/rates'
const CAJON = 'viappxinhos.cambios'

// Las de los sitios a los que se suele viajar, y su país para proponer la del viaje
const PAISES = {
  AED: 'AE', ALL: 'AL', ARS: 'AR', AUD: 'AU', BRL: 'BR', CAD: 'CA', CHF: 'CH LI', CLP: 'CL', CNY: 'CN', COP: 'CO',
  CRC: 'CR', CUP: 'CU', CZK: 'CZ', DKK: 'DK GL FO', DOP: 'DO', EGP: 'EG', GBP: 'GB IM JE GG', GEL: 'GE', HKD: 'HK',
  HUF: 'HU', IDR: 'ID', ILS: 'IL', INR: 'IN', ISK: 'IS', JOD: 'JO', JPY: 'JP', KES: 'KE', KRW: 'KR', LKR: 'LK',
  MAD: 'MA EH', MXN: 'MX', MYR: 'MY', NOK: 'NO', NZD: 'NZ', PEN: 'PE', PHP: 'PH', PLN: 'PL', RON: 'RO', RSD: 'RS',
  SEK: 'SE', SGD: 'SG', THB: 'TH', TND: 'TN', TRY: 'TR', TWD: 'TW', TZS: 'TZ', USD: 'US PR EC SV PA', UYU: 'UY',
  VND: 'VN', ZAR: 'ZA',
}
const nombres = new Intl.DisplayNames('es', { type: 'currency' })
export const nombreMoneda = (moneda) => {
  const nombre = nombres.of(moneda)
  return nombre[0].toUpperCase() + nombre.slice(1)
}
export const monedaDelPais = (pais) => Object.keys(PAISES).find((moneda) => PAISES[moneda].split(' ').includes(pais)) ?? null

// Primero las que hacen falta en este viaje, y el resto por orden alfabético
export const ordenarMonedas = (primero) => {
  const propias = [...new Set(primero.filter((moneda) => moneda && moneda !== 'EUR'))]
  const resto = Object.keys(PAISES)
    .filter((moneda) => !propias.includes(moneda))
    .sort((a, b) => nombreMoneda(a).localeCompare(nombreMoneda(b), 'es'))
  return { propias, resto }
}

// 'cambio' es cuánto vale un euro en esa moneda
export const aEuros = (importe, cambio) => Math.round(importe / cambio)
export const deEuros = (centimos, cambio) => Math.round(centimos * cambio)

const leerCajon = () => {
  try {
    return JSON.parse(localStorage.getItem(CAJON)) ?? {}
  } catch {
    return {}
  }
}
// Solo la última de cada moneda, para tenerla sin conexión
function recordar(moneda, valor) {
  const cajon = leerCajon()
  if (cajon[moneda]?.fecha > valor.fecha) return
  try {
    localStorage.setItem(CAJON, JSON.stringify({ ...cajon, [moneda]: valor }))
  } catch {
    // Sin sitio: habrá que pedirlo cada vez
  }
}

const pedidos = new Map()
// { cambio, fecha }: el de ese día o, si aún no ha llegado, el último que haya
function pedirCambio(moneda, dia) {
  const deOtroDia = dia && dia < fechaDeHoy()
  const clave = `${moneda} ${deOtroDia ? dia : fechaDeHoy()}`
  if (!pedidos.has(clave)) {
    const parametros = new URLSearchParams({ base: 'EUR', quotes: moneda, ...(deOtroDia && { date: dia }) })
    const pedido = fetch(`${FRANKFURTER}?${parametros}`, { signal: AbortSignal.timeout(8000) }).then(async (res) => {
      const [dato] = res.ok ? await res.json() : []
      if (!(dato?.rate > 0)) throw new Error('No se sabe el cambio')
      const valor = { cambio: dato.rate, fecha: dato.date }
      recordar(moneda, valor)
      return valor
    })
    pedidos.set(clave, pedido)
    pedido.catch(() => pedidos.delete(clave))
  }
  return pedidos.get(clave)
}

// { cambio, fecha, buscando }. Sin conexión, el último que se vio de esa moneda; si no hay, cambio es null.
export function useCambio(moneda, dia) {
  const clave = `${moneda} ${dia ?? ''}`
  const [sabido, setSabido] = useState({})
  useEffect(() => {
    if (moneda === 'EUR') return
    let cancelado = false
    pedirCambio(moneda, dia)
      .catch(() => leerCajon()[moneda] ?? { cambio: null })
      .then((valor) => !cancelado && setSabido({ clave, ...valor }))
    return () => {
      cancelado = true
    }
  }, [moneda, dia, clave])
  if (moneda === 'EUR') return { cambio: 1, buscando: false }
  return sabido.clave === clave ? { ...sabido, buscando: false } : { cambio: null, buscando: true }
}
