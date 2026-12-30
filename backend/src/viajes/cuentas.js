// Cuentas de los gastos de un viaje. Todo en céntimos enteros: con decimales se perderían céntimos.

// Lo que le toca a cada persona. Si no sale exacto (10 € entre 3), los céntimos que sobran se
// reparten de uno en uno; a quién le tocan depende del gasto, para que no sea siempre a la misma gente.
export function repartir({ id, centimos, entre }) {
  const personas = [...entre].sort()
  const base = Math.floor(centimos / personas.length)
  const sobran = centimos % personas.length
  const primera = parseInt(id.slice(0, 8), 16) % personas.length
  return new Map(
    personas.map((persona, i) => [persona, base + ((i - primera + personas.length) % personas.length < sobran ? 1 : 0)]),
  )
}

// { persona: céntimos }: en positivo, lo que le deben; en negativo, lo que debe. Suman siempre cero.
export function calcularSaldos(gastos) {
  const saldos = new Map()
  const sumar = (persona, centimos) => saldos.set(persona, (saldos.get(persona) ?? 0) + centimos)
  for (const gasto of gastos) {
    sumar(gasto.pagado_por, gasto.centimos)
    for (const [persona, parte] of repartir(gasto)) sumar(persona, -parte)
  }
  return saldos
}

// Quién tiene que pagar a quién para quedar en paz, en pocos pagos: quien más debe paga a quien más
// le deben, y así hasta que no quede nada.
export function calcularDeudas(saldos) {
  const porCantidad = (a, b) => b.centimos - a.centimos || a.persona.localeCompare(b.persona)
  const lista = (signo) =>
    [...saldos]
      .map(([persona, centimos]) => ({ persona, centimos: centimos * signo }))
      .filter(({ centimos }) => centimos > 0)
  const deben = lista(-1)
  const cobran = lista(1)
  const deudas = []
  while (deben.length > 0 && cobran.length > 0) {
    const [paga] = deben.sort(porCantidad)
    const [cobra] = cobran.sort(porCantidad)
    const centimos = Math.min(paga.centimos, cobra.centimos)
    deudas.push({ de: paga.persona, a: cobra.persona, centimos })
    paga.centimos -= centimos
    cobra.centimos -= centimos
    if (paga.centimos === 0) deben.shift()
    if (cobra.centimos === 0) cobran.shift()
  }
  return deudas
}
