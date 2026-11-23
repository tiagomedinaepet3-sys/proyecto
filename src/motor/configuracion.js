/* ==========================================================
   motor/configuracion.js
   Todo lo que se puede ajustar del motor de reconocimiento está acá.
   Los valores del filtro son PROVISIONALES (informe, Etapa 1) y se
   calibran con pruebas.
========================================================== */

export const CONFIG = {
  // Dónde están los archivos del modelo exportado de Teachable Machine
  // (carpeta public/modelo/ con model.json, metadata.json y weights.bin)
  rutaModelo: `${process.env.PUBLIC_URL || ""}/modelo/`,

  // Filtro que decide cuándo un resultado se convierte en evento
  umbral: 0.8, // confianza mínima (0 a 1)
  fotogramas: 5, // predicciones seguidas de la misma clase por encima del umbral
  intervaloMs: 5000, // tiempo mínimo entre dos eventos iguales

  // Cuántas veces por segundo se le pide una predicción al modelo
  prediccionesPorSegundo: 10,
};

/* Tu modelo NO tiene una clase de "no hay nada" (sus clases son solo personas
   y "Mouse"), así que no hay ninguna que marcar como "sin detección".
   Si más adelante entrenás una clase de fondo/vacío, poné acá su nombre
   (ej.: "nada_relevante"). Se compara sin importar mayúsculas ni espacios. */
export const CLASE_SIN_DETECCION = null;

/* TABLA DE CLASES → EVENTOS (clases reales de metadata.json, en minúsculas y sin espacios en los extremos).
   PROVISORIO: todas las personas informan objeto "persona"; el nombre de quien es
   NO viaja en el evento porque el contrato v0.1 no tiene ese campo (hay que acordarlo
   con el grupo del Cerebro). */
const PERSONA = { evento: "PERSONA_DETECTADA", objeto: "persona" };
export const EVENTOS_POR_CLASE = {
  tiago: PERSONA,
  juliana: PERSONA,
  "martin echeverria": PERSONA,
  lautaro: PERSONA,
  leonel: PERSONA,
  benicio: PERSONA,
  felipe: PERSONA,
  emanuel: PERSONA,
  mouse: { evento: "OBJETO_DETECTADO", objeto: "mouse" },
};
