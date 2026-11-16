import { Link, useSearchParams } from "react-router";
import { useDatos } from "../api";
import Avisos from "../componentes/Avisos";
import ConDatos from "../componentes/ConDatos";
import CreditoRawg from "../componentes/CreditoRawg";
import { decimal, imagenPequena } from "../formato";
import type { RespuestaBusqueda } from "../tipos";
import estilos from "./Resultados.module.css";

// Página de inicio: lista de juegos que coinciden con ?buscar=...
export default function Resultados() {
  const [parametros] = useSearchParams();
  const buscar = parametros.get("buscar")?.trim();
  const respuesta = useDatos<RespuestaBusqueda>(buscar ? `/juegos?${new URLSearchParams({ buscar })}` : undefined);

  if (!buscar) {
    return <p className={estilos.bienvenida}>Escribe el nombre de un juego para ver su ficha y dónde está más barato.</p>;
  }

  return (
    <ConDatos respuesta={respuesta}>
      {({ resultados, avisos }) => (
        <>
          <Avisos avisos={avisos} />
          {resultados.length === 0 && <p className="suave">No hay resultados para «{buscar}».</p>}

          <ul className={estilos.rejilla}>
            {resultados.map((juego) => (
              <li key={juego.id}>
                <Link to={`/juego/${juego.id}`} className={estilos.tarjeta}>
                  {juego.imagen ? <img src={imagenPequena(juego.imagen)} alt="" loading="lazy" /> : <div className={estilos.sinImagen}>🎮</div>}
                  <div className={estilos.texto}>
                    <h2>{juego.titulo}</h2>
                    <p className="suave">
                      {[juego.fechaSalida?.slice(0, 4), juego.plataformas.slice(0, 3).join(", ")].filter(Boolean).join(" · ")}
                    </p>
                    {juego.nota && <p className={estilos.nota}>★ {decimal(juego.nota)}</p>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          {resultados.some((juego) => juego.id.startsWith("rawg-")) && <CreditoRawg />}
        </>
      )}
    </ConDatos>
  );
}
