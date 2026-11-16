// Cómo se muestran los números, precios y fechas (en español)

const formatoDolares = new Intl.NumberFormat("es-ES", { style: "currency", currency: "USD" });
export const dolares = (cantidad: number) => formatoDolares.format(cantidad);

export const decimal = (numero: number) => numero.toLocaleString("es-ES", { maximumFractionDigits: 1 });

// "2017-02-23" -> "23 de febrero de 2017" (en UTC, para que no cambie el día según la zona horaria)
export const fecha = (iso: string) =>
  new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

// RAWG sirve sus imágenes más pequeñas si se añade /resize/640/-/ a la dirección (pesan ~2,5 veces menos)
export const imagenPequena = (url: string) => url.replace("media.rawg.io/media/", "media.rawg.io/media/resize/640/-/");
