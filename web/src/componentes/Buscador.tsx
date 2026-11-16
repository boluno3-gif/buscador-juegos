import type { FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router";
import estilos from "./Buscador.module.css";

// Caja de búsqueda de la cabecera. Al buscar, lleva a /?buscar=texto (así Atrás funciona).
export default function Buscador() {
  const [parametros] = useSearchParams();
  const navegar = useNavigate();
  const buscado = parametros.get("buscar") ?? "";

  function buscar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const texto = new FormData(evento.currentTarget).get("buscar")?.toString().trim();
    if (texto) navegar(`/?${new URLSearchParams({ buscar: texto })}`);
  }

  return (
    <form role="search" className={estilos.buscador} onSubmit={buscar}>
      {/* key: si cambia la búsqueda de la URL (p. ej. con Atrás), la caja se rellena con ella */}
      <input
        key={buscado}
        name="buscar"
        type="search"
        defaultValue={buscado}
        placeholder="Busca un juego…"
        aria-label="Nombre del juego"
      />
      <button>Buscar</button>
    </form>
  );
}
