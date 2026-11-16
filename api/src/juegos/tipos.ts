// Tipos propios de la aplicación. Los clientes convierten los datos de cada API a estos tipos,
// así el resto del código no depende de cómo nombra las cosas RAWG o CheapShark.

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
