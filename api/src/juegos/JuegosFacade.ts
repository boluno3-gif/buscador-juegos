import type { Cache } from "../cache/Cache.js";
import type { CheapSharkCliente } from "../cheapshark/CheapSharkCliente.js";
import { ErrorApi, ErrorServicioExterno } from "../comun/errores.js";
import type { RawgCliente } from "../rawg/RawgCliente.js";
import type {
  DetalleJuego,
  FichaJuego,
  JuegoEnTiendas,
  JuegoResumen,
  PreciosJuego,
  RespuestaBusqueda,
  ResultadoBusqueda,
} from "./tipos.js";

// Lo que la fachada usa de cada cliente. Así, en los tests se le pueden pasar clientes falsos.
export type FuenteFichas = Pick<RawgCliente, "buscar" | "ficha">;
export type FuentePrecios = Pick<CheapSharkCliente, "buscar" | "buscarPorSteam" | "precios">;

// Cuánto tiempo se guarda cada dato en la caché
const HORA = 60 * 60 * 1000;
const DURACION = {
  busqueda: 24 * HORA,
  ficha: 7 * 24 * HORA,
  emparejado: 7 * 24 * HORA, // qué juego de CheapShark corresponde a cada juego de RAWG
  precios: HORA,
};

// FACHADA: el único punto de entrada para las rutas. Coordina RAWG, CheapShark y la caché,
// junta los datos del mismo juego y convierte los fallos de una API en avisos.
export class JuegosFacade {
  constructor(
    private rawg: FuenteFichas,
    private cheapshark: FuentePrecios,
    private cache: Cache,
  ) {}

  // Busca en RAWG. Si RAWG falla, busca en CheapShark y avisa.
  async buscar(texto: string): Promise<RespuestaBusqueda> {
    const avisos: string[] = [];
    const clave = texto.toLowerCase().replace(/\s+/g, " "); // "Hollow  KNIGHT" = "hollow knight"

    const deRawg = await intentar(avisos, () =>
      this.cache.recordar(`rawg:busqueda:${clave}`, DURACION.busqueda, () => this.rawg.buscar(texto)),
    );
    if (deRawg) return { resultados: deRawg.map(desdeRawg), avisos };

    const deTiendas = await intentar(avisos, () =>
      this.cache.recordar(`cheapshark:busqueda:${clave}`, DURACION.busqueda, () => this.cheapshark.buscar(texto)),
    );
    if (!deTiendas) throw new ErrorApi(502, `No se puede buscar: ${avisos.join(" y ")}`);
    return { resultados: deTiendas.map(desdeTiendas), avisos };
  }

  // id con prefijo: "rawg-9767" (ficha y precios) o "cs-165363" (solo precios)
  async detalle(id: string): Promise<DetalleJuego> {
    const [fuente, numero] = id.split("-");

    if (fuente === "cs") {
      const precios = await this.preciosPorId(numero);
      if (!precios) throw new ErrorApi(404, "Juego no encontrado");
      return { id, ficha: null, precios, avisos: [] };
    }

    // Sin ficha no hay nada que mostrar: si RAWG falla, el error sigue hacia la ruta
    const ficha = await this.cache.recordar(`rawg:ficha:${numero}`, DURACION.ficha, () =>
      this.rawg.ficha(Number(numero)),
    );
    if (!ficha) throw new ErrorApi(404, "Juego no encontrado");

    // Sin precios sí se puede mostrar la ficha: si CheapShark falla, se avisa
    const avisos: string[] = [];
    const precios = await intentar(avisos, () => this.preciosDe(ficha));
    return { id, ficha, precios, avisos };
  }

  // Busca el juego de RAWG en CheapShark y devuelve sus precios (null si no está en ninguna tienda)
  private async preciosDe(ficha: FichaJuego): Promise<PreciosJuego | null> {
    const idCheapShark = await this.cache.recordar(`cheapshark:emparejado:${ficha.idRawg}`, DURACION.emparejado, () =>
      this.emparejar(ficha),
    );
    return idCheapShark ? this.preciosPorId(idCheapShark) : null;
  }

  // Primero por el número de Steam (es seguro); si no, por el título exacto
  private async emparejar(ficha: FichaJuego): Promise<string | null> {
    const porSteam = ficha.steamAppId ? await this.cheapshark.buscarPorSteam(ficha.steamAppId) : null;
    const juego = porSteam ?? (await this.cheapshark.buscar(ficha.titulo, true))[0];
    return juego?.idCheapShark ?? null;
  }

  private preciosPorId(idCheapShark: string): Promise<PreciosJuego | null> {
    return this.cache.recordar(`cheapshark:precios:${idCheapShark}`, DURACION.precios, () =>
      this.cheapshark.precios(idCheapShark),
    );
  }
}

// Ejecuta una petición. Si una API externa falla, apunta el aviso y devuelve null.
// Cualquier otro error (un fallo de nuestro código) sigue su camino.
async function intentar<T>(avisos: string[], peticion: () => Promise<T>): Promise<T | null> {
  try {
    return await peticion();
  } catch (error) {
    if (!(error instanceof ErrorServicioExterno)) throw error;
    avisos.push(error.message);
    return null;
  }
}

// Convierten los juegos de cada API al formato común de los resultados
const desdeRawg = (juego: JuegoResumen): ResultadoBusqueda => ({
  id: `rawg-${juego.idRawg}`,
  titulo: juego.titulo,
  imagen: juego.imagen,
  fechaSalida: juego.fechaSalida,
  nota: juego.nota,
  plataformas: juego.plataformas,
});

const desdeTiendas = (juego: JuegoEnTiendas): ResultadoBusqueda => ({
  id: `cs-${juego.idCheapShark}`,
  titulo: juego.titulo,
  imagen: juego.miniatura,
  fechaSalida: null,
  nota: null,
  plataformas: [],
});
