import type { z } from "zod";
import { ErrorServicioExterno } from "./errores.js";

// Si una API externa tarda más que esto, nos rendimos (así una API lenta no bloquea la búsqueda)
const ESPERA_MAXIMA_MS = 8000;

// Pide un JSON a una API externa y comprueba su forma con un esquema de Zod.
// Devuelve null si la API responde 404 (no existe). Si falla, lanza ErrorServicioExterno.
export async function pedirJson<E extends z.ZodType>(
  servicio: string,
  url: string,
  esquema: E,
  cabeceras: Record<string, string> = {},
): Promise<z.output<E> | null> {
  let respuesta: Response;
  try {
    respuesta = await fetch(url, { headers: cabeceras, signal: AbortSignal.timeout(ESPERA_MAXIMA_MS) });
  } catch {
    throw new ErrorServicioExterno(servicio, "no responde");
  }

  if (respuesta.status === 404) return null;
  if (!respuesta.ok) throw new ErrorServicioExterno(servicio, `ha respondido con el error ${respuesta.status}`);

  const datos = esquema.safeParse(await respuesta.json().catch(() => undefined));
  if (!datos.success) throw new ErrorServicioExterno(servicio, "ha devuelto datos con una forma inesperada");
  return datos.data;
}
