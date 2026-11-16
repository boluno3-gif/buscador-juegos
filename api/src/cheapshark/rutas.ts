import { Router } from "express";
import { ErrorApi } from "../comun/errores.js";
import { esquemaId, esquemaTitulo, validar } from "../comun/validacion.js";
import { CheapSharkCliente } from "./CheapSharkCliente.js";

// RUTAS DE PRUEBA: solo para comprobar que el cliente funciona.
// En el paso 4 se borran y las rutas hablarán solo con JuegosFacade.
const cliente = new CheapSharkCliente();
export const rutasCheapShark = Router();

// GET /cheapshark/buscar?titulo=hollow knight
rutasCheapShark.get("/buscar", async (req, res) => {
  const { titulo } = validar(esquemaTitulo, req.query);
  res.json(await cliente.buscar(titulo));
});

// GET /cheapshark/juegos/165363
rutasCheapShark.get("/juegos/:id", async (req, res) => {
  const precios = await cliente.precios(validar(esquemaId, req.params.id));
  if (!precios) throw new ErrorApi(404, "Juego no encontrado en CheapShark");
  res.json(precios);
});
