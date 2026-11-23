import { useEffect, useRef } from "react";
import { useMotorVision } from "./MotorVision";
import { abrirCanal, MS_CUADRO, MS_ESTADO } from "./canalVision";
import { cambiarControles, obtenerControles, lecturaOjos } from "./controlesOjos";

/* ==========================================================
   usePublicarVision — se usa en la pantalla de los ojos (/vision).
   Publica en el canal lo que hace el motor para que la monitorización
   lo muestre. No procesa nada nuevo: solo copia resultados que ya existen.
========================================================== */

const ANCHO_CUADRO = 320;
const ALTO_CUADRO = 240;

export function usePublicarVision() {
  const { estado, error, prediccion, eventos, canvas, claseSinMapear, iniciar, detener } = useMotorVision();

  // Siempre se publica el valor más reciente, sin reiniciar el canal en cada cambio
  const ultimo = useRef({});
  ultimo.current = { estado, error, prediccion, eventos, canvas, claseSinMapear };
  const canalRef = useRef(null);
  const monitorVisto = useRef(0); // última vez que un monitor dijo "hola"

  useEffect(() => {
    const canal = abrirCanal((m) => {
      if (m.tipo === "hola") {
        monitorVisto.current = Date.now();
        canal.enviar("eventos", ultimo.current.eventos); // el monitor recién llegado se pone al día
      } else if (m.tipo === "orden" && m.datos) {
        if (m.datos.accion === "iniciar") iniciar();
        if (m.datos.accion === "detener") detener();
        // controles de los ojos (cambiarControles ignora los valores que no existen)
        if (m.datos.accion === "expresion") cambiarControles({ expresion: m.datos.valor });
        if (m.datos.accion === "forma") cambiarControles({ forma: m.datos.valor });
        if (m.datos.accion === "parpadear") cambiarControles({ parpadear: true });
        if (m.datos.accion === "expresion" || m.datos.accion === "forma" || m.datos.accion === "parpadear") publicarEstado();
      }
    });
    canalRef.current = canal;

    function publicarEstado() {
      const u = ultimo.current;
      canal.enviar("estado", {
        estado: u.estado,
        error: u.error,
        prediccion: u.prediccion,
        claseSinMapear: u.claseSinMapear,
        controles: obtenerControles(),
        lectura: { etiqueta: lecturaOjos.etiqueta, forma: lecturaOjos.forma },
      });
    }

    // Cuadros reducidos de la cámara, solo si hay un monitor mirando
    const reducido = document.createElement("canvas");
    reducido.width = ANCHO_CUADRO;
    reducido.height = ALTO_CUADRO;
    const ctx = reducido.getContext("2d");
    const publicarCuadro = () => {
      const camara = ultimo.current.canvas;
      if (!camara || Date.now() - monitorVisto.current > 6000) return;
      try {
        ctx.drawImage(camara, 0, 0, ANCHO_CUADRO, ALTO_CUADRO);
        canal.enviar("cuadro", { imagen: reducido.toDataURL("image/jpeg", 0.6) });
      } catch (e) {
        /* la cámara todavía no tiene imagen */
      }
    };

    publicarEstado();
    const idEstado = setInterval(publicarEstado, MS_ESTADO);
    const idCuadro = setInterval(publicarCuadro, MS_CUADRO);

    return () => {
      clearInterval(idEstado);
      clearInterval(idCuadro);
      canal.enviar("adios", null);
      canal.cerrar();
      canalRef.current = null;
    };
  }, [iniciar, detener]);

  // Cuando se genera un evento nuevo, se publica la lista al instante
  useEffect(() => {
    if (canalRef.current) canalRef.current.enviar("eventos", eventos);
  }, [eventos]);
}
