import type { ErrorRequestHandler, RequestHandler } from "express";

// Error con código HTTP y mensaje para el usuario (400, 404...)
export class ErrorApi extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

// Una API externa (RAWG, CheapShark) ha fallado: 502 = "el servicio del que dependo ha fallado"
export class ErrorServicioExterno extends ErrorApi {
  constructor(readonly servicio: string, problema: string) {
    super(502, `${servicio} ${problema}`);
  }
}

// Responde a las rutas que no existen
export const rutaNoEncontrada: RequestHandler = (_req, res) => {
  res.status(404).json({ error: "Ruta no encontrada" });
};

// Gestor único de errores: todas las respuestas de error tienen la forma { error: "mensaje" }
export const gestorErrores: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ErrorApi) {
    res.status(error.status).json({ error: error.message });
  } else {
    console.error(error);
    res.status(500).json({ error: "Error interno del servidor" });
  }
};
