import { useSyncExternalStore } from "react";
import { expresionValida } from "./expresiones";
import { formaValida } from "./formasPupila";

/* ==========================================================
   motor/controlesOjos.js — lo que el operador eligió para los ojos
   Vive en la pantalla de los ojos (/vision). El monitoreo manda órdenes por
   el canal (canalVision.js) y acá se aplican. Se guarda en el navegador para
   que sobreviva a recargar la pantalla de los ojos.
========================================================== */

const CLAVE_ALMACEN = "vision_controles_ojos";

function leer() {
  const inicial = { expresion: "auto", forma: "auto", parpadeos: 0 };
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_ALMACEN) || "null");
    if (guardado) {
      if (expresionValida(guardado.expresion)) inicial.expresion = guardado.expresion;
      if (formaValida(guardado.forma)) inicial.forma = guardado.forma;
    }
  } catch (e) {
    /* sin almacenamiento: se usan los valores por defecto */
  }
  return inicial;
}

let estado = leer();
const oyentes = new Set();

export function obtenerControles() {
  return estado;
}

export function cambiarControles(parcial) {
  const nuevo = { ...estado };
  if (parcial.expresion !== undefined && expresionValida(parcial.expresion)) nuevo.expresion = parcial.expresion;
  if (parcial.forma !== undefined && formaValida(parcial.forma)) nuevo.forma = parcial.forma;
  if (parcial.parpadear) nuevo.parpadeos = estado.parpadeos + 1;
  estado = nuevo;
  try {
    localStorage.setItem(CLAVE_ALMACEN, JSON.stringify({ expresion: nuevo.expresion, forma: nuevo.forma }));
  } catch (e) {
    /* ignorar */
  }
  oyentes.forEach((f) => f());
}

function suscribir(f) {
  oyentes.add(f);
  return () => oyentes.delete(f);
}

export function useControlesOjos() {
  return useSyncExternalStore(suscribir, obtenerControles);
}

/* Lo que los ojos están haciendo AHORA (lo escribe DosOjos; lo lee el publicador).
   Es un objeto común, no estado de React, porque cambia en cada cuadro. */
export const lecturaOjos = { etiqueta: "", forma: "normal" };
