import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Monitoreo.css";
import { useMotorVision } from "../motor/MotorVision";
import { cerrarSesion, usuarioActual } from "../auth/sesion";

/* ==========================================================
   Monitoreo — interfaz técnica del operador  (ruta /admin/monitoreo)
   Usa el MISMO motor que /vision (MotorVision): no se procesa dos veces.
   Es la única pantalla donde se permite ver la imagen de la cámara.

   Qué muestra: cámara, detección en vivo, último evento generado, estado y
   errores técnicos, e historial de eventos DE ESTA SESIÓN (se pierde al
   recargar). El historial guardado en MySQL y el envío de eventos al
   Cerebro todavía no existen.
========================================================== */

const ESTADOS = {
  inactivo: "Apagado",
  cargando: "Cargando",
  activo: "Activo",
  detenido: "Detenido",
  error: "Con error",
};

const hora = (fecha) => (fecha instanceof Date ? fecha : new Date(fecha)).toLocaleTimeString("es-AR", { hour12: false });

/* "2026-11-04T20:15:00-03:00" → "20:15:00" */
const horaDeISO = (iso) => (iso && iso.length >= 19 ? iso.slice(11, 19) : "—");

function Monitoreo() {
  const { estado, error, prediccion, eventos, canvas, claseSinMapear, iniciar, detener, config } = useMotorVision();
  const navigate = useNavigate();
  const marcoCamara = useRef(null);

  // La cámara se apaga al salir de la pantalla (no se enciende sola al entrar)
  useEffect(() => () => detener(), [detener]);

  // Coloca la imagen de la cámara del motor dentro del panel
  useEffect(() => {
    const el = marcoCamara.current;
    if (!canvas || !el) return undefined;
    el.appendChild(canvas);
    return () => {
      if (el.contains(canvas)) el.removeChild(canvas);
    };
  }, [canvas]);

  // Registro de estado y errores técnicos (de esta sesión)
  const [registro, setRegistro] = useState([]);
  const agregarRegistro = (texto, esError = false) =>
    setRegistro((lista) => (lista[0] && lista[0].texto === texto ? lista : [{ hora: hora(new Date()), texto, esError }, ...lista].slice(0, 30)));

  useEffect(() => {
    agregarRegistro(`Motor: ${ESTADOS[estado] || estado}`);
  }, [estado]);

  useEffect(() => {
    if (error) agregarRegistro(`${error.tipo}: ${error.mensaje}`, true);
  }, [error]);

  function salir() {
    detener();
    cerrarSesion();
    navigate("/admin/login", { replace: true });
  }

  const activo = estado === "activo";
  const ocupado = estado === "cargando";
  const ultimo = eventos[0];
  const porClase = prediccion ? prediccion.todas : [];

  const camaraTexto = activo ? "En uso" : estado === "error" && error && error.tipo.includes("camara") ? "Con error" : "Apagada";
  const modeloTexto = activo ? "Cargado" : error && error.tipo === "modelo_no_carga" ? "No carga" : ocupado ? "Cargando" : "—";

  return (
    <div className="monitor">
      {/* ===== Encabezado ===== */}
      <header className="monitor__cabecera">
        <div className="monitor__marca">
          <span className="monitor__titulo">Sistema de Visión</span>
          <span className="rotulo">Monitorización</span>
        </div>

        <ul className="monitor__estado" aria-label="Estado general">
          <li>
            <span className={`punto punto--${estado}`} aria-hidden="true" /> Motor <strong>{ESTADOS[estado]}</strong>
          </li>
          <li>
            Cámara <strong>{camaraTexto}</strong>
          </li>
          <li>
            Modelo <strong>{modeloTexto}</strong>
          </li>
        </ul>

        <nav className="monitor__acciones">
          <Link className="boton-texto" to="/vision">
            Ver interfaz de personas <span className="flecha">→</span>
          </Link>
          <button type="button" className="boton-texto monitor__salir" onClick={salir}>
            Cerrar sesión{usuarioActual() ? ` (${usuarioActual()})` : ""}
          </button>
        </nav>
      </header>

      <main className="monitor__grilla">
        {/* ===== Cámara ===== */}
        <section className="bloque bloque--camara" aria-labelledby="t-camara">
          <div className="bloque__cabecera">
            <h2 id="t-camara" className="rotulo">
              Cámara
            </h2>
            {activo || ocupado ? (
              <button type="button" className="boton-texto" onClick={detener}>
                Detener
              </button>
            ) : (
              <button type="button" className="boton-texto" onClick={iniciar}>
                {estado === "error" ? "Reintentar" : "Iniciar cámara"}
              </button>
            )}
          </div>
          <div className="camara__marco">
            <div className="camara__imagen" ref={marcoCamara}>
              {!canvas && (
                <p className="camara__vacia">
                  {ocupado ? "Iniciando cámara y modelo…" : estado === "error" ? "Sin imagen (ver estado)" : "Cámara apagada"}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* ===== Detección en vivo ===== */}
        <section className="bloque" aria-labelledby="t-deteccion">
          <h2 id="t-deteccion" className="rotulo">
            Detección en vivo
          </h2>
          {prediccion ? (
            <>
              <p className="deteccion__clase">
                {prediccion.clase}
                <span className="deteccion__valor">{(prediccion.confianza * 100).toFixed(1)} %</span>
              </p>
              <p className="bloque__nota">
                {prediccion.sinDeteccion
                  ? "Clase de «nada relevante»: no es un error, no se detectó ningún objeto de interés."
                  : prediccion.confianza >= config.umbral
                    ? "Supera el umbral. Genera evento si se sostiene."
                    : "Por debajo del umbral: no genera evento."}
              </p>
              <ul className="barras">
                {porClase.map((c) => (
                  <li key={c.clase} className={c.clase === prediccion.clase ? "barras__fila barras__fila--ganadora" : "barras__fila"}>
                    <span className="barras__nombre">{c.clase}</span>
                    <span className="barras__pista">
                      <span className="barras__relleno" style={{ width: `${Math.round(c.confianza * 100)}%` }} />
                      <span className="barras__umbral" style={{ left: `${config.umbral * 100}%` }} aria-hidden="true" />
                    </span>
                    <span className="barras__porcentaje">{(c.confianza * 100).toFixed(1)}%</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="bloque__vacio">
              {estado === "error"
                ? "Hay un error técnico: no se está analizando nada (ver «Estado y errores»)."
                : activo
                  ? "Esperando la primera predicción…"
                  : "Iniciá la cámara para ver las detecciones."}
            </p>
          )}
          <p className="bloque__nota bloque__nota--pie">
            La confianza es lo que informa el modelo; no es una medida de precisión comprobada. La marca vertical de cada barra es el umbral
            ({Math.round(config.umbral * 100)} %).
          </p>
        </section>

        {/* ===== Último evento ===== */}
        <section className="bloque" aria-labelledby="t-evento">
          <h2 id="t-evento" className="rotulo">
            Último evento generado
          </h2>
          {ultimo ? (
            <>
              <pre className="evento__json" tabIndex={0}>
                {JSON.stringify(ultimo.contrato, null, 2)}
              </pre>
              <p className="bloque__nota">
                Estado: <strong>{ultimo.estado}</strong>. Todavía no se registra en la base de datos ni se envía al Cerebro. Contrato provisional v
                {ultimo.contrato.version}.
              </p>
            </>
          ) : (
            <p className="bloque__vacio">
              Todavía no se generó ninguno. Se genera cuando la misma clase supera {Math.round(config.umbral * 100)} % durante{" "}
              {config.fotogramas} predicciones seguidas.
            </p>
          )}
          <dl className="parametros">
            <div>
              <dt>Umbral</dt>
              <dd>{config.umbral}</dd>
            </div>
            <div>
              <dt>Seguidas</dt>
              <dd>{config.fotogramas}</dd>
            </div>
            <div>
              <dt>Entre iguales</dt>
              <dd>{config.intervaloMs / 1000} s</dd>
            </div>
            <div>
              <dt>Pred./s</dt>
              <dd>{config.prediccionesPorSegundo}</dd>
            </div>
          </dl>
        </section>

        {/* ===== Historial de la sesión ===== */}
        <section className="bloque bloque--historial" aria-labelledby="t-historial">
          <div className="bloque__cabecera">
            <h2 id="t-historial" className="rotulo">
              Historial de eventos
            </h2>
            <span className="bloque__nota">Solo de esta sesión · se pierde al recargar. El historial guardado llega con el backend.</span>
          </div>
          <div className="tabla__marco">
            {eventos.length === 0 ? (
              <p className="bloque__vacio">Sin eventos todavía.</p>
            ) : (
              <table className="tabla">
                <thead>
                  <tr>
                    <th scope="col">Hora</th>
                    <th scope="col">Id</th>
                    <th scope="col">Evento</th>
                    <th scope="col">Objeto</th>
                    <th scope="col">Confianza</th>
                    <th scope="col">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {eventos.map((e) => (
                    <tr key={e.contrato.id}>
                      <td>{horaDeISO(e.contrato.fecha)}</td>
                      <td>{e.contrato.id}</td>
                      <td>{e.contrato.evento}</td>
                      <td>{e.contrato.objeto}</td>
                      <td>{(e.contrato.confianza * 100).toFixed(0)} %</td>
                      <td>{e.estado}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        {/* ===== Estado y errores técnicos ===== */}
        <section className="bloque bloque--registro" aria-labelledby="t-registro">
          <h2 id="t-registro" className="rotulo">
            Estado y errores
          </h2>
          {estado === "error" && error && (
            <p className="registro__error" role="alert">
              Error actual: <strong>{error.tipo}</strong>
            </p>
          )}
          {claseSinMapear && (
            <p className="registro__aviso">
              La clase «{claseSinMapear}» no está en EVENTOS_POR_CLASE (src/motor/configuracion.js): no genera eventos.
            </p>
          )}
          <ul className="registro" tabIndex={0} aria-label="Registro de estado">
            {registro.map((r, i) => (
              <li key={`${r.hora}-${i}`} className={r.esError ? "registro__item registro__item--error" : "registro__item"}>
                <span>{r.hora}</span> {r.texto}
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}

export default Monitoreo;
