const CLAVE_SESION = "vision_sesion_admin";
const API_LOGIN = "http://localhost/api-vision/login.php";

export function haySesion() {
  try {
    const raw = sessionStorage.getItem(CLAVE_SESION);
    if (!raw) return false;
    const datos = JSON.parse(raw);
    return Boolean(datos && datos.usuario);
  } catch {
    return false;
  }
}

export function usuarioActual() {
  try {
    const raw = sessionStorage.getItem(CLAVE_SESION);
    if (!raw) return null;
    const datos = JSON.parse(raw);
    return datos && datos.usuario ? datos.usuario : null;
  } catch {
    return null;
  }
}

export async function iniciarSesion(usuario, password) {
  try {
    const res = await fetch(API_LOGIN, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usuario, password }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || "Credenciales inválidas" };
    }

    const correoGuardado = (data.usuario && data.usuario.correo) || usuario;
    sessionStorage.setItem(
      CLAVE_SESION,
      JSON.stringify({
        usuario: correoGuardado,
        id: data.usuario ? data.usuario.id : null,
        modo: "mysql",
      })
    );

    return { ok: true, usuario: correoGuardado };
  } catch {
    return { ok: false, error: "No se pudo conectar con el servidor de autenticación" };
  }
}

export function cerrarSesion() {
  sessionStorage.removeItem(CLAVE_SESION);
}