/* ==========================================================
   motor/canalVision.js — comunicación entre la pantalla de los ojos (/vision)
   y la monitorización (/admin/monitoreo).

   Quién hace qué:
     /vision      → abre la cámara, corre el modelo y PUBLICA: estado, resultados,
                    eventos y cuadros de la cámara.
     /monitoreo   → no usa cámara propia: ESCUCHA lo que publica /vision y puede
                    pedirle que inicie o detenga la cámara (órdenes).

   ⚠ PROVISORIO: usa BroadcastChannel, que solo conecta pestañas o ventanas del
   MISMO navegador en la MISMA computadora. No sirve entre dos dispositivos.
   Para eso habrá que reemplazar el cuerpo de `abrirCanal` por llamadas al
   backend (PHP) manteniendo la misma forma: abrirCanal(alRecibir) devuelve
   { disponible, enviar(tipo, datos), cerrar() }. Ni /vision ni la
   monitorización tendrían que cambiar.

   Mensajes (campo `tipo`):
     hola     monitor → ojos     "estoy mirando" (cada 2 s); pide el estado completo
     estado   ojos → monitor     { estado, error, prediccion, claseSinMapear }  (5 por segundo)
     eventos  ojos → monitor     lista de eventos generados (cuando cambia)
     cuadro   ojos → monitor     { imagen } cuadro JPEG reducido (solo si hay un monitor mirando)
     adios    ojos → monitor     la pantalla de los ojos se cerró
     orden    monitor → ojos     { accion: "iniciar" | "detener" }

   Las imágenes de la cámara van SOLO al monitor del operador. Nunca se
   envían al Cerebro: al Cerebro solo llegan los eventos de texto (JSON).
========================================================== */

const NOMBRE_CANAL = "sistema-vision-v1";
const VERSION = 1;

export function abrirCanal(alRecibir) {
  if (typeof BroadcastChannel === "undefined") {
    return { disponible: false, enviar() {}, cerrar() {} };
  }
  const canal = new BroadcastChannel(NOMBRE_CANAL);
  canal.onmessage = (e) => {
    const m = e.data;
    if (m && m.v === VERSION && typeof m.tipo === "string") alRecibir(m);
  };
  return {
    disponible: true,
    enviar(tipo, datos) {
      try {
        canal.postMessage({ v: VERSION, tipo, datos, t: Date.now() });
      } catch (e) {
        /* el canal ya estaba cerrado */
      }
    },
    cerrar() {
      canal.close();
    },
  };
}

// Tiempos (milisegundos)
export const MS_ESTADO = 200; // cada cuánto publican los ojos su estado
export const MS_CUADRO = 250; // cada cuánto publican un cuadro (4 por segundo)
export const MS_HOLA = 2000; // cada cuánto avisa el monitor que está mirando
export const MS_SIN_SEÑAL = 4500; // sin mensajes de los ojos durante este tiempo = sin conexión
