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
    VIAJES ||--o{ TRANSPORTES : "tiene"
    TRANSPORTES ||--o{ BILLETES : "tiene"
    USUARIAS ||--o{ BILLETES : "viaja con"
    VIAJES ||--o{ GASTOS : "tiene"
    VIAJES ||--o{ EQUIPAJE_ITEMS : "tiene"
    VIAJES ||--o{ COORDENADAS : "tiene"
    VIAJES ||--o{ RECORDATORIOS : "tiene"
    VIAJES ||--o{ GRITOS : "tiene"
    USUARIAS ||--o{ GRITOS : "suelta"
    GRITOS ||--o{ GRITOS_PENDIENTES : "le falta por ver a"
    USUARIAS ||--o{ GRITOS_PENDIENTES : "tiene"
    USUARIAS ||--o{ SUSCRIPCIONES : "activa"
    VIAJES ||--o{ BAJAS : "tiene"
    USUARIAS ||--o{ BAJAS : "se baja"
    VIAJES ||--o{ TAREAS : "tiene"
    USUARIAS |o--o{ TAREAS : "se encarga"
    USUARIAS |o--o{ EQUIPAJE_ITEMS : "se encarga"
    VIAJES ||--o{ VOTACIONES : "tiene"
    VOTACIONES ||--|{ OPCIONES : "tiene"
    OPCIONES ||--o{ VOTOS : "recibe"
    USUARIAS ||--o{ VOTOS : "vota"
    VIAJES ||--o{ AVISOS : "genera"
    USUARIAS ||--o{ AVISOS : "recibe"
    VIAJES ||--o{ TIRADAS : "tiene"
    PARTICIPANTES ||--o{ VOTOS_PREMIOS : "vota"
    VIAJES ||--o{ DOCUMENTOS : "tiene"
    PARTICIPANTES ||--o| ESTADOS : "se pone"
    VIAJES ||--o{ FOTOS : "tiene"
    USUARIAS ||--o| PORTADAS : "pone"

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
        jsonb foto "opcional"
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

    BAJAS {
        uuid viaje_id PK, FK
        uuid usuaria_id PK, FK
        uuid[] transportes "en los que iba"
        timestamptz created_at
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
        jsonb foto "opcional"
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
        text sitio "booking | airbnb, opcional"
        uuid reservado_por FK "usuarias.id, opcional"
        text numero_reserva "opcional"
        text pin "opcional"
        time hora_entrada "opcional"
        time hora_salida "opcional"
        text habitacion "opcional"
        text huespedes "opcional"
        boolean desayuno "vacío si no se sabe"
        date cancelar_hasta "último día para cancelar gratis, opcional"
        boolean se_mantiene "el grupo ya ha decidido quedársela"
        text cancelacion "condiciones, opcional"
        text precio "opcional, con su moneda"
        text telefono "opcional"
        text nota "opcional"
        jsonb foto "opcional"
        timestamptz created_at
        timestamptz updated_at
    }

    TRANSPORTES {
        uuid id PK
        uuid viaje_id FK
        text tipo "avion | tren | autobus | barco | coche | otro"
        text origen
        text destino
        date fecha_salida
        time hora_salida "opcional, hora del lugar"
        date fecha_llegada "opcional, no anterior a la salida"
        time hora_llegada "opcional, hora del lugar"
        text punto_salida "opcional"
        text compania "opcional"
        text numero "opcional"
        text localizador "opcional"
        date cancelar_hasta "último día para cancelar gratis, opcional"
        boolean se_mantiene "el grupo ya ha decidido quedársela"
        text precio "opcional, con su moneda"
        text enlace "opcional"
        text nota "opcional"
        uuid reservado_por FK "usuarias.id, opcional"
        uuid_array viajeros "quién va"
        timestamptz created_at
        timestamptz updated_at
    }

    BILLETES {
        uuid id PK
        uuid transporte_id FK
        uuid de FK "usuarias.id; vacío si es del grupo"
        text tipo "application/pdf | image/jpeg"
        bytea datos
        timestamptz created_at
    }

    GASTOS {
        uuid id PK
        uuid viaje_id FK
        text concepto
        integer centimos "euros x 100, mayor que 0"
        text categoria "comida | alojamiento | transporte | actividad | compra | otro"
        date fecha
        uuid pagado_por "sin clave ajena"
        uuid_array entre "entre quiénes se reparte"
        boolean es_pago "saldar una deuda"
        uuid reserva_id "de qué reserva sale, opcional"
        timestamptz created_at
        timestamptz updated_at
    }

    SUSCRIPCIONES {
        text endpoint PK "dirección que da el navegador"
        uuid usuaria_id FK
        text p256dh
        text auth
        timestamptz created_at
    }

    GRITOS {
        uuid id PK
        uuid viaje_id FK
        uuid autora_id FK
        text texto
        timestamptz created_at "caducan a los 7 días"
    }

    GRITOS_PENDIENTES {
        uuid usuaria_id PK, FK
        uuid grito_id PK, FK
    }

    RECORDATORIOS {
        uuid viaje_id FK
        uuid reserva_id PK "alojamiento o transporte"
        date cancelar_hasta PK
        int dias PK "con cuántos días se avisó"
    }

    COORDENADAS {
        uuid viaje_id PK, FK
        text texto PK "el lugar, tal como está escrito"
        float lat "vacía si no se encontró"
        float lng "vacía si no se encontró"
        timestamptz created_at
    }

    TAREAS {
        uuid id PK
        uuid viaje_id FK
        text texto
        boolean hecho
        uuid responsable FK "usuarias.id, opcional"
        uuid creada_por FK "usuarias.id, opcional"
        timestamptz created_at
        timestamptz updated_at
    }

    VOTACIONES {
        uuid id PK
        uuid viaje_id FK
        text pregunta
        boolean varias "si se puede elegir más de una"
        boolean cerrada
        timestamptz created_at
        timestamptz updated_at
    }

    OPCIONES {
        uuid id PK
        uuid votacion_id FK
        text texto
        integer orden
    }

    VOTOS {
        uuid opcion_id PK, FK
        uuid usuaria_id PK, FK
        timestamptz created_at
    }

    EQUIPAJE_ITEMS {
        uuid responsable FK "usuarias.id, opcional"
        uuid id PK
        uuid viaje_id FK
        text texto
        boolean hecho "por defecto false"
        uuid creada_por FK "usuarias.id"
        timestamptz created_at
        timestamptz updated_at
    }

    ESTADOS {
        uuid viaje_id PK, FK
        uuid usuaria_id PK, FK "cada cual, el suyo"
        text estado "ojeras, quemado, resaca, mosqueo, amor o ducha"
        timestamptz created_at "vale un día"
    }

    TIRADAS {
        uuid id PK
        uuid viaje_id FK
        uuid autora_id FK "quien giró, opcional"
        uuid elegida_id FK "a quien le tocó"
        text texto "conducir, bajar la basura…"
        smallint entre "cuántas personas jugaban"
        timestamptz created_at
    }

    VOTOS_PREMIOS {
        uuid viaje_id PK, FK
        text premio PK "tarde, queja, restaurante…"
        uuid usuaria_id PK, FK "quien vota"
        uuid votada_id FK
    }

    DOCUMENTOS {
        uuid id PK
        uuid viaje_id FK
        uuid solo_para FK "opcional: quien lo ve; vacío, todo el grupo"
        text clase "entrada, seguro u otro"
        text nombre
        text tipo "PDF o JPEG"
        bytea datos
        timestamptz created_at
    }

    AVISOS {
        uuid id PK "cambia al agruparse"
        uuid usuaria_id FK "quien lo recibe"
        uuid viaje_id FK
        uuid autora_id FK "quien hizo el cambio"
        text tipo "union, viaje, actividad_nueva, equipaje_nuevo…"
        text detalle "nombre de lo último que cambió, opcional"
        uuid_array elementos "lo que agrupa, sin repetir"
        timestamptz created_at
    }

    FOTOS {
        uuid id PK
        uuid viaje_id FK
        bytea datos "JPEG reducido"
        timestamptz created_at
    }

    PORTADAS {
        uuid usuaria_id PK, FK
        uuid id "cambia con cada foto"
        bytea datos "JPEG reducido"
    }
```

## Tablas

| Tabla | Para qué | Requisito |
|---|---|---|
| `usuarias` | Cuentas con email y contraseña cifrada. `version_sesion` sube al cambiar la contraseña y cierra las sesiones anteriores | RF1 |
| `recuperaciones` | Enlace vigente para recuperar la contraseña (solo su huella; vale una hora) | — |
| `viajes` | Nombre, destino, fechas y código de invitación | RF2, RF3 |
| `participantes` | Quién está en cada viaje y con qué rol | RF3, RF4 |
| `actividades` | Itinerario por día, con tipo y enlace | RF5, RF6 |
| `alojamientos` | Reservas de alojamiento del viaje | RF7 |
| `transportes` | Vuelos, trenes, autobuses… y quién va en cada uno | Posterior al MVP |
| `billetes` | PDF o foto de los billetes de un transporte | Posterior al MVP |
| `gastos` | Gastos compartidos y pagos entre personas | Posterior al MVP |
| `equipaje_items` | Lista de equipaje compartida | RF8 |
| `suscripciones` | Dispositivos con las notificaciones activadas | Posterior al MVP |
| `recordatorios` | Recordatorios ya enviados, para no repetirlos | Posterior al MVP |
| `gritos` | Frases que suelta el personaje de alguien en la pantalla del resto | Posterior al MVP |
| `gritos_pendientes` | A quién le falta por ver cada grito; al verlo todo el mundo, se borra | Posterior al MVP |
| `bajas` | Quién se ha bajado de cada viaje; si vuelve, se borra | Posterior al MVP |
| `estados` | Cómo va hoy cada cual en un viaje (ojeras, resaca…); vale un día | Posterior al MVP |
| `tiradas` | Lo que ha salido en la ruleta: a quién le tocó qué (las 20 últimas de cada viaje) | Posterior al MVP |
| `votos_premios` | Premios del viaje: a quién vota cada persona; el voto es secreto | Posterior al MVP |
| `documentos` | Entradas, seguros y demás papeles, en PDF o foto; con `solo_para`, solo los ve esa persona | Posterior al MVP |
| `album` | Fotos del viaje que ve todo el grupo, con su miniatura | Posterior al MVP |
| `coordenadas` | Dónde cae en el mapa cada lugar del viaje | Posterior al MVP |
| `tareas` | Tareas del grupo, con quién se encarga | Posterior al MVP |
| `votaciones`, `opciones`, `votos` | Votaciones del grupo; los votos no son secretos | Posterior al MVP |
| `avisos` | Notificaciones pendientes de cada persona | Posterior al MVP |
| `fotos` | Fotos propias de un viaje, sus planes y alojamientos | Posterior al MVP |
| `portadas` | Foto de la cabecera del inicio de cada persona | Posterior al MVP |

## Decisiones

- **IDs `uuid`** en vez de números consecutivos: no se pueden adivinar (`/viajes/1`, `/viajes/2`…), lo que dificulta acceder a viajes ajenos. Aun así, cada endpoint comprueba que la usuaria está en `participantes` (protección IDOR).
- **`participantes` es el control de acceso (RF4):** un viaje solo se ve si existe la fila `(viaje_id, usuaria_id)`. La creadora también se guarda aquí con rol `creadora`, así una sola consulta sirve para todas.
- **Código de invitación como columna de `viajes`:** un único código activo por viaje; la creadora puede regenerarlo para invalidar el anterior. Si más adelante hacen falta caducidad o varios códigos, se pasa a una tabla propia.
- **Varios alojamientos por viaje:** un viaje puede tener varias ciudades o cambios de hotel.
- **La reserva se copia en la app:** el grupo no puede entrar en la cuenta de Booking o Airbnb de quien reservó. El PDF se lee en el navegador y no se guarda. El número y el PIN los ve todo el grupo porque hacen falta al llegar; los datos de pago no se recogen.
- **Los billetes sí se guardan:** hacen falta enteros (código QR) y los puede abrir todo el grupo, hasta 30 por viaje y 2 MB cada uno. Como llevan datos personales, se borran con el transporte, con el viaje o con la cuenta de la persona que figura en ellos.
- **Cancelar gratis:** el recordatorio no se guarda, se calcula al abrir la app con `cancelar_hasta` (`GET /cancelaciones`), así que no hace falta ninguna tarea programada. Cambiar esa fecha vuelve a poner `se_mantiene` a falso.
- **Mapa:** `coordenadas` guarda cada lugar por su texto, así se busca una sola vez para todo el grupo. El buscador (Photon) solo rellena huecos; lo que se coloca a mano manda. Si no se encuentra, se guarda sin punto para no repetir la búsqueda.
- **Gastos en céntimos enteros** y solo en euros. Los saldos y quién debe a quién no se guardan: se calculan al pedirlos (`src/viajes/cuentas.js`). Marcar una deuda como pagada crea una fila con `es_pago`. `pagado_por` y `entre` no tienen clave ajena: si alguien borra su cuenta queda un id sin dueño y las cuentas del resto no cambian.
- **`tipo` de actividad como enum de PostgreSQL:** la base de datos rechaza valores fuera de la lista de RF6.
- **Email único sin distinguir mayúsculas:** índice único sobre `lower(email)`.
- **Borrado:**
  - Al borrar un viaje se borran sus participantes, actividades, alojamientos y equipaje (`ON DELETE CASCADE`).
  - Al borrar una cuenta (obligatorio por RGPD) se borran sus filas de `participantes`; en lo que creó, `creada_por` pasa a `NULL` (`ON DELETE SET NULL`) para no romper los viajes de las demás. Los viajes en los que no queda nadie se borran y, si se va quien creó un viaje compartido, el rol `creadora` pasa a quien lleve más tiempo en él (`src/auth/borrarCuenta.js`).
  - Al bajarse de un viaje se borran sus billetes y documentos privados y sus votos en votaciones abiertas, y sus tareas quedan sin responsable. Los gastos y las reservas no cambian: el grupo decide después con qué parte se queda. Si le quita quien organiza, no se borra nada suyo (puede ser un error) y cambia el código de invitación (`src/viajes/baja.js`).
- **`avisos` solo guarda lo pendiente:** al verlos se borran, así no queda un historial de lo que hace cada persona. Hay una fila por persona, viaje, autora y tipo de cambio: quince cosas seguidas en el equipaje son un aviso con quince elementos. Al borrar una cuenta se van los que recibió y los que hablan de ella.
- **Fotos:** la columna `foto` guarda `{ url, pagina, autor, licencia }` si es de Wikimedia Commons o `{ id }` si es propia. No se admiten otras direcciones. Las propias se reducen en el dispositivo y van en la base de datos: son pocas y pequeñas, y así se comprueba la participación antes de enseñarlas. Las que se quedan sin usar se borran al subir otra.
- **Música:** `viajes.musica` guarda la dirección y el nombre de una lista de Spotify. Solo el enlace: no hace falta cuenta ni permiso de Spotify.
- **Álbum:** las fotos van en la base de datos, como las demás propias, con un tope de 200 por viaje (unos 60 MB). Si se queda corto, se pasan a un almacén de archivos y aquí queda solo su dirección. Las de quien se baja del viaje se quedan; las de quien borra su cuenta, se van.
- **Gastos en otras monedas:** `centimos` son siempre euros, y es lo único que entra en las cuentas. `moneda` e `importe` guardan lo que se pagó de verdad. El cambio (Frankfurter) lo pide el navegador y queda fijado al apuntar el gasto: así las deudas no bailan de un día para otro.
- **Comprobaciones en la base de datos:** `fecha_fin >= fecha_inicio`, `fecha_salida > fecha_entrada`, textos obligatorios no vacíos.
- **Índices:** `participantes(usuaria_id)` para "mis viajes" y `actividades(viaje_id, fecha, hora)` para pintar el itinerario por días.
- **Datos personales mínimos:** solo email, nombre y hash de la contraseña.

## Fuera del MVP

El chat tendría su propia tabla, colgando de `viajes` y protegida por `participantes`.
