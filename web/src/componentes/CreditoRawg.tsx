// RAWG obliga a citarle con un enlace en cada pantalla donde salgan sus datos
export default function CreditoRawg({ enlace = "https://rawg.io" }: { enlace?: string }) {
  return (
    <p className="credito">
      Datos de{" "}
      <a href={enlace} target="_blank" rel="noopener noreferrer">
        RAWG
      </a>
    </p>
  );
}
