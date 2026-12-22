import pg from 'pg'
import { config } from './config.js'

// Las fechas sin hora se dejan como 'AAAA-MM-DD': convertidas a Date podrían cambiar de día
// según la zona horaria del servidor.
pg.types.setTypeParser(pg.types.builtins.DATE, (valor) => valor)

// Pool compartido de conexiones a PostgreSQL. Usar siempre consultas
// parametrizadas ($1, $2...) para evitar inyección SQL.
export const pool = new pg.Pool({ connectionString: config.databaseUrl })
