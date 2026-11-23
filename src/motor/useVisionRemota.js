import { useCallback, useEffect, useRef, useState } from "react";
import { abrirCanal, MS_HOLA, MS_SIN_SEÑAL } from "./canalVision";

/* ==========================================================
   useVisionRemota — se usa en la monitorización.
   Recibe lo que publica la pantalla de los ojos (/vision). Esta pantalla
   NO abre ninguna cámara: la imagen es la de quien está frente a los ojos.

   Devuelve:
     canalDisponible  false si el navegador no soporta BroadcastChannel
     conectado        true si la pantalla de los ojos está abierta y publicando
     estado, error, prediccion, claseSinMapear   (los mismos datos que usa /vision)
     eventos          eventos generados
     imagen           último cuadro de la cámara (data URL JPEG) o null
     enviarOrden(accion, valor)   "iniciar" | "detener" | "expresion" | "forma" | "parpadear"
     controles        {expresion, forma} elegidos; lectura {etiqueta, forma} = lo que hacen los ojos ahora
========================================================== */

const VACIO = { estado: "inactivo", error: null, prediccion: null, claseSinMapear: null, controles: null, lectura: null };

export function useVisionRemota() {
  const [canalDisponible, setCanalDisponible] = useState(true);
  const [conectado, setConectado] = useState(false);
  const [datos, setDatos] = useState(VACIO);
  const [eventos, setEventos] = useState([]);
  const [imagen, setImagen] = useState(null);

  const canalRef = useRef(null);
  const ultimaSenal = useRef(0);

  useEffect(() => {
    const canal = abrirCanal((m) => {
      if (m.tipo === "adios") {
        ultimaSenal.current = 0;
        setConectado(false);
        setDatos(VACIO);
        setImagen(null);
        return;
      }
      ultimaSenal.current = Date.now();
      if (m.tipo === "estado") {
        setConectado(true);
        setDatos(m.datos);
      } else if (m.tipo === "eventos") {
        setEventos(Array.isArray(m.datos) ? m.datos : []);
      } else if (m.tipo === "cuadro") {
        setImagen(m.datos.imagen);
      }
    });
    canalRef.current = canal;
    setCanalDisponible(canal.disponible);

    canal.enviar("hola", null);
    const idHola = setInterval(() => canal.enviar("hola", null), MS_HOLA);

    // Si los ojos dejan de publicar, se considera que no hay conexión
    const idVigilante = setInterval(() => {
      if (ultimaSenal.current && Date.now() - ultimaSenal.current > MS_SIN_SEÑAL) {
        ultimaSenal.current = 0;
        setConectado(false);
        setDatos(VACIO);
        setImagen(null);
      }
    }, 1000);

    return () => {
      clearInterval(idHola);
      clearInterval(idVigilante);
      canal.cerrar();
      canalRef.current = null;
    };
  }, []);

  const enviarOrden = useCallback((accion, valor) => {
    if (canalRef.current) canalRef.current.enviar("orden", { accion, valor });
  }, []);

  return { canalDisponible, conectado, ...datos, eventos, imagen, enviarOrden };
}
