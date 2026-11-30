# Diseño: la lógica del detalle de sesión, fuera de la pantalla

30 de noviembre de 2026 · cambio pequeño · rama `refactor/session-detail-format`

## Por qué

`src/features/detail/SessionDetailScreen.tsx` tiene 828 líneas. Mezcla dos cosas: lo que se
dibuja y las decisiones que dicen qué texto ve la persona (qué dice el botón, qué aviso sale debajo,
cómo se escribe la fecha). Esas decisiones son lógica pura y hoy no tienen ninguna prueba. Un error
ahí llega en silencio, como un botón que dice «Unirme» en una sesión llena. Sacarlas a un módulo
probado deja la pantalla más corta y pone esas reglas bajo `npm run verify`.

## Objetivos

- Un módulo nuevo, `src/features/detail/format.ts`, con funciones puras. Sigue el patrón que ya usa
  Descubrir (`src/features/discover/format.ts` y su `format.test.ts`).
- Pruebas en `src/features/detail/format.test.ts`, escritas antes que el código (TDD).
- `SessionDetailScreen.tsx` llama a esas funciones en vez de calcular en línea.

## Lo que no se busca

- Cambiar nada de lo que se ve. El mismo texto, para el mismo estado, carácter por carácter.
- Partir la pantalla en componentes, o tocar estilos, datos o llamadas a Supabase.
- Unificar las copias de la tabla de niveles que hay en otras pantallas (`ArrivalCard`,
  `SessionLinkScreen`, `DiscoverScreen`). Se anota como siguiente paso.

## Anti-objetivos (sería un fracaso aunque funcione)

- Que cambie una sola palabra en pantalla, en cualquier estado.
- Pruebas que solo repiten la implementación en vez de fijar las frases que ve la persona.

## Restricciones

- Solo `src/`. No se tocan `supabase/`, migraciones, `.env` ni dependencias.
- Se comprueba con `npm run verify` y abriendo una sesión sin cuenta en el navegador local.
- Las fechas siguen en hora de Costa Rica sea cual sea la del equipo, y las pruebas lo fijan.

## Enfoques considerados

1. **`src/features/detail/format.ts`, junto a la pantalla** (elegido). Es el patrón de Descubrir,
   y estas reglas solo las usa esta pantalla.
2. **`src/lib/sessionDetail.ts`.** `lib/` guarda lo que comparten varias pantallas. Estas
   funciones no se comparten, así que ahí quedarían fuera de lugar.
3. **Componentes más chicos (encabezado, cupo, barra inferior) sin sacar la lógica.** Achica el
   archivo pero deja la lógica igual de difícil de probar, porque las pantallas no tienen pruebas
   (`vitest.config.ts`).

## Qué sale de la pantalla

- **Cuándo:** «Mar 10 nov · 18:00 a 19:00» y «Dura 60 min.», en hora de Costa Rica.
- **Nivel:** la etiqueta de dificultad si la hay; si no, el nivel pedido; si no, «Todos los niveles».
- **Cupo:** lugares que quedan, si está llena, y la línea bajo la barra («Sin cupo · la barra se
  llena a las 25 personas» o «Cupo de 12»).
- **Botón principal:** la etiqueta, la pista para lectores de pantalla y la nota debajo, según el
  estado: sin cuenta, ocupado, voy, en espera, serie solo completa, llena o con lugar.
- **Avatares:** el color por posición, y las iniciales.

## Decisión mía, para que la revises: las iniciales

Ya existe `initials()` en `src/lib/profile.ts`, pero no hace lo mismo que la copia de esta
pantalla:

- **La de la pantalla** toma las dos primeras palabras: «Ana María de la Cruz» da «AM».
- **La de `lib/profile`** toma la primera y la última: da «AC», y devuelve «·» si el nombre está
  vacío.

Usar la de `lib/profile` cambiaría lo que se ve, y eso choca con el primer anti-objetivo. Así que
la copia de la pantalla pasa tal cual a `format.ts` con el nombre `detailInitials`, y queda anotado
que conviene unificarlas cuando Ale decida cuál es la correcta.

## Lo que queda a quien lo construya

- Los nombres exactos de las funciones y de sus parámetros.
- Cómo agrupar el estado del botón: un objeto con `signedIn`, `busy`, `going`, `waiting`,
  `wholeOnly`, `full` y `left`.
