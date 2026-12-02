// sesion.js: guarda en el navegador quién inició sesión y habla con login.php y registro.php.

// Dirección de la API PHP (la carpeta api-vision que está dentro de htdocs en XAMPP).
const API = "http://localhost/api-vision";

// Nombre con el que se guarda la sesión dentro del navegador (sessionStorage).
const CLAVE_SESION = "vision_sesion_admin";

// Lee la sesión guardada. Devuelve el objeto de la sesión, o null si no hay ninguna.
function leerSesion() {
  // Pide al navegador el texto guardado con esa clave (o null si no existe).
  const texto = sessionStorage.getItem(CLAVE_SESION);
  // Si no había nada guardado, no hay sesión.
  if (texto === null) {
    return null;
  }
  // try/catch: si el texto estuviera dañado, JSON.parse daría error y no queremos que se cuelgue la app.
  try {
    // Convierte el texto guardado de nuevo en un objeto.
    return JSON.parse(texto);
  } catch (error) {
    // Si el texto estaba dañado, se considera que no hay sesión.
    return null;
  }
}

// Responde true si hay una sesión abierta y false si no.
export function haySesion() {
  // Lee la sesión guardada.
  const sesion = leerSesion();
  // Hay sesión solo si existe el objeto y tiene un usuario adentro.
  return sesion !== null && Boolean(sesion.usuario);
}

// Devuelve el correo del usuario que inició sesión (o null si no hay nadie).
export function usuarioActual() {
  // Lee la sesión guardada.
  const sesion = leerSesion();
  // Si hay sesión devuelve su usuario; si no, null.
  return sesion !== null && sesion.usuario ? sesion.usuario : null;
}

// Guarda la sesión en el navegador (función interna, no se exporta).
function guardarSesion(usuario) {
  // sessionStorage solo guarda texto, por eso el objeto se convierte con JSON.stringify.
  sessionStorage.setItem(
    CLAVE_SESION,
    JSON.stringify({
      usuario: usuario.correo, // el correo identifica al usuario en pantalla
      id: usuario.id,          // número de usuario en la base de datos
      nombre: usuario.nombre,  // nombre de la persona
      apellido: usuario.apellido // apellido de la persona
    })
  );
}

// Inicia sesión: envía el correo y la contraseña a login.php.
// Devuelve { ok: true } si salió bien, o { ok: false, error: "motivo" } si no.
export async function iniciarSesion(correo, password) {
  // try/catch: si el servidor está apagado, fetch da error y lo atrapamos para mostrar un mensaje.
  try {
    // Hace la consulta POST a login.php enviando los datos en formato JSON.
    const respuesta = await fetch(API + "/login.php", {
      method: "POST", // tipo de consulta: enviar datos
      headers: { "Content-Type": "application/json" }, // avisa que el contenido es JSON
      body: JSON.stringify({ correo: correo, password: password }) // los datos, convertidos a texto
    });

    // Convierte la respuesta del servidor en un objeto. Si no era JSON, usa un objeto vacío.
    const datos = await respuesta.json().catch(() => ({}));

    // Si el servidor dijo que no (código de error o ok distinto de true), devolvemos el motivo.
    if (!respuesta.ok || !datos.ok) {
      return { ok: false, error: datos.error || "Credenciales inválidas" };
    }

    // Todo salió bien: guarda la sesión en el navegador.
    guardarSesion(datos.usuario);
    // Avisa a quien llamó que el inicio de sesión funcionó.
    return { ok: true };
  } catch (error) {
    // No se pudo ni llegar al servidor (XAMPP apagado, sin red, etc.).
    return { ok: false, error: "No se pudo conectar con el servidor de autenticación" };
  }
}

// Registra un usuario nuevo: envía los datos del formulario a registro.php.
// Devuelve { ok: true } si salió bien, o { ok: false, campo: "dni", error: "motivo" } si no.
export async function registrarUsuario(datosFormulario) {
  // try/catch: igual que arriba, por si el servidor no responde.
  try {
    // Hace la consulta POST a registro.php enviando los datos en formato JSON.
    const respuesta = await fetch(API + "/registro.php", {
      method: "POST", // tipo de consulta: enviar datos
      headers: { "Content-Type": "application/json" }, // avisa que el contenido es JSON
      body: JSON.stringify(datosFormulario) // los datos del formulario, convertidos a texto
    });

    // Convierte la respuesta del servidor en un objeto. Si no era JSON, usa un objeto vacío.
    const datos = await respuesta.json().catch(() => ({}));

    // Si el servidor rechazó el registro, devolvemos el motivo y el campo con problema (si lo indicó).
    if (!respuesta.ok || !datos.ok) {
      return { ok: false, campo: datos.campo, error: datos.error || "No se pudo crear la cuenta" };
    }

    // El usuario se creó correctamente.
    return { ok: true };
  } catch (error) {
    // No se pudo llegar al servidor.
    return { ok: false, error: "No se pudo conectar con el servidor" };
  }
}

// Cierra la sesión: borra lo guardado en el navegador.
export function cerrarSesion() {
  sessionStorage.removeItem(CLAVE_SESION);
}
