import { useEffect, useRef } from "react";
import { useMotorVision } from "../motor/MotorVision";

/* ==========================================================
   PruebaMotor — página TEMPORAL para comprobar que el modelo funciona.
   Entrá a  http://localhost:3000/prueba-motor
   Se puede borrar cuando esté lista la interfaz de monitorización.
========================================================== */
function PruebaMotor() {
  const { estado, error, prediccion, eventos, canvas, claseSinMapear, iniciar, detener, config } = useMotorVision();
  const contenedor = useRef(null);

  // Coloca la imagen de la cámara dentro de la página
  useEffect(() => {
    const el = contenedor.current;
    if (!canvas || !el) return undefined;
    el.appendChild(canvas);
    return () => {
      if (el.contains(canvas)) el.removeChild(canvas);
    };
  }, [canvas]);

  return (
    <main className="contenedor" style={{ padding: "48px 24px", display: "grid", gap: 24 }}>
      <h1 className="titulo titulo--md">Prueba del motor de reconocimiento</h1>
      <p>
        Estado: <strong>{estado}</strong>
        {error && (
          <>
            {" "}
            · Error técnico <code>{error.tipo}</code>: {error.mensaje}
          </>
        )}
      </p>

      <div style={{ display: "flex", gap: 12 }}>
        <button type="button" className="boton" onClick={iniciar} disabled={estado === "cargando" || estado === "activo"}>
          Iniciar
        </button>
        <button type="button" className="boton-texto" onClick={detener} style={{ background: "none", border: 0 }}>
          Detener
        </button>
      </div>

      <div ref={contenedor} style={{ maxWidth: 400, borderRadius: 24, overflow: "hidden" }} />

      {prediccion && (
        <section>
          <p>
            Clase ganadora: <strong>{prediccion.clase}</strong> ({prediccion.confianza.toFixed(2)})
            {prediccion.sinDeteccion && " · no hay nada relevante (no es un error)"}
          </p>
          <ul>
            {prediccion.todas.map((p) => (
              <li key={p.clase}>
                {p.clase}: {p.confianza.toFixed(2)}
              </li>
            ))}
          </ul>
        </section>
      )}

      {claseSinMapear && (
        <p style={{ color: "var(--color-saffron-spark)" }}>
          La clase «{claseSinMapear}» no está en EVENTOS_POR_CLASE (src/motor/configuracion.js), por eso no
          genera eventos.
        </p>
      )}

      <section>
        <h2 className="titulo titulo--md">Eventos generados</h2>
        <p style={{ color: "var(--color-ash-gray)", fontSize: 14 }}>
          Filtro: confianza ≥ {config.umbral}, {config.fotogramas} fotogramas seguidos, {config.intervaloMs / 1000} s
          entre eventos iguales. Por ahora solo se generan; todavía no se envían a ningún lado.
        </p>
        {eventos.length === 0 ? (
          <p>Todavía no se generó ninguno.</p>
        ) : (
          <pre style={{ overflowX: "auto", fontSize: 13 }}>{JSON.stringify(eventos, null, 2)}</pre>
        )}
      </section>
    </main>
  );
}

export default PruebaMotor;
