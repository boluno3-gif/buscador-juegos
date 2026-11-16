import { useParams } from "react-router";
import { useDatos } from "../api";
import ConDatos from "../componentes/ConDatos";
import CreditoRawg from "../componentes/CreditoRawg";
import Precios from "../componentes/Precios";
import { decimal, fecha, imagenPequena } from "../formato";
import type { DetalleJuego, FichaJuego } from "../tipos";
import estilos from "./Ficha.module.css";

// Página /juego/:id: ficha de RAWG y precios de CheapShark en una sola pantalla
export default function Ficha() {
  const { id } = useParams();
  const respuesta = useDatos<DetalleJuego>(`/juegos/${id}`);

  return (
    <ConDatos respuesta={respuesta}>
      {({ ficha, precios, avisos }) => (
        <article>
          {ficha?.imagen && <img className={estilos.portada} src={ficha.imagen} alt="" />}
          <h1>{ficha?.titulo ?? precios?.titulo}</h1>

          <div className={estilos.columnas}>
            <div>{ficha ? <DatosRawg ficha={ficha} /> : <p className="suave">No hay ficha de este juego: solo sus precios.</p>}</div>
            <Precios precios={precios} avisos={avisos} />
          </div>

          {ficha && ficha.capturas.length > 0 && (
            <>
              <h2>Capturas</h2>
              <div className={estilos.capturas}>
                {ficha.capturas.map((captura) => (
                  <a key={captura} href={captura} target="_blank" rel="noopener noreferrer">
                    <img src={imagenPequena(captura)} alt="Captura del juego" loading="lazy" />
                  </a>
                ))}
              </div>
            </>
          )}

          {ficha && <CreditoRawg enlace={ficha.enlaceRawg} />}
        </article>
      )}
    </ConDatos>
  );
}

// Datos principales y descripción del juego
function DatosRawg({ ficha }: { ficha: FichaJuego }) {
  // Solo se muestran las filas que tienen valor
  const datos = [
    ["Salida", ficha.fechaSalida && fecha(ficha.fechaSalida)],
    ["Plataformas", ficha.plataformas.join(", ")],
    ["Géneros", ficha.generos.join(", ")],
    ["Nota RAWG", ficha.nota && `★ ${decimal(ficha.nota)} / 5`],
    ["Metacritic", ficha.notaMetacritic && `${ficha.notaMetacritic} / 100`],
  ].filter(([, valor]) => valor);

  return (
    <>
      <dl className={estilos.datos}>
        {datos.map(([nombre, valor]) => (
          <div key={nombre}>
            <dt>{nombre}</dt>
            <dd>{valor}</dd>
          </div>
        ))}
      </dl>
      {ficha.web && (
        <p>
          <a href={ficha.web} target="_blank" rel="noopener noreferrer">
            Web oficial ↗
          </a>
        </p>
      )}
      <p className={estilos.descripcion}>{ficha.descripcion}</p>
    </>
  );
}
