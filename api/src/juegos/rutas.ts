import { Router } from "express";
import { z } from "zod";
import { validar } from "../comun/validacion.js";
import type { JuegosFacade } from "./JuegosFacade.js";

const FALTA_BUSQUEDA = "escribe el nombre de un juego";
const esquemaBusqueda = z.object({ buscar: z.string(FALTA_BUSQUEDA).trim().min(1, FALTA_BUSQUEDA) });
const esquemaId = z.string().regex(/^(rawg|cs)-\d+$/, "El id debe ser como rawg-9767 o cs-165363");

// Las rutas solo validan lo que llega y llaman a la fachada: no saben nada de RAWG ni de CheapShark
export function rutasJuegos(juegos: JuegosFacade): Router {
  const rutas = Router();

  // GET /juegos?buscar=hollow knight
  rutas.get("/", async (req, res) => {
    const { buscar } = validar(esquemaBusqueda, req.query);
    res.json(await juegos.buscar(buscar));
  });

  // GET /juegos/rawg-9767
  rutas.get("/:id", async (req, res) => {
    res.json(await juegos.detalle(validar(esquemaId, req.params.id)));
  });

  return rutas;
}
