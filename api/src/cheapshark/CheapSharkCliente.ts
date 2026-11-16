import { z } from "zod";
import { pedirJson } from "../comun/peticionExterna.js";
import type { JuegoEnTiendas, PreciosJuego } from "../juegos/tipos.js";

const URL_API = "https://www.cheapshark.com/api/1.0";
const URL_OFERTA = "https://www.cheapshark.com/redirect?dealID=";

// CheapShark pide que nos identifiquemos; el contacto va en .env para no subirlo a Git
const contacto = process.env.CHEAPSHARK_CONTACTO;
const CABECERAS = { "User-Agent": contacto ? `buscador-juegos/1.0 (${contacto})` : "buscador-juegos/1.0" };

// Forma de las respuestas de CheapShark (solo los campos que usamos). Los precios llegan como texto.
const precio = z.coerce.number();
const esquemaBusqueda = z.array(
  z.object({ gameID: z.string(), external: z.string(), steamAppID: z.string().nullable(), cheapest: precio, thumb: z.string() }),
);
const esquemaJuego = z.object({
  info: z.object({ title: z.string(), steamAppID: z.string().nullable() }),
  cheapestPriceEver: z.object({ price: precio, date: z.number() }).optional(),
  deals: z.array(
    z.object({ storeID: z.string(), dealID: z.string(), price: precio, retailPrice: precio, savings: precio }),
  ),
});
const esquemaTiendas = z.array(z.object({ storeID: z.string(), storeName: z.string() }));

// Solo sabe hablar con CheapShark y devuelve los datos convertidos a nuestros tipos
export class CheapSharkCliente {
  // Nombres de las tiendas por su id. Se piden la primera vez y se guardan en memoria.
  private tiendas?: Map<string, string>;

  // exacto = true: solo los juegos que se llamen exactamente así
  buscar(titulo: string, exacto = false): Promise<JuegoEnTiendas[]> {
    return this.listar({ title: titulo, limit: "20", exact: exacto ? "1" : "0" });
  }

  // Devuelve null si CheapShark no tiene ese juego de Steam
  async buscarPorSteam(steamAppId: string): Promise<JuegoEnTiendas | null> {
    return (await this.listar({ steamAppID: steamAppId }))[0] ?? null;
  }

  // Devuelve null si el juego no existe
  async precios(id: string): Promise<PreciosJuego | null> {
    const [juego, tiendas] = await Promise.all([this.pedir("games", { id }, esquemaJuego), this.nombresTiendas()]);
    if (!juego) return null;

    const historico = juego.cheapestPriceEver;
    return {
      idCheapShark: id,
      titulo: juego.info.title,
      steamAppId: juego.info.steamAppID,
      minimoHistorico: historico ? { precio: historico.price, fecha: fechaDesdeSegundos(historico.date) } : null,
      ofertas: juego.deals
        .map((oferta) => ({
          tienda: tiendas.get(oferta.storeID) ?? `Tienda ${oferta.storeID}`,
          precio: oferta.price,
          precioNormal: oferta.retailPrice,
          descuentoPct: Math.round(oferta.savings),
          enlace: URL_OFERTA + oferta.dealID,
        }))
        .sort((a, b) => a.precio - b.precio),
    };
  }

  private async listar(parametros: Record<string, string>): Promise<JuegoEnTiendas[]> {
    const juegos = (await this.pedir("games", parametros, esquemaBusqueda)) ?? [];
    return juegos.map((juego) => ({
      idCheapShark: juego.gameID,
      titulo: juego.external,
      steamAppId: juego.steamAppID,
      precioMinimo: juego.cheapest,
      miniatura: juego.thumb,
    }));
  }

  private async nombresTiendas(): Promise<Map<string, string>> {
    if (!this.tiendas) {
      const lista = (await this.pedir("stores", {}, esquemaTiendas)) ?? [];
      this.tiendas = new Map(lista.map((tienda) => [tienda.storeID, tienda.storeName]));
    }
    return this.tiendas;
  }

  private pedir<E extends z.ZodType>(ruta: string, parametros: Record<string, string>, esquema: E) {
    return pedirJson("CheapShark", `${URL_API}/${ruta}?${new URLSearchParams(parametros)}`, esquema, CABECERAS);
  }
}

// CheapShark da las fechas en segundos desde 1970; las pasamos a "AAAA-MM-DD"
const fechaDesdeSegundos = (segundos: number) => new Date(segundos * 1000).toISOString().slice(0, 10);
