// Tipos propios de la aplicación. Los clientes convierten los datos de cada API a estos tipos,
// así el resto del código no depende de cómo nombra las cosas RAWG o CheapShark.

// ---- RAWG (ficha del juego) ----

// Un juego encontrado al buscar en RAWG
export interface JuegoResumen {
  idRawg: number;
  titulo: string;
  fechaSalida: string | null; // "AAAA-MM-DD"
  imagen: string | null;
  nota: number | null; // de 0 a 5, según los usuarios de RAWG
  plataformas: string[];
  enlaceRawg: string; // RAWG pide enlazar a su web donde se muestren sus datos
}

// La ficha completa de un juego
export interface FichaJuego extends JuegoResumen {
  descripcion: string; // texto plano (suele estar en inglés)
  notaMetacritic: number | null; // de 0 a 100
  generos: string[];
  web: string | null;
  capturas: string[];
  steamAppId: string | null; // para encontrar el mismo juego en CheapShark
}

// ---- CheapShark (precios) ----
// Precios en dólares (USD), que es la moneda que usa CheapShark

// Un juego encontrado al buscar en las tiendas
export interface JuegoEnTiendas {
  idCheapShark: string;
  titulo: string;
  steamAppId: string | null; // nos servirá para emparejarlo con el mismo juego de RAWG
  precioMinimo: number;
  miniatura: string;
}

// Una oferta de una tienda concreta
export interface Oferta {
  tienda: string;
  precio: number;
  precioNormal: number;
  descuentoPct: number;
  enlace: string; // enlace de CheapShark que lleva a la oferta
}

// Todas las ofertas de un juego, de la más barata a la más cara
export interface PreciosJuego {
  idCheapShark: string;
  titulo: string;
  steamAppId: string | null;
  minimoHistorico: { precio: number; fecha: string } | null;
  ofertas: Oferta[];
}

// ---- Lo que devuelve JuegosFacade (lo que recibirá la web) ----

// Un resultado de búsqueda. El id lleva delante de dónde viene: "rawg-9767" o "cs-165363"
export interface ResultadoBusqueda {
  id: string;
  titulo: string;
  imagen: string | null;
  fechaSalida: string | null;
  nota: number | null;
  plataformas: string[];
}

// avisos: qué API ha fallado, si alguna (p. ej. "RAWG no responde")
export interface RespuestaBusqueda {
  resultados: ResultadoBusqueda[];
  avisos: string[];
}

// La ficha y los precios del juego. Cualquiera de los dos puede faltar:
// ficha = null si el juego viene de CheapShark; precios = null si no se vende en tiendas de PC
export interface DetalleJuego {
  id: string;
  ficha: FichaJuego | null;
  precios: PreciosJuego | null;
  avisos: string[];
}
