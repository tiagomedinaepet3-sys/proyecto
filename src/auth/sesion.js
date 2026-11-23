/* ==========================================================
   auth/sesion.js — SESIÓN PROVISORIA DEL OPERADOR

   ⚠ NO ES SEGURO. El usuario y la clave están escritos en este archivo, que
   el navegador descarga completo: cualquiera que abra las herramientas del
   desarrollador los puede leer. Sirve solo para probar la interfaz mientras
   no existe el backend.

   Cuando esté el backend PHP + MySQL, solo hay que reemplazar el cuerpo de
   `iniciarSesion` por un fetch a la API de login (por ejemplo
   POST /api/auth/login) y guardar ahí la sesión del servidor. El resto de la
   aplicación usa únicamente las funciones exportadas de este archivo, así
   que no hace falta tocar nada más.
========================================================== */

const CLAVE_ALMACEN = "vision_sesion_operador";

let memoria = null; // respaldo si el navegador no deja usar sessionStorage

// Datos de prueba (provisorios)
const USUARIO_PRUEBA = "operador";
const CLAVE_PRUEBA = "robot2026";

/* Devuelve { ok: true } si las credenciales son correctas. Es async a
   propósito: el login real será una llamada de red. */
export async function iniciarSesion(usuario, clave) {
  await new Promise((resolver) => setTimeout(resolver, 350)); // simula la espera de la red
  if (usuario === USUARIO_PRUEBA && clave === CLAVE_PRUEBA) {
    try {
      sessionStorage.setItem(CLAVE_ALMACEN, JSON.stringify({ usuario, desde: Date.now() }));
    } catch (e) {
      /* sin almacenamiento: la sesión dura hasta recargar la página */
      memoria = { usuario };
    }
    return { ok: true };
  }
  return { ok: false };
}

function leer() {
  try {
    const texto = sessionStorage.getItem(CLAVE_ALMACEN);
    if (texto) return JSON.parse(texto);
  } catch (e) {
    /* ignorar */
  }
  return memoria;
}

/* TEMPORAL: entra sin usuario ni clave (botón «Saltear por ahora» del login).
   Sirve para trabajar en la interfaz mientras no hay backend. BORRAR junto
   con el botón cuando exista el login real. */
export function entrarSinLogin() {
  try {
    sessionStorage.setItem(CLAVE_ALMACEN, JSON.stringify({ usuario: "invitado", desde: Date.now() }));
  } catch (e) {
    memoria = { usuario: "invitado" };
  }
}

export function haySesion() {
  return Boolean(leer());
}

export function usuarioActual() {
  const sesion = leer();
  return sesion ? sesion.usuario : null;
}

export function cerrarSesion() {
  memoria = null;
  try {
    sessionStorage.removeItem(CLAVE_ALMACEN);
  } catch (e) {
    /* ignorar */
  }
}
