import { z } from "zod";
import { ErrorServicioExterno } from "../comun/errores.js";
import { pedirJson } from "../comun/peticionExterna.js";
import type { FichaJuego, JuegoResumen } from "../juegos/tipos.js";

const URL_API = "https://api.rawg.io/api";
const URL_WEB = "https://rawg.io/games/";

// Forma de las respuestas de RAWG (solo los campos que usamos)
const conNombre = z.array(z.object({ name: z.string() }));
const esquemaResumen = z.object({
  id: z.number(),
  slug: z.string(),
  name: z.string(),
  released: z.string().nullable(),
  background_image: z.string().nullable(),
  rating: z.number(),
  platforms: z.array(z.object({ platform: z.object({ name: z.string() }) })).nullable(),
});
const esquemaBusqueda = z.object({ results: z.array(esquemaResumen) });
const esquemaFicha = esquemaResumen.extend({
  description_raw: z.string(),
  metacritic: z.number().nullable(),
  genres: conNombre,
  website: z.string(),
});
const esquemaCapturas = z.object({ results: z.array(z.object({ image: z.string() })) });

// Solo sabe hablar con RAWG y devuelve los datos convertidos a nuestros tipos
export class RawgCliente {
  async buscar(titulo: string): Promise<JuegoResumen[]> {
    const respuesta = await this.pedir("games", { search: titulo, page_size: "20" }, esquemaBusqueda);
    return (respuesta?.results ?? []).map(aResumen);
  }

  // Ficha y capturas se piden a la vez. Devuelve null si el juego no existe.
  async ficha(id: number): Promise<FichaJuego | null> {
    const [juego, capturas] = await Promise.all([
      this.pedir(`games/${id}`, {}, esquemaFicha),
      this.pedir(`games/${id}/screenshots`, {}, esquemaCapturas),
    ]);
    if (!juego) return null;

    return {
      ...aResumen(juego),
      descripcion: juego.description_raw,
      notaMetacritic: juego.metacritic,
      generos: juego.genres.map((genero) => genero.name),
      web: juego.website || null,
      capturas: capturas?.results.map((captura) => captura.image) ?? [],
    };
  }

  private pedir<E extends z.ZodType>(ruta: string, parametros: Record<string, string>, esquema: E) {
    // Se lee aquí (y no al cargar el archivo) para que el aviso salga en cada petición mientras falte
    const clave = process.env.RAWG_API_KEY;
    if (!clave) throw new ErrorServicioExterno("RAWG", "no tiene clave: pon RAWG_API_KEY en api/.env");
    return pedirJson("RAWG", `${URL_API}/${ruta}?${new URLSearchParams({ ...parametros, key: clave })}`, esquema);
  }
}

// Convierte un juego de RAWG a nuestro tipo. RAWG pone nota 0 cuando nadie lo ha valorado.
function aResumen(juego: z.output<typeof esquemaResumen>): JuegoResumen {
  return {
    idRawg: juego.id,
    titulo: juego.name,
    fechaSalida: juego.released,
    imagen: juego.background_image,
    nota: juego.rating || null,
    plataformas: (juego.platforms ?? []).map(({ platform }) => platform.name),
    enlaceRawg: URL_WEB + juego.slug,
  };
}
