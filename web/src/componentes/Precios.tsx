import { dolares, fecha } from "../formato";
import type { PreciosJuego } from "../tipos";
import Avisos from "./Avisos";
import estilos from "./Precios.module.css";

interface Props {
  precios: PreciosJuego | null;
  avisos: string[]; // en la ficha, los avisos siempre son de CheapShark
}

// Ofertas de las tiendas de PC, de la más barata a la más cara
export default function Precios({ precios, avisos }: Props) {
  const ofertas = precios?.ofertas ?? [];

  return (
    <section className={estilos.precios}>
      <h2>Dónde comprarlo (PC)</h2>
      <Avisos avisos={avisos} />
      {avisos.length === 0 && ofertas.length === 0 && <p className="suave">No lo hemos encontrado en tiendas de PC.</p>}

      <ol className={estilos.ofertas}>
        {ofertas.map((oferta) => (
          <li key={oferta.enlace}>
            <span className={estilos.tienda}>{oferta.tienda}</span>
            <span className={estilos.precio}>
              {oferta.descuentoPct > 0 && (
                <>
                  <s>{dolares(oferta.precioNormal)}</s> <span className={estilos.descuento}>-{oferta.descuentoPct}%</span>{" "}
                </>
              )}
              <strong>{dolares(oferta.precio)}</strong>
            </span>
            <a className="boton" href={oferta.enlace} target="_blank" rel="noopener noreferrer">
              Ir a la oferta
            </a>
          </li>
        ))}
      </ol>

      {precios?.minimoHistorico && (
        <p className="suave">
          Precio más bajo de la historia: {dolares(precios.minimoHistorico.precio)} ({fecha(precios.minimoHistorico.fecha)})
        </p>
      )}
      <p className="credito">
        Precios en dólares (USD) de{" "}
        <a href="https://www.cheapshark.com" target="_blank" rel="noopener noreferrer">
          CheapShark
        </a>
      </p>
    </section>
  );
}
