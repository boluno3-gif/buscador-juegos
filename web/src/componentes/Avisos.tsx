// Avisos de la API cuando una fuente ha fallado (p. ej. "RAWG no responde")
export default function Avisos({ avisos }: { avisos: string[] }) {
  if (avisos.length === 0) return null;
  return (
    <div className="aviso" role="status">
      {avisos.map((aviso) => (
        <p key={aviso}>⚠ {aviso}. Puede que falten datos.</p>
      ))}
    </div>
  );
}
