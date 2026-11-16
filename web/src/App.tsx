import { Link, Route, Routes } from "react-router";
import estilos from "./App.module.css";
import Buscador from "./componentes/Buscador";
import Ficha from "./paginas/Ficha";
import Resultados from "./paginas/Resultados";

// Estructura de todas las páginas: cabecera con el buscador y, debajo, la página de la dirección actual
export default function App() {
  return (
    <>
      <header className={estilos.cabecera}>
        <Link to="/" className={estilos.logo}>
          🎮 buscador-juegos
        </Link>
        <Buscador />
      </header>

      <main className={estilos.contenido}>
        <Routes>
          <Route path="/" element={<Resultados />} />
          <Route path="/juego/:id" element={<Ficha />} />
          <Route path="*" element={<p className="error">Página no encontrada</p>} />
        </Routes>
      </main>
    </>
  );
}
