/* ==========================================================
   motor/filtroEventos.js
   Decide cuándo una predicción se convierte en EVENTO. Es una función
   pura (no depende de React ni de la cámara), por eso se puede probar sola.

   Reglas (informe, valores provisionales):
     1. La clase ganadora debe superar el umbral de confianza.
     2. Tiene que ser la MISMA clase durante `fotogramas` predicciones seguidas.
     3. Entre dos eventos iguales deben pasar al menos `intervaloMs`.
   Si la clase cambia o la confianza baja del umbral, la cuenta vuelve a cero.
========================================================== */

export function crearFiltro(config) {
  let claseActual = null; // clase que se está sosteniendo
  let racha = 0; // cuántas predicciones seguidas lleva
  const ultimoEvento = {}; // clave → momento del último evento emitido

  return {
    /* `clave`: identificador de la clase ganadora, o null si no hay nada relevante.
       `ahora`: momento actual en milisegundos.
       Devuelve { clave, racha } si hay que generar un evento; si no, null. */
    procesar(clave, confianza, ahora) {
      if (!clave || confianza < config.umbral) {
        claseActual = null;
        racha = 0;
        return null;
      }
      if (clave !== claseActual) {
        claseActual = clave;
        racha = 0;
      }
      racha += 1;
      if (racha < config.fotogramas) return null;
      const anterior = ultimoEvento[clave];
      if (anterior !== undefined && ahora - anterior < config.intervaloMs) return null;
      ultimoEvento[clave] = ahora;
      return { clave, racha };
    },

    reiniciar() {
      claseActual = null;
      racha = 0;
    },
  };
}
