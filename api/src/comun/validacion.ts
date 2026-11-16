import { z } from "zod";
import { ErrorApi } from "./errores.js";

// Mensajes de Zod en español
z.config(z.locales.es());

// Comprueba los datos con un esquema de Zod; si no son válidos, lanza un error 400
export function validar<E extends z.ZodType>(esquema: E, datos: unknown): z.output<E> {
  const resultado = esquema.safeParse(datos);
  if (!resultado.success) {
    const mensaje = resultado.error.issues
      .map(({ path, message }) => (path.length ? `${path.join(".")}: ${message}` : message))
      .join("; ");
    throw new ErrorApi(400, mensaje);
  }
  return resultado.data;
}
