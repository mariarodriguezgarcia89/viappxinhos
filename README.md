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
- Alojamiento: enlace de la reserva, dirección y fechas
- Lista de equipaje compartida
- Borrar la cuenta desde la propia app

**Próximamente:** gastos compartidos, votaciones, billetes de avión y tren, álbum de fotos, playlist y mapa del viaje.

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
Hace falta Node 22 y una base de datos PostgreSQL.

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
- **Base de datos (Neon):** una rama para producción y otras para desarrollo y tests. Las migraciones se aplican con `npm run migrate:up` apuntando a cada una.
- **API (Render):** Blueprint con [render.yaml](render.yaml). En el panel se rellenan `DATABASE_URL` y `CORS_ORIGIN` (la dirección de la web); `JWT_SECRET` se genera solo.
- **Web (Vercel):** carpeta raíz `frontend` y `VITE_API_URL` con la dirección de la API. `VITE_RESPONSABLE` y `VITE_CONTACTO_EMAIL` rellenan el aviso legal y la política de privacidad.

Vercel y Render despliegan solos cada cambio que llega a `main`.

## Licencia
Todos los derechos reservados. El código está aquí para que se pueda ver, como parte de mi portfolio, pero no se puede usar ni copiar sin mi permiso. Más en [LICENSE](LICENSE).
