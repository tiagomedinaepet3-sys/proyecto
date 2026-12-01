import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Monitoreo.css";
import CampoParticulas from "./CampoParticulas";
import PanelOjos from "./PanelOjos";
import { CONFIG as config } from "../motor/configuracion";
import { useVisionRemota } from "../motor/useVisionRemota";
import { cerrarSesion, usuarioActual } from "../auth/sesion";
import { obtenerRegistrosPHP } from "../servicios/apiVision";

/* ==========================================================
   Monitoreo — interfaz técnica del operador  (ruta /admin/monitoreo)
   NO abre ninguna cámara. Muestra lo que hace la pantalla de los ojos
   (/vision): su cámara, lo que detecta, los eventos y su estado. Así se
   monitorea a quien está frente al robot, no al operador, y no se procesa
   dos veces. La comunicación entre las dos pantallas está en
   motor/canalVision.js (provisoria: dos pestañas del mismo navegador).
   Es la única pantalla donde se permite ver la imagen de la cámara.
========================================================== */

const ESTADOS = {
  inactivo: "Apagado",
  cargando: "Cargando",
  activo: "Activo",
  detenido: "Detenido",
  error: "Con error",
};

const hora = (fecha) => (fecha instanceof Date ? fecha : new Date(fecha)).toLocaleTimeString("es-AR", { hour12: false });

/* "2026-11-04T20:15:00-03:00" → "20:15:00" o "2026-11-30 19:19:32" → "19:19:32" */
const horaDeISO = (iso) => {
  if (!iso || typeof iso !== "string") return "—";
  if (iso.includes("T") && iso.length >= 19) return iso.slice(11, 19);
  if (iso.includes(" ") && iso.length >= 19) return iso.slice(11, 19);
  return "—";
};

function Monitoreo() {
  const { canalDisponible, conectado, estado, error, prediccion, claseSinMapear, eventos, imagen, controles, lectura, enviarOrden } = useVisionRemota();
  const [panelAbierto, setPanelAbierto] = useState(false);
  const [historialBD, setHistorialBD] = useState([]);
  const [errorBD, setErrorBD] = useState(null);
  const navigate = useNavigate();

  // Registro de estado y errores técnicos (de esta sesión)
  const [registro, setRegistro] = useState([]);
  const agregarRegistro = (texto, esError = false) =>
    setRegistro((lista) => (lista[0] && lista[0].texto === texto ? lista : [{ hora: hora(new Date()), texto, esError }, ...lista].slice(0, 30)));

  useEffect(() => {
    agregarRegistro(conectado ? "Pantalla de los ojos: conectada" : "Pantalla de los ojos: sin conexión");
  }, [conectado]);

  useEffect(() => {
    if (conectado) agregarRegistro(`Motor: ${ESTADOS[estado] || estado}`);
  }, [estado, conectado]);

  useEffect(() => {
    if (error) agregarRegistro(`${error.tipo}: ${error.mensaje}`, true);
  }, [error]);

  // Historial persistido en MySQL (tabla `registro` de `mi_app_login`)
  useEffect(() => {
    let montado = true;

    async function cargarHistorial() {
      try {
        const filas = await obtenerRegistrosPHP(30);
        if (montado) {
          setHistorialBD(Array.isArray(filas) ? filas : []);
          setErrorBD(null);
        }
      } catch (e) {
        if (montado) {
          setErrorBD(e.message || "No se pudo consultar la base de datos");
        }
      }
    }

    cargarHistorial();
    const intervalo = setInterval(cargarHistorial, 3000);

    return () => {
      montado = false;
      clearInterval(intervalo);
    };
  }, []);

  function salir() {
    cerrarSesion();
    navigate("/admin/login", { replace: true });
  }

  const activo = estado === "activo";
  const ocupado = estado === "cargando";
  const ultimo = eventos[0];
  const porClase = prediccion ? prediccion.todas : [];

  const iniciar = () => enviarOrden("iniciar");
  const detener = () => enviarOrden("detener");

  const camaraTexto = !conectado ? "—" : activo ? "En uso" : estado === "error" && error && error.tipo.includes("camara") ? "Con error" : "Apagada";
  const modeloTexto = !conectado ? "—" : activo ? "Cargado" : error && error.tipo === "modelo_no_carga" ? "No carga" : ocupado ? "Cargando" : "—";

  return (
    <div className="monitor">
      {/* mismo fondo de triángulos que el resto de la app, más tenue */}
      <CampoParticulas suave />

      {/* ===== Encabezado ===== */}
      <header className="monitor__cabecera">
        <div className="monitor__marca">
          <svg className="monitor__logo" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <polygon points="12,3 22,21 2,21" />
          </svg>
          <div>
            <span className="monitor__titulo">Sistema de Visión</span>
            <span className="rotulo">Monitorización</span>
          </div>
        </div>

        <ul className="monitor__estado" aria-label="Estado general">
          <li className="etiqueta">
            <span className={`punto punto--${conectado ? "activo" : "error"}`} aria-hidden="true" /> Ojos ·{" "}
            {conectado ? "Conectados" : "Sin conexión"}
          </li>
          <li className="etiqueta">
            <span className={`punto punto--${conectado ? estado : "inactivo"}`} aria-hidden="true" /> Motor · {conectado ? ESTADOS[estado] : "—"}
          </li>
          <li className="etiqueta">Cámara · {camaraTexto}</li>
          <li className="etiqueta">Modelo · {modeloTexto}</li>
        </ul>

        <nav className="monitor__acciones">
          <button type="button" className="boton boton--chico" aria-expanded={panelAbierto} onClick={() => setPanelAbierto((v) => !v)}>
            Controlar ojos
          </button>
          {/* se abre en otra pestaña: es la que captura y analiza */}
          <Link className="boton-texto" to="/vision" target="_blank" rel="noopener">
            Abrir pantalla de los ojos <span className="flecha">→</span>
          </Link>
          <button type="button" className="boton-texto monitor__salir" onClick={salir}>
            Cerrar sesión{usuarioActual() ? ` (${usuarioActual()})` : ""}
          </button>
        </nav>
      </header>

      <PanelOjos
        abierto={panelAbierto}
        onCerrar={() => setPanelAbierto(false)}
        conectado={conectado}
        controles={controles}
        lectura={lectura}
        enviarOrden={enviarOrden}
      />

      <main className="monitor__grilla">
        {/* ===== Cámara ===== */}
        <section className="bloque bloque--camara" style={{ "--i": 0 }} aria-labelledby="t-camara">
          <div className="bloque__cabecera">
            <h2 id="t-camara" className="rotulo">
              Cámara
            </h2>
            {conectado &&
              (activo || ocupado ? (
                <button type="button" className="boton-texto boton-texto--chico" onClick={detener}>
                  Detener
                </button>
              ) : (
                <button type="button" className="boton boton--chico" onClick={iniciar}>
                  {estado === "error" ? "Reintentar" : "Iniciar cámara"}
                </button>
              ))}
          </div>
          <div className="camara__marco">
            <div className="camara__imagen">
              {imagen && activo ? (
                <img src={imagen} alt="Cámara de la pantalla de los ojos, en vivo" />
              ) : (
                <p className="camara__vacia">
                  {!canalDisponible
                    ? "Este navegador no permite conectar las pantallas."
                    : !conectado
                      ? "Sin conexión con la pantalla de los ojos"
                      : ocupado
                        ? "Iniciando cámara y modelo…"
                        : estado === "error"
                          ? "Sin imagen (ver estado)"
                          : "Cámara apagada"}
                </p>
              )}
            </div>
          </div>
          <p className="bloque__nota">Es la cámara de la pantalla de los ojos (quien está frente al robot), no la tuya.</p>
        </section>

        {/* ===== Detección en vivo ===== */}
        <section className="bloque" style={{ "--i": 1 }} aria-labelledby="t-deteccion">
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
              {!conectado
                ? "No hay datos: la pantalla de los ojos no está abierta."
                : estado === "error"
                  ? "Hay un error técnico: no se está analizando nada (ver «Estado y errores»)."
                  : activo
                    ? "Esperando la primera predicción…"
                    : "La cámara está apagada: iniciala para ver las detecciones."}
            </p>
          )}
          <p className="bloque__nota bloque__nota--pie">
            La confianza es lo que informa el modelo; no es una medida de precisión comprobada. La marca vertical de cada barra es el umbral
            ({Math.round(config.umbral * 100)} %).
          </p>
        </section>

        {/* ===== Último evento ===== */}
        <section className="bloque" style={{ "--i": 2 }} aria-labelledby="t-evento">
          <h2 id="t-evento" className="rotulo">
            Último evento generado
          </h2>
          {ultimo ? (
            <>
              <pre className="evento__json" tabIndex={0}>
                {JSON.stringify(ultimo.contrato, null, 2)}
              </pre>
              <p className="bloque__nota">
                Estado: <strong>{ultimo.estado}</strong>. Se envía a PHP/MySQL al generarse. Contrato provisional v{ultimo.contrato.version}.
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

        {/* ===== Historial guardado en MySQL ===== */}
        <section className="bloque bloque--historial" style={{ "--i": 3 }} aria-labelledby="t-historial">
          <div className="bloque__cabecera">
            <h2 id="t-historial" className="rotulo">
              Historial de eventos (MySQL)
            </h2>
            <span className="bloque__nota">
              {errorBD ? `Error BD: ${errorBD}` : `Base mi_app_login · tabla registro (${historialBD.length} últimos)`}
            </span>
          </div>
          <div className="tabla__marco">
            {historialBD.length === 0 ? (
              <p className="bloque__vacio">
                {errorBD ? "No se pudo cargar el historial desde XAMPP." : "Sin eventos registrados en la base todavía."}
              </p>
            ) : (
              <table className="tabla">
                <thead>
                  <tr>
                    <th scope="col">ID</th>
                    <th scope="col">Hora</th>
                    <th scope="col">Tipo</th>
                    <th scope="col">Detalle</th>
                    <th scope="col">Envío</th>
                    <th scope="col">Resultado</th>
                  </tr>
                </thead>
                <tbody>
                  {historialBD.map((fila) => (
                    <tr key={fila.ID_registro}>
                      <td>{fila.ID_registro}</td>
                      <td>{horaDeISO(fila.fecha_y_hora)}</td>
                      <td>{fila.tipo_de_evento}</td>
                      <td>{fila.evento_generado}</td>
                      <td>{fila.estado_envio}</td>
                      <td>{fila.resultado_envio}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        {/* ===== Estado y errores técnicos ===== */}
        <section className="bloque bloque--registro" style={{ "--i": 4 }} aria-labelledby="t-registro">
          <h2 id="t-registro" className="rotulo">
            Estado y errores
          </h2>
          {!conectado && (
            <p className="registro__aviso" role="status">
              {canalDisponible ? (
                <>
                  Abrí la pantalla de los ojos en otra pestaña o ventana (botón de arriba). Si queda en segundo plano el navegador la pausa:
                  ponelas en ventanas separadas, una al lado de la otra.
                </>
              ) : (
                "Este navegador no soporta la comunicación entre pestañas."
              )}
            </p>
          )}
          {conectado && estado === "error" && error && (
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
