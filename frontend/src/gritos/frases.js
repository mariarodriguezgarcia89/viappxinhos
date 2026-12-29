// Las frases ya hechas de «Pegar un grito», por momentos. Las lee un robot en voz alta, y tienen
// que valer para cualquiera: sin dar por hecho si quien la suelta es chico o chica.
export const FRASES = [
  {
    titulo: 'La cuenta',
    frases: [
      '¡Joder, pagadme la cuenta, coño!',
      'He vuelto a pagar yo. Qué casualidad.',
      'Mirar al techo no paga la cena.',
      'Esto no es una ONG. Quiero ver bizums.',
    ],
  },
  {
    titulo: 'Tardones',
    frases: [
      'Llevo veinte minutos en el portal. ¡VEINTE!',
      '«Cinco minutos» fue hace media hora.',
      'El tren no espera. Y yo tampoco.',
      'Falta gente. Siempre falta la misma gente.',
    ],
  },
  {
    titulo: 'Mañanas',
    frases: [
      '¿Quién ha puesto un museo a las nueve de la mañana? Que dé la cara.',
      'Sin café no respondo de mis actos.',
      'Anoche alguien roncaba. No voy a dar nombres. Todavía.',
      'Sal ya de la ducha, que no eres un pez.',
    ],
  },
  {
    titulo: 'Hambre',
    frases: [
      'Tengo hambre y voy a empezar a ser insoportable.',
      'No doy un paso más sin una caña.',
      'Como alguien diga otra vez «ya veremos dónde cenamos», me vuelvo a casa.',
      'He mirado la carta. Os podéis ir despidiendo del presupuesto.',
    ],
  },
  {
    titulo: 'Por ahí',
    frases: [
      'Dijisteis diez minutos andando. ¡MENTIRA!',
      'Nos hemos perdido, pero con mucha seguridad.',
      'Quietos todos: falta la foto de grupo. Sí, otra.',
      'La próxima cuesta la va a subir vuestra madre.',
    ],
  },
]

export const LARGO_MAXIMO = 120
// A partir de aquí, con letra más pequeña en el bocadillo
export const esLargo = (texto) => texto.length > 70
