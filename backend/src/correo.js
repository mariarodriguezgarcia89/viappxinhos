import { config } from './config.js'
import { logger } from './logger.js'

const { clave, remitente } = config.correo
export const hayCorreo = Boolean(clave && remitente)

// Lo que habla con Brevo. Va por HTTPS porque Render gratuito no deja enviar por SMTP.
// Los tests lo cambian por otro.
export const cartero = {
  async enviar({ para, asunto, texto, html }) {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': clave, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: 'viAppxiños', email: remitente },
        to: [{ email: para }],
        subject: asunto,
        textContent: texto,
        htmlContent: html,
      }),
      signal: AbortSignal.timeout(15000),
    })
    if (!res.ok) throw new Error(`Brevo ha contestado ${res.status}`)
  },
}

const escapar = (texto) =>
  texto.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

// Un correo con párrafos y, si hace falta, un botón: { texto, enlace }.
export function componer({ para, asunto, parrafos, boton }) {
  const p = (t) => `<p style="margin:0 0 16px">${escapar(t)}</p>`
  const [primero, ...resto] = parrafos
  return {
    para,
    asunto,
    texto: [primero, boton && `${boton.texto}: ${boton.enlace}`, ...resto, 'viAppxiños'].filter(Boolean).join('\n\n'),
    html: `<!doctype html><html lang="es"><body style="margin:0;padding:24px;background:#f6f1e7;color:#12332e;font:16px/1.5 Arial,sans-serif">
<div style="max-width:480px;margin:auto;padding:28px;background:#fffdf8;border-radius:20px">
<p style="margin:0 0 20px;font-size:22px;font-weight:bold;color:#1f6b57">viAppxiños</p>
${p(primero)}
${boton ? `<p style="margin:0 0 20px"><a href="${escapar(boton.enlace)}" style="display:inline-block;padding:14px 24px;border-radius:14px;background:#1f6b57;color:#fff;font-weight:bold;text-decoration:none">${escapar(boton.texto)}</a></p>` : ''}
${resto.map(p).join('\n')}
</div></body></html>`,
  }
}

// Nunca falla: quien lo pide ya ha recibido su respuesta. No se apunta a quién iba ni qué decía.
export async function enviarCorreo(carta) {
  try {
    await cartero.enviar(componer(carta))
    return true
  } catch (err) {
    logger.error({ motivo: err.message }, 'No se ha podido enviar un correo')
    return false
  }
}
