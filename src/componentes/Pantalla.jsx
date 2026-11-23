import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Pantalla.css";
import DosOjos from "./DosOjos";
import { useMotorVision } from "../motor/MotorVision";
import { usePublicarVision } from "../motor/usePublicarVision";
import { reducirMovimiento } from "../hooks/animaciones";
import { useControlesOjos } from "../motor/controlesOjos";
import { formaDeClase } from "../motor/configuracionOjos";

/* ==========================================================
   Pantalla — interfaz para las personas  (ruta /vision)
   Solo muestra: los dos ojos, lo que ve el robot, el porcentaje de
   confianza y el botón para volver al inicio. NUNCA se muestra la imagen
   de la cámara; el motor de reconocimiento es el mismo que usará la
   interfaz de monitorización (MotorVision), así no se procesa dos veces.

   Ojo: el porcentaje es la CONFIANZA que informa el modelo, no una medida
   de precisión comprobada.
========================================================== */

const MS_ENTRE_ACTUALIZACIONES = 250; // el número cambia como mucho 4 veces por segundo
const MS_SALIDA = 700; // lo que tardan los ojos en deshacerse antes de volver

/* Errores técnicos, explicados para una persona (no para un programador).
   Un error NO es lo mismo que "no veo nada": acá se dice qué pasó y qué hacer. */
const MENSAJES_ERROR = {
  camara_denegada: ["Necesito la cámara", "Permití el acceso a la cámara en el navegador y probá de nuevo."],
  sin_camara: ["No encuentro ninguna cámara", "Conectá una cámara y probá de nuevo."],
  camara_ocupada: ["La cámara está en uso", "Cerrá la otra aplicación que la usa y probá de nuevo."],
  error_camara: ["No pude abrir la cámara", "Probá de nuevo en un momento."],
  modelo_no_carga: ["No pude cargar mi modelo de visión", "Probá de nuevo en un momento."],
  error_prediccion: ["Tuve un problema al mirar", "Probá de nuevo en un momento."],
};

/* "persona_sonriendo" → "Persona sonriendo" */
function nombreLegible(clase) {
  const texto = String(clase).replace(/_/g, " ").trim();
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function Pantalla() {
  const { estado, error, prediccion, iniciar, detener, config } = useMotorVision();
  usePublicarVision(); // le cuenta a la monitorización qué está pasando (sin duplicar el procesamiento)
  const navigate = useNavigate();

  const cajaOjos = useRef(null); // dónde se dibujan los ojos
  const controles = useControlesOjos(); // lo que eligió el operador desde el monitoreo
  const estadoOjos = useRef({ apertura: 0.4, expresion: "auto", forma: "auto", formaAuto: "normal", certeza: 0, detectado: false, umbral: 0.8, parpadeos: 0, saliendo: false });
  const [saliendo, setSaliendo] = useState(false);
  const temporizador = useRef(0);

  // La cámara se enciende al entrar y se apaga al salir
  useEffect(() => {
    iniciar();
    return () => {
      clearTimeout(temporizador.current);
      detener();
    };
  }, [iniciar, detener]);

  // Lo que se muestra se actualiza con calma (no 10 veces por segundo)
  const [vista, setVista] = useState(null);
  const ultimaActualizacion = useRef(0);
  useEffect(() => {
    if (!prediccion) {
      setVista(null);
      return;
    }
    const ahora = Date.now();
    const cambioClase = !vista || vista.clase !== prediccion.clase;
    if (cambioClase || ahora - ultimaActualizacion.current >= MS_ENTRE_ACTUALIZACIONES) {
      ultimaActualizacion.current = ahora;
      setVista(prediccion);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prediccion]);

  // --- Qué texto mostrar ---
  let rotulo = "Estoy viendo";
  let titulo;
  let detalle = null;
  let porcentaje = null;
  let seguro = false;

  if (estado === "error" && error) {
    const [t, d] = MENSAJES_ERROR[error.tipo] || MENSAJES_ERROR.error_camara;
    rotulo = "Algo no salió bien";
    titulo = t;
    detalle = d;
  } else if (!vista) {
    rotulo = "Un momento";
    titulo = estado === "activo" ? "Mirando…" : "Despertando…";
  } else {
    porcentaje = Math.round(vista.confianza * 100);
    seguro = !vista.sinDeteccion && vista.confianza >= config.umbral;
    if (vista.sinDeteccion) titulo = "No veo nada en particular";
    else if (seguro) titulo = nombreLegible(vista.clase);
    else titulo = `Tal vez ${nombreLegible(vista.clase).toLowerCase()}`;
  }

  // --- Los ojos reaccionan ---
  useEffect(() => {
    estadoOjos.current.apertura = estado === "error" ? 0.12 : estado === "activo" ? 1 : 0.4;
  }, [estado]);

  // Expresión y silueta: dependen de la certeza real del modelo y de lo que eligió el operador
  useEffect(() => {
    const o = estadoOjos.current;
    const certeza = prediccion ? prediccion.confianza : 0;
    const detectado = Boolean(prediccion) && !prediccion.sinDeteccion;
    o.certeza = certeza;
    o.detectado = detectado;
    o.umbral = config.umbral;
    o.formaAuto = detectado && certeza >= config.umbral ? formaDeClase(prediccion.clase) : "normal";
    o.expresion = controles.expresion;
    o.forma = controles.forma;
    o.parpadeos = controles.parpadeos;
  }, [prediccion, controles, config.umbral]);

  // Texto para lectores de pantalla: solo cambia cuando cambia lo que ve
  const [anuncio, setAnuncio] = useState("");
  useEffect(() => {
    setAnuncio(porcentaje === null ? titulo : `${titulo}. Confianza ${porcentaje} por ciento.`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [titulo]);

  // --- Volver al inicio: los ojos se deshacen y recién ahí se cambia de pantalla ---
  function volver(e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    if (saliendo) return;
    if (reducirMovimiento()) {
      navigate("/");
      return;
    }
    estadoOjos.current.saliendo = true;
    setSaliendo(true);
    temporizador.current = setTimeout(() => navigate("/"), MS_SALIDA);
  }

  return (
    <div className={`vista${saliendo ? " vista--saliendo" : ""}`}>
      <DosOjos ancla={cajaOjos} estado={estadoOjos} />

      <main className="vista__contenido">
        <Link className="boton-texto volver" to="/" onClick={volver}>
          <span className="flecha flecha--atras">←</span> Volver al inicio
        </Link>

        <div className="vista__ojos" ref={cajaOjos} aria-hidden="true" />

        <section className="lectura" aria-label="Lo que ve el robot">
          <p className="rotulo">{rotulo}</p>
          <p className="lectura__titulo">{titulo}</p>
          {detalle && <p className="lectura__detalle">{detalle}</p>}
          {porcentaje !== null && (
            <p className="lectura__porcentaje" aria-hidden="true">
              {porcentaje} %
              <span className="lectura__leyenda">de confianza</span>
            </p>
          )}
          {estado === "error" && (
            <button type="button" className="boton" onClick={iniciar}>
              Reintentar
            </button>
          )}
        </section>

        {/* Lectura accesible: se actualiza solo cuando cambia lo que ve */}
        <p className="sr-only" role="status" aria-live="polite">
          {anuncio}
        </p>
      </main>
    </div>
  );
}

export default Pantalla;
