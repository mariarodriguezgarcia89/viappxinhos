import express from 'express'
import { httpError } from '../httpError.js'

// La app manda las fotos ya reducidas. Todos los JPEG empiezan igual, digan lo que digan las cabeceras.
export const fotoJpeg = [
  express.raw({ type: 'image/jpeg', limit: '400kb' }),
  (req, res, next) => {
    const datos = req.body
    const esJpeg = Buffer.isBuffer(datos) && datos[0] === 0xff && datos[1] === 0xd8 && datos[2] === 0xff
    next(esJpeg ? undefined : httpError(400, 'Esa foto no se puede guardar. Prueba con otra.'))
  },
]

export const enviarFoto = (res, datos) =>
  res.set('Cache-Control', 'private, no-cache').type('image/jpeg').send(datos)
