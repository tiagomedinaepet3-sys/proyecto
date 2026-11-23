import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import * as tmImage from "@teachablemachine/image";
import { CONFIG, CLASE_SIN_DETECCION, EVENTOS_POR_CLASE } from "./configuracion";
import { crearFiltro } from "./filtroEventos";

/* ==========================================================
   MotorVision
   Es el ÚNICO lugar donde se usa la cámara y el modelo. Las dos
   interfaces (monitorización y personas) leen sus resultados con
   useMotorVision(), así no se procesa dos veces.

   Qué hace:
     1. Carga el modelo de Teachable Machine.
     2. Pide la cámara.
     3. Predice varias veces por segundo.
     4. Pasa cada predicción por el filtro y, si corresponde, genera un EVENTO.

   Qué NO hace todavía: enviar los eventos al backend / al Cerebro.
   Por ahora solo los genera y los guarda en una lista en memoria.
========================================================== */

const Contexto = createContext(null);

export function useMotorVision() {
  const valor = useContext(Contexto);
  if (!valor) throw new Error("useMotorVision tiene que usarse dentro de <MotorVision>");
  return valor;
}

/* Fecha en formato ISO con la zona horaria local, por ejemplo 2026-11-04T20:15:00-03:00 */
function fechaISOLocal(fecha) {
  const dos = (n) => String(n).padStart(2, "0");
  const minutos = -fecha.getTimezoneOffset();
  const signo = minutos >= 0 ? "+" : "-";
  const abs = Math.abs(minutos);
  return (
    `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}` +
    `T${dos(fecha.getHours())}:${dos(fecha.getMinutes())}:${dos(fecha.getSeconds())}` +
    `${signo}${dos(Math.floor(abs / 60))}:${dos(abs % 60)}`
  );
}

/* Convierte el error del navegador en uno que se entienda.
   Así un problema técnico NO se confunde con "no se reconoció nada". */
function errorDeCamara(e) {
  const nombre = e && e.name;
  if (nombre === "NotAllowedError" || nombre === "SecurityError") {
    return { tipo: "camara_denegada", mensaje: "El navegador no tiene permiso para usar la cámara." };
  }
  if (nombre === "NotFoundError" || nombre === "OverconstrainedError") {
    return { tipo: "sin_camara", mensaje: "No se encontró ninguna cámara disponible." };
  }
  if (nombre === "NotReadableError") {
    return { tipo: "camara_ocupada", mensaje: "La cámara está siendo usada por otra aplicación." };
  }
  return { tipo: "error_camara", mensaje: `No se pudo iniciar la cámara (${nombre || "error desconocido"}).` };
}

export function MotorVision({ children }) {
  // Estado visible para las pantallas
  const [estado, setEstado] = useState("inactivo"); // inactivo | cargando | activo | detenido | error
  const [error, setError] = useState(null); // { tipo, mensaje } cuando estado === "error"
  const [prediccion, setPrediccion] = useState(null); // última predicción
  const [eventos, setEventos] = useState([]); // últimos eventos generados
  const [canvas, setCanvas] = useState(null); // imagen de la cámara (solo para monitorización)
  const [claseSinMapear, setClaseSinMapear] = useState(null);

  // Cosas internas que no necesitan redibujar la pantalla
  const interno = useRef({
    modelo: null,
    camara: null,
    activo: false,
    iniciando: false,
    cancelar: false, // se pidió detener mientras todavía se estaba iniciando
    cuadro: 0,
    ultimaPrediccion: 0,
    prediciendo: false,
    contadorEventos: 0,
    filtro: crearFiltro(CONFIG),
  });

  /* Recibe la salida del modelo y decide qué hacer con ella */
  const procesar = useCallback((salida, ahora) => {
    const r = interno.current;
    const mejor = salida.reduce((a, b) => (b.probability > a.probability ? b : a));
    const clave = mejor.className.trim().toLowerCase();
    const sinDeteccion = clave === CLASE_SIN_DETECCION;

    setPrediccion({
      clase: mejor.className,
      confianza: mejor.probability,
      sinDeteccion,
      todas: salida.map((p) => ({ clase: p.className, confianza: p.probability })),
    });

    if (sinDeteccion) {
      r.filtro.procesar(null, 0, ahora); // reinicia la cuenta
      return;
    }
    const regla = EVENTOS_POR_CLASE[clave];
    if (!regla) {
      r.filtro.procesar(null, 0, ahora);
      setClaseSinMapear(mejor.className); // le avisamos al programador
      return;
    }
    setClaseSinMapear(null);

    const disparo = r.filtro.procesar(clave, mejor.probability, ahora);
    if (!disparo) return;

    r.contadorEventos += 1;
    const contrato = {
      evento: regla.evento,
      origen: "vision",
      destino: "cerebro",
      objeto: regla.objeto,
      confianza: Number(mejor.probability.toFixed(2)),
      posicion: null, // Teachable Machine no informa dónde está el objeto
      fecha: fechaISOLocal(new Date(ahora)),
      id: `vis-${String(r.contadorEventos).padStart(6, "0")}`,
      version: "0.1",
    };
    // "generado": todavía no se registró ni se envió a ningún lado
    setEventos((lista) => [{ contrato, estado: "generado" }, ...lista].slice(0, 50));
  }, []);

  /* Libera la cámara y frena el bucle */
  const liberar = useCallback(() => {
    const r = interno.current;
    r.activo = false;
    cancelAnimationFrame(r.cuadro);
    if (r.camara) {
      try {
        r.camara.stop();
      } catch (e) {
        /* la cámara ya estaba detenida */
      }
      r.camara = null;
    }
    setCanvas(null);
  }, []);

  const fallar = useCallback(
    (e) => {
      liberar();
      setError(e);
      setEstado("error");
      setPrediccion(null);
    },
    [liberar]
  );

  /* Bucle principal: actualiza la imagen y pide predicciones sin pasarse de la frecuencia */
  const bucle = useCallback(
    async (ahora) => {
      const r = interno.current;
      if (!r.activo) return;
      r.camara.update();
      if (!r.prediciendo && ahora - r.ultimaPrediccion >= 1000 / CONFIG.prediccionesPorSegundo) {
        r.ultimaPrediccion = ahora;
        r.prediciendo = true;
        try {
          const salida = await r.modelo.predict(r.camara.canvas);
          if (r.activo) procesar(salida, Date.now());
        } catch (e) {
          r.prediciendo = false;
          fallar({ tipo: "error_prediccion", mensaje: "El modelo falló al analizar la imagen." });
          return;
        }
        r.prediciendo = false;
      }
      if (r.activo) r.cuadro = requestAnimationFrame(bucle);
    },
    [procesar, fallar]
  );

  const iniciar = useCallback(async () => {
    const r = interno.current;
    if (r.activo) return;
    if (r.iniciando) {
      r.cancelar = false; // ya se está iniciando: si habían pedido detener, se arrepintieron
      return;
    }
    r.iniciando = true;
    r.cancelar = false;
    setError(null);
    setEstado("cargando");

    // 1) modelo (se carga una sola vez)
    if (!r.modelo) {
      try {
        r.modelo = await tmImage.load(`${CONFIG.rutaModelo}model.json`, `${CONFIG.rutaModelo}metadata.json`);
      } catch (e) {
        r.iniciando = false;
        fallar({
          tipo: "modelo_no_carga",
          mensaje: "No se pudo cargar el modelo. Revisá que los archivos estén en public/modelo/.",
        });
        return;
      }
    }

    // 2) cámara
    try {
      const camara = new tmImage.Webcam(400, 300, true); // ancho, alto, espejo
      await camara.setup(); // acá el navegador pide el permiso
      await camara.play();
      r.camara = camara;
    } catch (e) {
      r.iniciando = false;
      fallar(errorDeCamara(e));
      return;
    }

    // Si mientras tanto se pidió detener (por ejemplo, se salió de la pantalla),
    // se apaga la cámara que recién se abrió y no se arranca el bucle.
    if (r.cancelar) {
      try {
        r.camara.stop();
      } catch (e) {
        /* ya estaba detenida */
      }
      r.camara = null;
      r.iniciando = false;
      r.cancelar = false;
      setEstado("detenido");
      return;
    }

    // 3) todo listo
    r.activo = true;
    r.iniciando = false;
    r.filtro.reiniciar();
    setCanvas(r.camara.canvas);
    setEstado("activo");
    r.cuadro = requestAnimationFrame(bucle);
  }, [bucle, fallar]);

  const detener = useCallback(() => {
    interno.current.cancelar = interno.current.iniciando;
    liberar();
    setPrediccion(null);
    setEstado("detenido");
  }, [liberar]);

  // Si se cierra la aplicación, se apaga la cámara
  useEffect(() => liberar, [liberar]);

  const valor = useMemo(
    () => ({ estado, error, prediccion, eventos, canvas, claseSinMapear, iniciar, detener, config: CONFIG }),
    [estado, error, prediccion, eventos, canvas, claseSinMapear, iniciar, detener]
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
