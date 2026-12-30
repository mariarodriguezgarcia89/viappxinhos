import express from 'express'
import { httpError } from '../httpError.js'

// Archivos y datos juntos en un formulario: así los nombres no van en la dirección, que acaba en los
// registros. Deja los archivos en req.archivos y lo demás en req.body.
export const formulario = (limit, falta) => [
  express.raw({ type: 'multipart/form-data', limit }),
  async (req, res, next) => {
    req.archivos = {}
    const datos = {}
    try {
      const cabeceras = { 'Content-Type': req.get('content-type') }
      for (const [campo, valor] of await new Response(req.body, { headers: cabeceras }).formData()) {
        if (typeof valor === 'string') datos[campo] = valor
        else req.archivos[campo] = Buffer.from(await valor.arrayBuffer())
      }
    } catch {
      throw httpError(400, falta)
    }
    req.body = datos
    next()
  },
]
