// Valida req.body con un esquema de Zod. Si no es válido responde 400
// con la lista de campos y mensajes; si lo es, deja en req.body los datos limpios.
export function validar(esquema) {
  return (req, res, next) => {
    const resultado = esquema.safeParse(req.body ?? {})
    if (!resultado.success) {
      return res.status(400).json({
        error: 'Datos no válidos',
        detalles: resultado.error.issues.map((issue) => ({
          campo: issue.path.join('.'),
          mensaje: issue.message,
        })),
      })
    }
    req.body = resultado.data
    next()
  }
}
