![Portada de viAppxiños, «Amigos de ida y vuelta», con tres pantallas de la app](docs/capturas/portada.webp)

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-17302b?logo=react&logoColor=white">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-17302b?logo=vite&logoColor=white">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-17302b?logo=nodedotjs&logoColor=white">
  <img alt="Express" src="https://img.shields.io/badge/Express-17302b?logo=express&logoColor=white">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-17302b?logo=postgresql&logoColor=white">
  <img alt="PWA" src="https://img.shields.io/badge/PWA-17302b?logo=pwa&logoColor=white">
</p>

<p align="center"><a href="https://viappxinhos.vercel.app"><strong>Abrir la app →</strong></a></p>

# viAppxiños

*Amigos de ida y vuelta. Viajad juntos y seguid hablándoos después.*

**Todo el viaje del grupo en un sitio: el plan, las reservas, las cuentas y quién lleva el adaptador.**

App web privada: se entra en cada viaje con una invitación. Está pensada para el móvil y funciona también sin conexión.

> [!NOTE]
> La API está en un plan gratuito que se duerme sin uso: la primera carga puede tardar cerca de un minuto. Las capturas son de un viaje inventado.

## 👀 Así se ve

| 🧳 Mis viajes | 🗺️ Itinerario | 📍 Mapa | 🎫 Reservas |
|:---:|:---:|:---:|:---:|
| <img src="docs/capturas/inicio.webp" width="190" alt="Pantalla de inicio con el personaje y la lista de viajes"> | <img src="docs/capturas/itinerario.webp" width="190" alt="Primer día del viaje, con el vuelo y dos planes"> | <img src="docs/capturas/mapa.webp" width="190" alt="Mapa de Lisboa con todos los planes"> | <img src="docs/capturas/reservas.webp" width="190" alt="Vuelos de ida y vuelta con sus horarios"> |

| 💶 Cuentas | 🎒 Equipaje | 🙋 Grupo | 🧑‍🎨 Personaje |
|:---:|:---:|:---:|:---:|
| <img src="docs/capturas/gastos-deudas.webp" width="190" alt="Personajes con telarañas según lo que deben"> | <img src="docs/capturas/equipaje.webp" width="190" alt="Lista de equipaje con quién lleva cada cosa"> | <img src="docs/capturas/grupo.webp" width="190" alt="Las cuatro personas del viaje, la ruleta y los premios"> | <img src="docs/capturas/personaje.webp" width="190" alt="Creador de personajes en pixel art"> |

| 📣 Pegar un grito | 🎡 La ruleta | 🏆 Premios del viaje |
|:---:|:---:|:---:|
| <img src="docs/capturas/grito.webp" width="190" alt="Personaje soltando una frase al grupo"> | <img src="docs/capturas/ruleta.webp" width="190" alt="Ruleta con las caras del grupo"> | <img src="docs/capturas/premios.webp" width="190" alt="Diploma de El tenedor torcido"> |

## ✨ Qué hace

### Organizar
- **Itinerario por días**, con hora, lugar, nota, tipo de plan y enlace.
- **Mapa** con los planes, el alojamiento y los transportes, con OpenStreetMap, [Photon](https://photon.komoot.io) y Leaflet.
- **Alojamiento y transporte** que se rellenan solos desde el PDF de Booking, de Airbnb o del billete. El PDF del alojamiento se lee en el dispositivo, sin subirlo.
- **Álbum de fotos** del grupo, ordenado solo por los días del viaje.
- **Música**: la lista de Spotify del viaje, a mano para todo el grupo.
- **Documentos**: entradas, seguros y billetes en PDF o foto, para todo el grupo o solo para ti.
- **Cancelar a tiempo**: una semana antes, la app recuerda el último día para cancelar gratis cada reserva.
- **Equipaje, tareas y votaciones**, con responsable para cada cosa.
- **Si alguien se cae del viaje**: qué reservas se pueden cancelar todavía, cuánto le toca de más al resto y quién se queda con su parte.
- **El tiempo** ahora en el destino y el de cada día del viaje, con [Open-Meteo](https://open-meteo.com).

### Cuentas claras
- Quién pagó, cuánto toca a cada persona y quién debe a quién, con el menor número de pagos posible.
- **Gastos en otras monedas** y conversor, con el cambio oficial de cada día de [Frankfurter](https://frankfurter.dev).
- **El rincón de la morosidad**: quien debe dinero encoge y cría telarañas.

### Echarse unas risas
- **Personajes en pixel art** que cambian con el viaje: chubasquero si llueve, ojeras si se madruga…
- **Pegar un grito**: tu personaje cruza la pantalla del resto y suelta una frase con voz de robot.
- **La ruleta** decide quién conduce o baja la basura. Lo sortea el servidor, así que no hay trampa.
- **Premios del viaje**: se vota en secreto, se abren los sobres y cada premio lleva su diploma para compartir.
- **Postal y resumen**: una postal en pixel art con todo el grupo y el viaje entero en un PDF, hechos en el propio dispositivo.

### Siempre a mano
- **Sin conexión**: el viaje entero, con sus billetes y códigos QR, se guarda en el dispositivo.
- **Notificaciones** en el móvil con la app cerrada, y en Inicio lo que hizo el resto del grupo.
- **Fotos** de cada destino y de cada plan, de Wikimedia Commons con su autoría, o una propia.
- **Tu cuenta es tuya**: cambia tu nombre y tu contraseña, recupérala por correo o borra la cuenta desde la propia app.

**Próximamente:** postal y resumen para guardar.

## 🛠️ Stack
| Capa | Tecnología | Despliegue |
|---|---|---|
| Frontend | React + Vite | Vercel |
| Backend | Node + Express | Render |
| Base de datos | PostgreSQL | Neon |

El modelo de datos está en [docs/modelo-datos.md](docs/modelo-datos.md).

## 🔒 Seguridad
- Contraseñas con bcrypt y sesiones con JWT. Al cambiar la contraseña se cierran las sesiones de los demás dispositivos.
- Los enlaces para recuperarla caducan en una hora, valen una sola vez y en la base de datos solo está su huella. La respuesta no revela si un email tiene cuenta.
- Cada petición sobre un viaje comprueba que se participa en él. Desde fuera, un viaje ajeno responde igual que uno que no existe.
- Datos validados en el servidor con Zod, consultas parametrizadas, helmet, CORS limitado al frontend y límite de intentos en el acceso y en los códigos de invitación.

## 🚀 Ejecutar en local
Hace falta Node 22 y una base de datos PostgreSQL 18 o posterior.

**1. API** (http://localhost:3000)

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Rellena `DATABASE_URL` y `JWT_SECRET` en `.env` y sigue:

```powershell
npm run migrate:up
npm run dev
```

`npm run seed` carga datos de prueba, si los quieres. Ojo: antes borra todo lo que haya en esa base de datos.

**2. Web** (http://localhost:5173), en otra terminal

```powershell
cd frontend
npm install
npm run dev
```

## ✅ Tests
Los tests vacían la base de datos que usan, así que necesitan una solo para ellos en `TEST_DATABASE_URL`.

```powershell
cd backend
npm run migrate:test
npm test
```

## ☁️ Desplegar
- **Base de datos (Neon):** una rama para producción y otras para desarrollo y tests. Las migraciones se aplican con `npm run migrate:up` apuntando a cada una, y en producción antes de publicar el código que las necesita.
- **API (Render):** Blueprint con [render.yaml](render.yaml). En el panel se rellenan `DATABASE_URL` y `CORS_ORIGIN` (la dirección de la web); `JWT_SECRET` se genera solo.
- **Notificaciones:** en Render, `VAPID_PUBLICA` y `VAPID_PRIVADA` (se crean con `npx web-push generate-vapid-keys`). Render genera `CRON_SECRET`; hay que copiarlo a los secretos de GitHub Actions para que `recordatorios.yml` avise cada día de los plazos de cancelación. Sin las claves, la app funciona igual y no las ofrece.
- **Correos (recuperar la contraseña):** en Render, `BREVO_API_KEY` y `CORREO_REMITENTE` (un remitente verificado en Brevo). Sin ellos, la app funciona igual y avisa de que no puede mandar el correo.
- **Web (Vercel):** carpeta raíz `frontend` y `VITE_API_URL` con la dirección de la API. `VITE_RESPONSABLE` y `VITE_CONTACTO_EMAIL` rellenan el aviso legal y la política de privacidad.

Vercel y Render despliegan solos cada cambio que llega a `main`.

## 🤖 App de Android

`android/` es la web a pantalla completa sobre el Chrome del móvil (Trusted Web Activity). Así funcionan las notificaciones y la voz, y se actualiza sola con cada despliegue: solo hay que compilarla otra vez si cambia algo de esa carpeta.

```powershell
cd android
.\gradlew.bat assembleRelease
```

Hacen falta el SDK de Android, un JDK 17 o posterior y la clave de firma en `android/firma/` (`viappxinhos.jks` y `firma.properties`, con `clave=`), que no está en el repositorio. La web reconoce la firma con `frontend/public/.well-known/assetlinks.json`: si cambia la clave, hay que cambiar también esa huella.

## 📄 Licencia
Todos los derechos reservados. El código está aquí para que se pueda ver, como parte de mi portfolio, pero no se puede usar ni copiar sin mi permiso. Más en [LICENSE](LICENSE).

Las fotos de Lisboa que salen en las capturas son de Wikimedia Commons: [Arco de la Rua Augusta](https://commons.wikimedia.org/wiki/File:Arco_Triunfal_da_Rua_Augusta_from_Pra%C3%A7a_do_Com%C3%A9rcio_41.jpg), de Kent Wang (CC BY 4.0) y [Alfama](https://commons.wikimedia.org/wiki/File:Alfama-CCBY.jpg), de Miguel Vieira (CC BY 2.0). Los mapas son de © [OpenStreetMap](https://www.openstreetmap.org/copyright).
