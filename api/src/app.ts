import express from "express";
import { rutasCheapShark } from "./cheapshark/rutas.js";
import { gestorErrores, rutaNoEncontrada } from "./comun/errores.js";

// La aplicación con todas sus rutas, sin arrancarla (así los tests pueden usarla)
export const app = express();

// Ruta de prueba: comprueba que la API está viva
app.get("/salud", (_req, res) => {
  res.json({ ok: true });
});

app.use("/cheapshark", rutasCheapShark);

// Siempre al final: rutas que no existen y errores
app.use(rutaNoEncontrada);
app.use(gestorErrores);
