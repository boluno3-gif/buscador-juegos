import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";
import { Cache } from "../src/cache/Cache.js";
import { ErrorServicioExterno } from "../src/comun/errores.js";
import { JuegosFacade, type FuenteFichas, type FuentePrecios } from "../src/juegos/JuegosFacade.js";
import type { FichaJuego, JuegoEnTiendas, JuegoResumen, PreciosJuego } from "../src/juegos/tipos.js";

// ---- Datos falsos (con nuestros tipos: la fachada nunca ve los datos de las APIs reales) ----

const resumen: JuegoResumen = {
  idRawg: 9767,
  titulo: "Hollow Knight",
  fechaSalida: "2017-02-23",
  imagen: null,
  nota: 4.4,
  plataformas: ["PC"],
  enlaceRawg: "https://rawg.io/games/hollow-knight",
};
const ficha: FichaJuego = {
  ...resumen,
  descripcion: "Un juego de exploración.",
  notaMetacritic: 88,
  generos: ["Action"],
  web: null,
  capturas: [],
  steamAppId: "367520",
};
const enTiendas: JuegoEnTiendas = {
  idCheapShark: "165363",
  titulo: "Hollow Knight",
  steamAppId: "367520",
  precioMinimo: 14.99,
  miniatura: "miniatura.jpg",
};
const precios: PreciosJuego = {
  idCheapShark: "165363",
  titulo: "Hollow Knight",
  steamAppId: "367520",
  minimoHistorico: null,
  ofertas: [{ tienda: "Steam", precio: 14.99, precioNormal: 14.99, descuentoPct: 0, enlace: "enlace" }],
};

// Imita una API externa que no responde
const caida = (servicio: string) => async () => {
  throw new ErrorServicioExterno(servicio, "no responde");
};

// Fachada con clientes falsos (mock.fn cuenta las llamadas) y una caché en memoria.
// Por defecto todo va bien; cada test cambia solo lo que necesita con mockImplementation.
function preparar() {
  const rawg = {
    buscar: mock.fn<FuenteFichas["buscar"]>(async () => [resumen]),
    ficha: mock.fn<FuenteFichas["ficha"]>(async () => ficha),
  };
  const cheapshark = {
    buscar: mock.fn<FuentePrecios["buscar"]>(async () => [enTiendas]),
    buscarPorSteam: mock.fn<FuentePrecios["buscarPorSteam"]>(async () => enTiendas),
    precios: mock.fn<FuentePrecios["precios"]>(async () => precios),
  };
  return { juegos: new JuegosFacade(rawg, cheapshark, new Cache(":memory:")), rawg, cheapshark };
}

describe("JuegosFacade.buscar", () => {
  it("devuelve los resultados de RAWG sin preguntar a CheapShark", async () => {
    const { juegos, cheapshark } = preparar();

    const respuesta = await juegos.buscar("hollow knight");

    assert.equal(respuesta.resultados[0]?.id, "rawg-9767");
    assert.deepEqual(respuesta.avisos, []);
    assert.equal(cheapshark.buscar.mock.callCount(), 0);
  });

  it("si RAWG falla, devuelve los resultados de CheapShark con un aviso", async () => {
    const { juegos, rawg } = preparar();
    rawg.buscar.mock.mockImplementation(caida("RAWG"));

    const respuesta = await juegos.buscar("hollow knight");

    assert.equal(respuesta.resultados[0]?.id, "cs-165363");
    assert.deepEqual(respuesta.avisos, ["RAWG no responde"]);
  });

  it("si fallan las dos APIs, da un error 502", async () => {
    const { juegos, rawg, cheapshark } = preparar();
    rawg.buscar.mock.mockImplementation(caida("RAWG"));
    cheapshark.buscar.mock.mockImplementation(caida("CheapShark"));

    await assert.rejects(juegos.buscar("hollow knight"), { status: 502 });
  });

  it("un fallo de nuestro código no se convierte en aviso", async () => {
    const { juegos, rawg } = preparar();
    rawg.buscar.mock.mockImplementation(async () => {
      throw new TypeError("fallo de programación");
    });

    await assert.rejects(juegos.buscar("hollow knight"), TypeError);
  });

  it("la misma búsqueda (aunque cambien mayúsculas y espacios) sale de la caché", async () => {
    const { juegos, rawg } = preparar();

    await juegos.buscar("hollow knight");
    await juegos.buscar("Hollow   KNIGHT");

    assert.equal(rawg.buscar.mock.callCount(), 1);
  });
});

describe("JuegosFacade.detalle", () => {
  it("junta la ficha de RAWG con los precios, emparejando por Steam", async () => {
    const { juegos, cheapshark } = preparar();

    const detalle = await juegos.detalle("rawg-9767");

    assert.equal(detalle.ficha?.titulo, "Hollow Knight");
    assert.equal(detalle.precios?.ofertas[0]?.tienda, "Steam");
    assert.deepEqual(detalle.avisos, []);
    assert.deepEqual(cheapshark.buscarPorSteam.mock.calls[0]?.arguments, ["367520"]);
    assert.equal(cheapshark.buscar.mock.callCount(), 0);
  });

  it("sin número de Steam, empareja por título exacto", async () => {
    const { juegos, rawg, cheapshark } = preparar();
    rawg.ficha.mock.mockImplementation(async () => ({ ...ficha, steamAppId: null }));

    const detalle = await juegos.detalle("rawg-9767");

    assert.ok(detalle.precios);
    assert.deepEqual(cheapshark.buscar.mock.calls[0]?.arguments, ["Hollow Knight", true]);
  });

  it("si el juego no está en CheapShark, devuelve la ficha sin precios y sin aviso", async () => {
    const { juegos, cheapshark } = preparar();
    cheapshark.buscarPorSteam.mock.mockImplementation(async () => null);
    cheapshark.buscar.mock.mockImplementation(async () => []);

    const detalle = await juegos.detalle("rawg-9767");

    assert.ok(detalle.ficha);
    assert.equal(detalle.precios, null);
    assert.deepEqual(detalle.avisos, []);
  });

  it("si CheapShark falla, devuelve la ficha con un aviso", async () => {
    const { juegos, cheapshark } = preparar();
    cheapshark.buscarPorSteam.mock.mockImplementation(caida("CheapShark"));

    const detalle = await juegos.detalle("rawg-9767");

    assert.ok(detalle.ficha);
    assert.equal(detalle.precios, null);
    assert.deepEqual(detalle.avisos, ["CheapShark no responde"]);
  });

  it("si RAWG falla, da el error de RAWG (sin ficha no hay nada que mostrar)", async () => {
    const { juegos, rawg } = preparar();
    rawg.ficha.mock.mockImplementation(caida("RAWG"));

    await assert.rejects(juegos.detalle("rawg-9767"), ErrorServicioExterno);
  });

  it("un id de CheapShark devuelve solo los precios, sin preguntar a RAWG", async () => {
    const { juegos, rawg } = preparar();

    const detalle = await juegos.detalle("cs-165363");

    assert.equal(detalle.ficha, null);
    assert.ok(detalle.precios);
    assert.equal(rawg.ficha.mock.callCount(), 0);
  });

  it("un juego que no existe da un error 404", async () => {
    const { juegos, rawg, cheapshark } = preparar();
    rawg.ficha.mock.mockImplementation(async () => null);
    cheapshark.precios.mock.mockImplementation(async () => null);

    await assert.rejects(juegos.detalle("rawg-1"), { status: 404 });
    await assert.rejects(juegos.detalle("cs-1"), { status: 404 });
  });

  it("la segunda vez, ficha y precios salen de la caché", async () => {
    const { juegos, rawg, cheapshark } = preparar();

    await juegos.detalle("rawg-9767");
    await juegos.detalle("rawg-9767");

    assert.equal(rawg.ficha.mock.callCount(), 1);
    assert.equal(cheapshark.buscarPorSteam.mock.callCount(), 1);
    assert.equal(cheapshark.precios.mock.callCount(), 1);
  });
});
