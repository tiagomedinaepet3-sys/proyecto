import { useEffect, useRef } from "react";
import { EXPRESIONES, ORDEN_EXPRESIONES } from "../motor/expresiones";
import { FORMAS, ORDEN_FORMAS } from "../motor/formasPupila";

/* ==========================================================
   PanelOjos — panel lateral del monitoreo para controlar los ojos.
   No es modal: la monitorización sigue visible y usable. Se cierra con Esc
   o con el botón. Las elecciones viajan como órdenes por el canal
   (motor/useVisionRemota.js → enviarOrden) y las aplica la pantalla de los ojos.
========================================================== */

/* Dibuja una forma de pupila en miniatura a partir de sus figuras */
function IconoForma({ id }) {
  const prim = FORMAS[id].prim;
  return (
    <svg className="panel__icono" viewBox="-1.1 -1.1 2.2 2.2" aria-hidden="true" focusable="false">
      {prim.map((f, i) => {
        const clase = f.rel ? "rel" : undefined;
        if (f.t === "circ") return <circle key={i} className={clase} cx={f.c[0]} cy={f.c[1]} r={f.r} />;
        if (f.t === "rect") return <rect key={i} className={clase} x={f.x} y={f.y} width={f.w} height={f.h} />;
        if (f.t === "lin") return <polyline key={i} points={f.p.map((q) => q.join(",")).join(" ")} />;
        return <polygon key={i} className={clase} points={f.p.map((q) => q.join(",")).join(" ")} />;
      })}
    </svg>
  );
}

function PanelOjos({ abierto, onCerrar, conectado, controles, lectura, enviarOrden }) {
  const panel = useRef(null);

  // Al abrir, el foco pasa al panel; Esc lo cierra
  useEffect(() => {
    if (!abierto) return undefined;
    const previo = document.activeElement;
    if (panel.current) panel.current.focus();
    const alTecla = (e) => {
      if (e.key === "Escape") onCerrar();
    };
    document.addEventListener("keydown", alTecla);
    return () => {
      document.removeEventListener("keydown", alTecla);
      if (previo && previo.focus) previo.focus();
    };
  }, [abierto, onCerrar]);

  if (!abierto) return null;

  const expresion = controles ? controles.expresion : "auto";
  const forma = controles ? controles.forma : "auto";
  const sinConexion = !conectado;

  return (
    <aside className="panel" ref={panel} tabIndex={-1} aria-labelledby="t-panel-ojos">
      <div className="panel__cabecera">
        <h2 id="t-panel-ojos" className="rotulo">
          Controlar los ojos
        </h2>
        <button type="button" className="boton-texto boton-texto--chico" onClick={onCerrar}>
          Cerrar
        </button>
      </div>

      {sinConexion && (
        <p className="registro__aviso" role="status">
          La pantalla de los ojos no está conectada: abrila para controlarla.
        </p>
      )}

      <fieldset className="panel__grupo" disabled={sinConexion}>
        <legend className="panel__titulo">Expresión</legend>
        <div className="panel__opciones">
          <button type="button" className="panel__opcion" aria-pressed={expresion === "auto"} onClick={() => enviarOrden("expresion", "auto")}>
            Automática
          </button>
          {ORDEN_EXPRESIONES.map((id) => (
            <button
              key={id}
              type="button"
              className="panel__opcion"
              aria-pressed={expresion === id}
              title={EXPRESIONES[id].descripcion}
              onClick={() => enviarOrden("expresion", id)}
            >
              {EXPRESIONES[id].nombre}
            </button>
          ))}
        </div>
        <p className="bloque__nota">
          {expresion === "auto"
            ? `Sigue la certeza del modelo. Ahora: ${lectura && lectura.etiqueta ? lectura.etiqueta : "—"}.`
            : EXPRESIONES[expresion] ? EXPRESIONES[expresion].descripcion : ""}
        </p>
      </fieldset>

      <fieldset className="panel__grupo" disabled={sinConexion}>
        <legend className="panel__titulo">Silueta en la pupila</legend>
        <div className="panel__opciones">
          <button type="button" className="panel__opcion" aria-pressed={forma === "auto"} onClick={() => enviarOrden("forma", "auto")}>
            Automática
          </button>
          {ORDEN_FORMAS.map((id) => (
            <button key={id} type="button" className="panel__opcion panel__opcion--forma" aria-pressed={forma === id} onClick={() => enviarOrden("forma", id)}>
              <IconoForma id={id} />
              {FORMAS[id].nombre}
            </button>
          ))}
        </div>
        <p className="bloque__nota">
          {forma === "auto"
            ? "Aparece la silueta de lo que ve, solo cuando la certeza supera el umbral."
            : FORMAS[forma] ? FORMAS[forma].descripcion : ""}
        </p>
      </fieldset>

      <button type="button" className="boton boton--chico" disabled={sinConexion} onClick={() => enviarOrden("parpadear")}>
        Parpadear
      </button>
      <p className="bloque__nota bloque__nota--pie">
        Las expresiones automáticas usan la confianza que informa el modelo, que no es una medida de precisión comprobada.
      </p>
    </aside>
  );
}

export default PanelOjos;
