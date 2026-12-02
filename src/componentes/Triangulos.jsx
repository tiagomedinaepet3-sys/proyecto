// Triangulos.jsx: dibujo decorativo de tres triángulos. Se ve a la izquierda del login y del registro.
// Antes se dibujaba solo y giraba; ahora queda quieto, con los mismos colores y formas.

// Define el componente (una función de React que devuelve el dibujo).
function Triangulos() {
  // Lo que devuelve la función es lo que se ve en pantalla.
  return (
    // Contenedor del dibujo. aria-hidden="true" le dice al lector de pantalla que lo ignore (es solo decorativo).
    <div className="acceso__marca" aria-hidden="true">
      {/* Lienzo SVG: viewBox define el tamaño interno del dibujo (200 de ancho por 180 de alto). */}
      <svg viewBox="0 0 200 180">
        {/* Triángulo grande (violeta). "points" son las tres esquinas: arriba, abajo-derecha y abajo-izquierda. */}
        <polygon className="acceso__triangulo acceso__triangulo--exterior" points="100,12 188,166 12,166" />
        {/* Triángulo mediano (ámbar). */}
        <polygon className="acceso__triangulo acceso__triangulo--medio" points="100,52 154,146 46,146" />
        {/* Triángulo chico (blanco). */}
        <polygon className="acceso__triangulo acceso__triangulo--interior" points="100,88 124,130 76,130" />
      </svg>
    </div>
  );
}

// Permite usar este componente desde otros archivos con: import Triangulos from "./Triangulos";
export default Triangulos;
