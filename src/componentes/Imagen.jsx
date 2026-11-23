import { useState } from "react";

/* ==========================================================
   <Imagen />
   Muestra una foto real y, si todavía no existe, un espacio reservado
   que te dice cómo se tiene que llamar el archivo.

   CÓMO PONER TU IMAGEN (sin tocar código):
     1. Guardá la foto en la carpeta  public/imagenes/
     2. Dale EXACTAMENTE el nombre que aparece en el recuadro
        (por ejemplo  prototipo.jpg).
     3. Recargá la página. Listo.

   Si tu archivo es .png (u otro formato), cambiá el nombre en
   Inicio.jsx, donde dice  nombre="prototipo.jpg".
========================================================== */
function Imagen({ nombre, alt, proporcion = "4 / 3", revelar = false, className = "" }) {
  const [falta, setFalta] = useState(false);
  const ruta = `${process.env.PUBLIC_URL || ""}/imagenes/${nombre}`;

  const figura = (
    <figure className={`imagen ${className}`} style={{ aspectRatio: proporcion }}>
      {!falta && (
        <img
          src={ruta}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setFalta(true)}
        />
      )}
      {falta && (
        <div className="imagen__vacia" role="img" aria-label={`Espacio reservado para una imagen: ${alt}`}>
          <strong>Imagen pendiente</strong>
          <code>public/imagenes/{nombre}</code>
        </div>
      )}
    </figure>
  );

  // Con `revelar`, la animación de "cortina" se observa desde un contenedor
  // (el propio <figure> está recortado y el navegador no lo detectaría).
  return revelar ? (
    <div className="imagen-revelar" data-revelar="mascara">
      {figura}
    </div>
  ) : (
    figura
  );
}

export default Imagen;
