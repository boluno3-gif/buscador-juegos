// La web usa los mismos tipos que devuelve la API (un solo sitio donde están definidos).
// "import type" solo trae los tipos: no se mete código de la API en la web.
export type {
  DetalleJuego,
  FichaJuego,
  PreciosJuego,
  RespuestaBusqueda,
  ResultadoBusqueda,
} from "../../api/src/juegos/tipos";
