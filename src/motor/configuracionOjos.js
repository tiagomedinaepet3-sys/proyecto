import { EVENTOS_POR_CLASE } from "./configuracion";

/* ==========================================================
   motor/configuracionOjos.js — qué silueta aparece en la pupila (modo automático)
   cuando el modelo ve algo con certeza.

   FORMA_POR_OBJETO: la clave es el "objeto" del evento (ver EVENTOS_POR_CLASE
   en configuracion.js); el valor es el id de una forma de formasPupila.js.
   Lo que no esté acá se muestra como "objeto" (un cubo).
   Cambiá las claves por los objetos reales de tu modelo.
========================================================== */

export const FORMA_POR_OBJETO = {
  persona: "persona",
  qr: "qr",
  movimiento: "movimiento",
  obstaculo: "obstaculo",
};

export const FORMA_POR_DEFECTO = "objeto";

/* A partir del nombre de la clase ganadora del modelo, devuelve el id de forma */
export function formaDeClase(clase) {
  if (!clase) return "normal";
  const clave = String(clase).trim().toLowerCase();
  const regla = EVENTOS_POR_CLASE[clave];
  const objeto = regla ? regla.objeto : clave;
  return FORMA_POR_OBJETO[objeto] || FORMA_POR_DEFECTO;
}
