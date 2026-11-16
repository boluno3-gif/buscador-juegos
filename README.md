# buscador-juegos

Web donde escribes el nombre de un videojuego y ves en una sola pantalla su ficha (descripción, plataformas,
géneros, nota y capturas) y dónde está más barato en las tiendas de PC.

Es un proyecto de mis prácticas de DAM para aprender el **patrón de diseño Facade**: la web hace una sola
petición y, por detrás, una fachada junta los datos de dos APIs externas distintas.

## Qué hace

- **Buscador** de juegos por nombre, con una cuadrícula de resultados (portada, año, plataformas y nota).
- **Ficha del juego**: descripción, fecha de salida, plataformas, géneros, nota de RAWG, nota de Metacritic,
  web oficial y capturas.
- **Precios** en las tiendas de PC, de la oferta más barata a la más cara, con el descuento, el enlace a cada
  oferta y el precio más bajo de la historia.
- **Sigue funcionando si una API falla**: si RAWG no responde, la búsqueda muestra los resultados de
  CheapShark; si CheapShark no responde, la ficha se muestra sin precios. En los dos casos sale un aviso.
- **Caché** de las respuestas en SQLite, para no repetir peticiones a las APIs externas.

## De dónde salen los datos

| API | Para qué | Clave |
|---|---|---|
| [RAWG](https://rawg.io/apidocs) | Ficha del juego y capturas | Sí (gratis) |
| [CheapShark](https://apidocs.cheapshark.com) | Precios en tiendas de PC | No |

- Cada pantalla que muestra datos de RAWG enlaza a [rawg.io](https://rawg.io) ("Datos de RAWG"), como pide RAWG.
- Las ofertas usan los enlaces de CheapShark. La API se identifica ante CheapShark con su `User-Agent`, como
  piden, y no descarga su catálogo: solo pregunta por los juegos que se buscan.
- Los precios están en **dólares (USD)**, que es la moneda de CheapShark. Las descripciones de RAWG suelen
  estar en inglés.

## Tecnologías

| Parte | Tecnología |
|---|---|
| API (`api/`) | Node.js 24, Express 5, TypeScript (strict, NodeNext), tsx, Zod |
| Caché | SQLite con `node:sqlite`, que viene con Node |
| Web (`web/`) | React 19, TypeScript, React Router, Vite |
| Tests | `node:test` con `mock.fn`, que vienen con Node |

## El patrón Facade

Una **fachada** es una clase que ofrece una forma sencilla de usar un conjunto de piezas más complicado. Quien
la usa no necesita saber qué hay detrás.

```
                                              ┌──► Cache (SQLite)
 Web ──► rutas de Express ──► JuegosFacade ───┼──► RawgCliente ─────────► API de RAWG
          (solo validan)       (coordina)     └──► CheapSharkCliente ───► API de CheapShark
```

Cada pieza tiene una sola responsabilidad:

| Pieza | Archivo | Qué hace |
|---|---|---|
| Clientes | `api/src/rawg/RawgCliente.ts`, `api/src/cheapshark/CheapSharkCliente.ts` | Cada uno solo sabe hablar con su API. Comprueban la respuesta con Zod y la convierten a los tipos propios del proyecto (`api/src/juegos/tipos.ts`). |
| Fachada | `api/src/juegos/JuegosFacade.ts` | Coordina los clientes, empareja el mismo juego en las dos APIs, usa la caché y convierte los fallos de las APIs en avisos. |
| Rutas | `api/src/juegos/rutas.ts` | Solo validan lo que llega y llaman a la fachada. No saben nada de RAWG ni de CheapShark. |
| Web | `web/` | Solo habla con nuestra API. Nunca con las APIs externas. |

La fachada tiene solo dos métodos públicos:

- **`buscar(texto)`**: busca en RAWG. Si RAWG falla, busca en CheapShark y añade un aviso. Si fallan las dos,
  da un error 502.
- **`detalle(id)`**: pide a RAWG la ficha, las capturas y las tiendas del juego a la vez. Con el número de
  Steam que sale en las tiendas busca el mismo juego en CheapShark; si no hay número de Steam, lo busca por su
  título exacto. Si CheapShark falla, devuelve la ficha sin precios y con un aviso.

Los ids de los juegos llevan delante de dónde vienen: `rawg-9767` (ficha y precios) o `cs-165363` (solo
precios, para los resultados de CheapShark cuando RAWG falla).

**Inyección de dependencias**: la fachada no crea sus clientes ni su caché, sino que los recibe al crearla
(`api/src/app.ts`). Gracias a eso, los tests le pasan clientes falsos y no necesitan internet.

### Caché

Cada dato se guarda según lo rápido que cambia:

| Dato | Tiempo |
|---|---|
| Búsquedas | 1 día |
| Ficha del juego | 7 días |
| Qué juego de CheapShark corresponde a cada juego de RAWG | 7 días |
| Precios | 1 hora |

La caché está en `api/data/cache.db` y no se sube a Git. Si una API falla, no se guarda nada.

## Instalación

Hace falta **Node.js 24** o más nuevo.

```
git clone https://github.com/boluno3-gif/buscador-juegos.git
cd buscador-juegos
cd api && npm install
cd ../web && npm install
```

### Configuración

Copia `api/.env.example` como `api/.env` y rellena:

- `RAWG_API_KEY` (**obligatoria**): la clave de la API de RAWG. Se consigue gratis en
  [rawg.io/apidocs](https://rawg.io/apidocs) con el botón "Get API Key". Es un texto de 32 letras y números;
  no es la contraseña de la cuenta de RAWG.
- `CHEAPSHARK_CONTACTO` (opcional): un correo o la dirección del repositorio, para que CheapShark sepa quién
  hace las peticiones.

El archivo `.env` no se sube a Git. Sin la clave de RAWG la web funciona igual, pero solo con los datos de
CheapShark y con un aviso.

## Arrancar la aplicación

Hacen falta **dos terminales**:

```
# Terminal 1: la API (http://localhost:3000)
cd api
npm run dev

# Terminal 2: la web (http://localhost:5173)
cd web
npm run dev
```

Y abre **http://localhost:5173** en el navegador. La dirección `localhost:3000` es la API: solo devuelve datos
en JSON, no la página. La web reenvía a la API todo lo que empieza por `/api` (proxy de Vite), así que no hay
problemas de CORS.

## Tests

```
cd api
npm test
```

Hay 13 tests de la fachada en `api/test/JuegosFacade.test.ts`. Usan **clientes falsos** hechos con `mock.fn`
de `node:test`, que devuelven datos fijos y cuentan cuántas veces se les llama, y una caché **en memoria**. Así
no se conectan a internet ni tocan la caché real. Comprueban, entre otras cosas:

- que, si RAWG falla, la búsqueda devuelve los resultados de CheapShark con un aviso;
- que, si CheapShark falla, la ficha sale sin precios y con un aviso;
- que un fallo de nuestro propio código no se esconde como si fuera un aviso;
- el emparejado por número de Steam y por título exacto;
- que la segunda vez los datos salen de la caché sin llamar a las APIs.

## Scripts

| Dónde | Comando | Qué hace |
|---|---|---|
| `api/` | `npm run dev` | Arranca la API y la reinicia al guardar cambios |
| `api/` | `npm test` | Ejecuta los tests |
| `api/` | `npm run typecheck` | Revisa los tipos de TypeScript (también los de los tests) |
| `api/` | `npm run build` y `npm start` | Compila a `dist/` y ejecuta la versión compilada |
| `web/` | `npm run dev` | Arranca la web |
| `web/` | `npm run build` | Revisa los tipos y prepara la web para producción |
| `web/` | `npm run lint` | Busca errores habituales con oxlint |

Las peticiones de ejemplo para probar la API a mano están en `api/peticiones/`, para la extensión REST Client de VS Code.

### Rutas de la API

| Ruta | Qué devuelve |
|---|---|
| `GET /salud` | `{ "ok": true }` si la API está encendida |
| `GET /juegos?buscar=hollow knight` | `{ resultados, avisos }` |
| `GET /juegos/rawg-9767` | `{ id, ficha, precios, avisos }` |

Los errores siempre tienen la forma `{ "error": "mensaje" }`: 400 si lo que llega no es válido, 404 si el juego
no existe y 502 si fallan las APIs externas.

## Estructura

```
buscador-juegos/
  api/
    peticiones/        pruebas a mano de la API (.http)
    src/
      app.ts           monta las piezas (clientes, caché y fachada) y las rutas
      index.ts         arranca la API
      rawg/            RawgCliente
      cheapshark/      CheapSharkCliente
      juegos/          JuegosFacade, sus rutas y los tipos propios
      cache/           caché en SQLite
      comun/           errores, validación y peticiones a las APIs externas
    test/              tests de la fachada
  web/
    src/
      paginas/         Resultados (/?buscar=...) y Ficha (/juego/:id)
      componentes/     Buscador, Precios, Avisos, crédito de RAWG…
      api.ts           peticiones a la API y hook useDatos
      tipos.ts         los tipos, importados directamente de la API
```

## Limitaciones conocidas

- Si RAWG no tiene el enlace de Steam de un juego y CheapShark lo llama de otra forma, la ficha sale sin
  precios. Por ejemplo, "Batman: Arkham Asylum" en RAWG frente a "Batman: Arkham Asylum Game of the Year
  Edition" en CheapShark.
- Solo hay precios de tiendas de PC, porque CheapShark no tiene consolas.

## Pendiente

- **Favoritos**: guardar juegos para volver a ellos.
- **Aviso de bajada de precio** de los juegos favoritos.
- Opcional: añadir IGDB como otra fuente de datos.
