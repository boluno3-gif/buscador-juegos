import express from "express";
import { join } from "node:path";
import { Cache } from "./cache/Cache.js";
import { CheapSharkCliente } from "./cheapshark/CheapSharkCliente.js";
import { gestorErrores, rutaNoEncontrada } from "./comun/errores.js";
import { JuegosFacade } from "./juegos/JuegosFacade.js";
import { rutasJuegos } from "./juegos/rutas.js";
import { RawgCliente } from "./rawg/RawgCliente.js";

// La aplicación con todas sus rutas, sin arrancarla (así los tests pueden usarla)
export const app = express();

// Se montan las piezas: la fachada recibe los dos clientes y la caché (api/data/cache.db)
const juegos = new JuegosFacade(
  new RawgCliente(),
  new CheapSharkCliente(),
  new Cache(join(import.meta.dirname, "..", "data", "cache.db")),
);

// Ruta de prueba: comprueba que la API está viva
app.get("/salud", (_req, res) => {
  res.json({ ok: true });
});

app.use("/juegos", rutasJuegos(juegos));

// Siempre al final: rutas que no existen y errores
app.use(rutaNoEncontrada);
app.use(gestorErrores);
