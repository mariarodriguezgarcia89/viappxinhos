import pg from 'pg'
import { config } from './config.js'

// Pool compartido de conexiones a PostgreSQL. Usar siempre consultas
// parametrizadas ($1, $2...) para evitar inyección SQL.
export const pool = new pg.Pool({ connectionString: config.databaseUrl })
