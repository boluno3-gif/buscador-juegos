import type { ReactNode } from "react";
import type { Respuesta } from "../api";

interface Props<T> {
  respuesta: Respuesta<T> | undefined; // lo que devuelve useDatos()
  children: (datos: T) => ReactNode; // qué mostrar cuando ya han llegado los datos
}

// Muestra "Cargando…", el error, o el contenido
export default function ConDatos<T>({ respuesta, children }: Props<T>) {
  if (!respuesta) return <p className="suave">Cargando…</p>;
  if ("error" in respuesta) return <p className="error">{respuesta.error}</p>;
  return children(respuesta.datos);
}
