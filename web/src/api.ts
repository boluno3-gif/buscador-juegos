import { useEffect, useState } from "react";

// Lo que se sabe de una petición cuando ya ha terminado: o llegaron los datos, o hubo un error
export type Respuesta<T> = { datos: T } | { error: string };

// Pide datos a nuestra API (el proxy de Vite envía /api/... a localhost:3000)
async function pedir<T>(ruta: string): Promise<T> {
  const respuesta = await fetch(`/api${ruta}`);
  const cuerpo = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    // La API siempre responde { error: "mensaje" } cuando algo va mal
    throw new Error(cuerpo?.error ?? "No se ha podido conectar con la API. ¿Está arrancada?");
  }
  return cuerpo as T;
}

// Hook para pedir datos al mostrar una pantalla. Sin ruta no pide nada.
// Devuelve undefined mientras carga, y la respuesta cuando llega.
export function useDatos<T>(ruta?: string): Respuesta<T> | undefined {
  const [resultado, setResultado] = useState<{ ruta: string; respuesta: Respuesta<T> }>();

  useEffect(() => {
    if (!ruta) return;
    let vigente = true; // si la ruta cambia antes de recibir la respuesta, se ignora la vieja
    pedir<T>(ruta).then(
      (datos) => vigente && setResultado({ ruta, respuesta: { datos } }),
      (error: Error) => vigente && setResultado({ ruta, respuesta: { error: error.message } }),
    );
    return () => {
      vigente = false;
    };
  }, [ruta]);

  // Si lo guardado es de otra ruta, la respuesta nueva aún no ha llegado (está cargando)
  return resultado && resultado.ruta === ruta ? resultado.respuesta : undefined;
}
