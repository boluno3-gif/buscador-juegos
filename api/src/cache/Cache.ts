import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

// Caché de las respuestas de las APIs externas, guardada en SQLite.
// Cada dato se guarda como texto JSON junto con el momento en que caduca.
export class Cache {
  private db: DatabaseSync;

  // archivo: ruta del .db, o ":memory:" para una caché que se borra al cerrar (tests)
  constructor(archivo: string) {
    if (archivo !== ":memory:") mkdirSync(dirname(archivo), { recursive: true });
    this.db = new DatabaseSync(archivo);
    this.db.exec(`CREATE TABLE IF NOT EXISTS cache (
      clave  TEXT PRIMARY KEY,
      valor  TEXT NOT NULL,     -- el dato en JSON
      caduca INTEGER NOT NULL   -- milisegundos desde 1970
    )`);
  }

  // Si el dato está guardado y no ha caducado, lo devuelve.
  // Si no, lo pide, lo guarda y lo devuelve. Si pedir() falla, no se guarda nada.
  async recordar<T>(clave: string, duracionMs: number, pedir: () => Promise<T>): Promise<T> {
    const fila = this.db
      .prepare("SELECT valor FROM cache WHERE clave = ? AND caduca > ?")
      .get(clave, Date.now()) as { valor: string } | undefined;
    if (fila) return JSON.parse(fila.valor) as T;

    const valor = await pedir();
    this.db
      .prepare("INSERT OR REPLACE INTO cache (clave, valor, caduca) VALUES (?, ?, ?)")
      .run(clave, JSON.stringify(valor), Date.now() + duracionMs);
    return valor;
  }
}
