# Modelo de datos — viAppxiños (MVP)

Base de datos PostgreSQL. Cubre los requisitos RF1–RF8.

## Diagrama entidad-relación

```mermaid
erDiagram
    USUARIAS ||--o{ PARTICIPANTES : "participa en"
    VIAJES ||--o{ PARTICIPANTES : "tiene"
    USUARIAS ||--o{ VIAJES : "crea"
    VIAJES ||--o{ ACTIVIDADES : "tiene"
    VIAJES ||--o{ ALOJAMIENTOS : "tiene"
    VIAJES ||--o{ EQUIPAJE_ITEMS : "tiene"

    USUARIAS {
        uuid id PK
        text email UK "único, en minúsculas"
        text password_hash "bcrypt"
        text nombre
        jsonb avatar "piezas del personaje, opcional"
        timestamptz created_at
        timestamptz updated_at
    }

    VIAJES {
        uuid id PK
        text nombre
        text destino
        date fecha_inicio
        date fecha_fin "mayor o igual que fecha_inicio"
        text codigo_invitacion UK "regenerable"
        uuid creada_por FK "usuarias.id"
        timestamptz created_at
        timestamptz updated_at
    }

    PARTICIPANTES {
        uuid viaje_id PK, FK
        uuid usuaria_id PK, FK
        text rol "creadora | participante"
        timestamptz unida_at
    }

    ACTIVIDADES {
        uuid id PK
        uuid viaje_id FK
        date fecha "día del itinerario"
        time hora "opcional"
        text titulo
        text lugar "opcional"
        text nota "opcional"
        tipo_actividad tipo "tour | restaurante | monumento | museo | sitio_interes | otro"
        text enlace "opcional"
        uuid creada_por FK "usuarias.id"
        timestamptz created_at
        timestamptz updated_at
    }

    ALOJAMIENTOS {
        uuid id PK
        uuid viaje_id FK
        text nombre
        text direccion
        text enlace_reserva "opcional"
        date fecha_entrada
        date fecha_salida "mayor que fecha_entrada"
        timestamptz created_at
        timestamptz updated_at
    }

    EQUIPAJE_ITEMS {
        uuid id PK
        uuid viaje_id FK
        text texto
        boolean hecho "por defecto false"
        uuid creada_por FK "usuarias.id"
        timestamptz created_at
        timestamptz updated_at
    }
```

## Tablas

| Tabla | Para qué | Requisito |
|---|---|---|
| `usuarias` | Cuentas con email y contraseña cifrada | RF1 |
| `viajes` | Nombre, destino, fechas y código de invitación | RF2, RF3 |
| `participantes` | Quién está en cada viaje y con qué rol | RF3, RF4 |
| `actividades` | Itinerario por día, con tipo y enlace | RF5, RF6 |
| `alojamientos` | Reservas de alojamiento del viaje | RF7 |
| `equipaje_items` | Lista de equipaje compartida | RF8 |

## Decisiones

- **IDs `uuid`** en vez de números consecutivos: no se pueden adivinar (`/viajes/1`, `/viajes/2`…), lo que dificulta acceder a viajes ajenos. Aun así, cada endpoint comprueba que la usuaria está en `participantes` (protección IDOR).
- **`participantes` es el control de acceso (RF4):** un viaje solo se ve si existe la fila `(viaje_id, usuaria_id)`. La creadora también se guarda aquí con rol `creadora`, así una sola consulta sirve para todas.
- **Código de invitación como columna de `viajes`:** un único código activo por viaje; la creadora puede regenerarlo para invalidar el anterior. Si más adelante hacen falta caducidad o varios códigos, se pasa a una tabla propia.
- **Varios alojamientos por viaje:** un viaje puede tener varias ciudades o cambios de hotel.
- **`tipo` de actividad como enum de PostgreSQL:** la base de datos rechaza valores fuera de la lista de RF6.
- **Email único sin distinguir mayúsculas:** índice único sobre `lower(email)`.
- **Borrado:**
  - Al borrar un viaje se borran sus participantes, actividades, alojamientos y equipaje (`ON DELETE CASCADE`).
  - Al borrar una cuenta (obligatorio por RGPD) se borran sus filas de `participantes`; en lo que creó, `creada_por` pasa a `NULL` (`ON DELETE SET NULL`) para no romper los viajes de las demás. Los viajes en los que no queda nadie se borran y, si se va quien creó un viaje compartido, el rol `creadora` pasa a quien lleve más tiempo en él (`src/auth/borrarCuenta.js`).
- **Comprobaciones en la base de datos:** `fecha_fin >= fecha_inicio`, `fecha_salida > fecha_entrada`, textos obligatorios no vacíos.
- **Índices:** `participantes(usuaria_id)` para "mis viajes" y `actividades(viaje_id, fecha, hora)` para pintar el itinerario por días.
- **Datos personales mínimos:** solo email, nombre y hash de la contraseña.

## Fuera del MVP

Gastos, votaciones, billetes, fotos y chat tendrán sus propias tablas en las fases posteriores, siempre colgando de `viajes` y protegidas por `participantes`.
