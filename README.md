# viAppxiños

App web privada para organizar viajes en grupo: itinerario compartido, alojamiento y lista de equipaje en un mismo sitio. Se entra en cada viaje con una invitación.

**App:** https://viappxinhos.vercel.app (la API está en un plan gratuito que se duerme sin uso: la primera carga puede tardar cerca de un minuto).

| Mis viajes | Itinerario | Alojamiento | Equipaje |
|---|---|---|---|
| ![Lista de viajes](docs/capturas/inicio.png) | ![Itinerario por días](docs/capturas/itinerario.png) | ![Alojamiento con enlace a la reserva](docs/capturas/alojamiento.png) | ![Lista de equipaje compartida](docs/capturas/equipaje.png) |

## Funcionalidades
- Registro e inicio de sesión, con un personaje en pixel art personalizable
- Crear viajes y unirse a ellos con un código o enlace de invitación
- Itinerario por días: actividades con hora, lugar, nota, tipo (tour, restaurante, museo…) y enlace
- Alojamiento: tarjeta con los datos de la reserva para todo el grupo, que se rellena sola desde el PDF de Booking o Airbnb (se lee en el dispositivo, sin subirlo)
- Transporte: vuelos, trenes o autobuses con su horario, quién va en cada uno, los billetes en PDF o foto y cómo llegar a la salida. Los datos se rellenan desde el PDF del billete
- Cancelar a tiempo: la app recuerda a todo el grupo, una semana antes, el último día para cancelar gratis cada reserva
- Gastos: quién ha pagado, cuánto toca a cada persona y quién debe a quién, con el menor número de pagos posible
- Fotos: la app busca una de cada destino y de cada plan en Wikimedia Commons, con su autoría, o se pone una propia
- Lista de equipaje compartida, con quién lleva cada cosa
- El rincón de la morosidad: quien debe dinero encoge y cría telarañas
- «Pegar un grito»: tu personaje cruza la pantalla del resto y suelta una frase con voz de robot
- El tiempo que hace ahora en el destino y el de cada día del viaje, en la ciudad donde toque estar, con [Open-Meteo](https://open-meteo.com)
- Personajes que cambian con el viaje: chubasquero si llueve, ojeras si se madruga… y lo que cada cual quiera contar de cómo va
- La ruleta: giran los personajes y le toca a alguien conducir o bajar la basura. Lo sortea el servidor, así que no hay trampa
- Premios del viaje: al volver se vota en secreto, se abren los sobres y cada premio lleva su diploma para compartir
- Entradas, seguros y otros documentos en PDF o foto, para todo el grupo o solo para ti
- Funciona sin conexión: el viaje entero, con sus billetes y códigos QR, se guarda en el dispositivo
- Notificaciones en el móvil con la app cerrada (Web Push)
- Mapa con los planes, el alojamiento y los transportes, con OpenStreetMap, [Photon](https://photon.komoot.io) y Leaflet
- Votaciones del grupo y tareas con responsable
- Notificaciones en la pantalla de inicio con lo que hace el resto del grupo, hasta que se ven
- Borrar la cuenta desde la propia app

**Próximamente:** álbum de fotos, playlist y uso sin conexión.

## Stack
| Capa | Tecnología | Despliegue |
|---|---|---|
| Frontend | React + Vite | Vercel |
| Backend | Node + Express | Render |
| Base de datos | PostgreSQL | Neon |

El modelo de datos está en [docs/modelo-datos.md](docs/modelo-datos.md).

## Seguridad
- Contraseñas con bcrypt y sesiones con JWT.
- Cada petición sobre un viaje comprueba que se participa en él. Desde fuera, un viaje ajeno responde igual que uno que no existe.
- Datos validados en el servidor con Zod, consultas parametrizadas, helmet, CORS limitado al frontend y límite de intentos en el acceso y en los códigos de invitación.

## Ejecutar en local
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

## Tests
Los tests vacían la base de datos que usan, así que necesitan una solo para ellos en `TEST_DATABASE_URL`.

```powershell
cd backend
npm run migrate:test
npm test
```

## Desplegar
- **Base de datos (Neon):** una rama para producción y otras para desarrollo y tests. Las migraciones se aplican con `npm run migrate:up` apuntando a cada una, y en producción antes de publicar el código que las necesita.
- **API (Render):** Blueprint con [render.yaml](render.yaml). En el panel se rellenan `DATABASE_URL` y `CORS_ORIGIN` (la dirección de la web); `JWT_SECRET` se genera solo.
- **Notificaciones:** en Render, `VAPID_PUBLICA` y `VAPID_PRIVADA` (se crean con `npx web-push generate-vapid-keys`). Render genera `CRON_SECRET`; hay que copiarlo a los secretos de GitHub Actions para que `recordatorios.yml` avise cada día de los plazos de cancelación. Sin las claves, la app funciona igual y no las ofrece.
- **Web (Vercel):** carpeta raíz `frontend` y `VITE_API_URL` con la dirección de la API. `VITE_RESPONSABLE` y `VITE_CONTACTO_EMAIL` rellenan el aviso legal y la política de privacidad.

Vercel y Render despliegan solos cada cambio que llega a `main`.

## Licencia
Todos los derechos reservados. El código está aquí para que se pueda ver, como parte de mi portfolio, pero no se puede usar ni copiar sin mi permiso. Más en [LICENSE](LICENSE).
