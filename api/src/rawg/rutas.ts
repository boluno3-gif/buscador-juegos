import { Router } from "express";
import { ErrorApi } from "../comun/errores.js";
import { esquemaId, esquemaTitulo, validar } from "../comun/validacion.js";
import { RawgCliente } from "./RawgCliente.js";

// RUTAS DE PRUEBA: solo para comprobar que el cliente funciona.
// En el paso 4 se borran y las rutas hablarán solo con JuegosFacade.
const cliente = new RawgCliente();
export const rutasRawg = Router();

// GET /rawg/buscar?titulo=hollow knight
rutasRawg.get("/buscar", async (req, res) => {
  const { titulo } = validar(esquemaTitulo, req.query);
  res.json(await cliente.buscar(titulo));
});

// GET /rawg/juegos/9767
rutasRawg.get("/juegos/:id", async (req, res) => {
  const ficha = await cliente.ficha(Number(validar(esquemaId, req.params.id)));
  if (!ficha) throw new ErrorApi(404, "Juego no encontrado en RAWG");
  res.json(ficha);
});
