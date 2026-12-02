// LoginAdmin.jsx: pantalla de inicio de sesión del operador (ruta /admin/login).

// useState permite que el componente "recuerde" valores (lo que se escribe, los errores, etc.).
import { useState } from "react";
// Link: enlace interno sin recargar la página. useNavigate: cambiar de pantalla desde el código. useLocation: saber desde dónde llegó el usuario.
import { Link, useLocation, useNavigate } from "react-router-dom";
// Estilos de esta pantalla (también los usa Registro.jsx).
import "./LoginAdmin.css";
// Dibujo de los tres triángulos.
import Triangulos from "./Triangulos";
// Funciones de sesión: iniciar, cerrar, saber si hay sesión abierta y quién es el usuario.
import { cerrarSesion, haySesion, iniciarSesion, usuarioActual } from "../auth/sesion";

// Define el componente de la pantalla de login.
function LoginAdmin() {
  // Función para cambiar de pantalla desde el código.
  const navegar = useNavigate();
  // Datos de la pantalla actual; sirven para saber si el usuario venía de otra página protegida.
  const ubicacion = useLocation();

  // Lo que el usuario escribe en el campo del correo (empieza vacío).
  const [correo, setCorreo] = useState("");
  // Lo que el usuario escribe en el campo de la contraseña (empieza vacío).
  const [password, setPassword] = useState("");
  // Mensajes de error de cada campo. Ejemplo: { correo: "Escribí tu correo." }
  const [errores, setErrores] = useState({});
  // Mensaje de error general (por ejemplo, contraseña incorrecta). Vacío = sin error.
  const [errorGeneral, setErrorGeneral] = useState("");
  // true mientras se espera la respuesta del servidor (sirve para bloquear el botón).
  const [enviando, setEnviando] = useState(false);
  // Si ya había una sesión abierta guarda el correo de esa sesión; si no, null.
  const [sesionAbierta, setSesionAbierta] = useState(haySesion() ? usuarioActual() : null);

  // Se ejecuta cuando el usuario aprieta "Iniciar sesión". "async" permite usar "await" para esperar al servidor.
  async function enviar(evento) {
    // Evita que el navegador recargue la página al enviar el formulario.
    evento.preventDefault();

    // Arma un objeto con los errores encontrados (empieza vacío).
    const nuevosErrores = {};
    // Si el correo está vacío (sin contar espacios), agrega su mensaje de error.
    if (correo.trim() === "") {
      nuevosErrores.correo = "Escribí tu correo.";
    }
    // Si la contraseña está vacía, agrega su mensaje de error.
    if (password === "") {
      nuevosErrores.password = "Escribí tu contraseña.";
    }
    // Guarda los errores para que se muestren debajo de cada campo.
    setErrores(nuevosErrores);
    // Si hay al menos un error, se corta acá y no se envía nada al servidor.
    if (Object.keys(nuevosErrores).length > 0) {
      return;
    }

    // Marca que se está enviando (bloquea el botón) y borra el error general anterior.
    setEnviando(true);
    setErrorGeneral("");

    // Envía el correo y la contraseña al servidor y espera la respuesta.
    const respuesta = await iniciarSesion(correo.trim(), password);

    // Si los datos eran correctos...
    if (respuesta.ok) {
      // Decide a dónde ir: a la pantalla que quería ver antes de loguearse, o al monitoreo por defecto.
      const destino = (ubicacion.state && ubicacion.state.desde) || "/admin/monitoreo";
      // Cambia de pantalla (replace evita que el botón "atrás" vuelva al login).
      navegar(destino, { replace: true });
    } else {
      // Si no, desbloquea el botón y muestra el error.
      setEnviando(false);
      setErrorGeneral("El usuario o la contraseña no coinciden. Revisalos y probá de nuevo.");
    }
  }

  // Lo que devuelve la función es lo que se dibuja en pantalla (JSX: HTML dentro de JavaScript).
  return (
    // Contenedor de toda la pantalla.
    <div className="acceso">
      {/* Contenido principal de la página. */}
      <main className="acceso__pantalla">
        {/* Enlace para volver a la pantalla de inicio. */}
        <Link className="boton-texto acceso__volver" to="/">
          <span className="flecha flecha--atras">←</span> Volver al inicio
        </Link>

        {/* Dibujo decorativo de la izquierda. */}
        <Triangulos />

        {/* Zona del formulario (derecha). */}
        <section className="acceso__formulario">
          {/* Rótulo pequeño en mayúsculas, arriba del título. */}
          <p className="rotulo">Monitorización</p>
          {/* Título de la pantalla. */}
          <h1 className="titulo titulo--md">Acceso del operador</h1>

          {/* Este bloque solo se muestra si ya había una sesión abierta (&& significa "si es verdadero, mostrar"). */}
          {sesionAbierta && (
            <p className="acceso__sesion">
              Ya hay una sesión abierta ({sesionAbierta}).{" "}
              {/* Enlace para continuar con esa sesión. */}
              <Link className="acceso__enlace" to="/admin/monitoreo">
                Continuar al monitoreo
              </Link>{" "}
              ·{" "}
              {/* Botón para cerrar esa sesión y quedar como visitante. */}
              <button
                type="button" // type="button" evita que este botón envíe el formulario
                className="acceso__enlace" // estilo de enlace
                onClick={() => {
                  // Borra la sesión guardada en el navegador.
                  cerrarSesion();
                  // Oculta este aviso.
                  setSesionAbierta(null);
                }}
              >
                Cerrar esa sesión
              </button>
            </p>
          )}

          {/* Formulario. Al enviarlo se ejecuta la función enviar. noValidate desactiva los avisos del navegador (validamos nosotros). */}
          <form onSubmit={enviar} noValidate>
            {/* Campo del correo. */}
            <div className="campo">
              {/* Etiqueta del campo; htmlFor la une con el input que tiene id="correo". */}
              <label htmlFor="correo">Correo</label>
              <input
                id="correo" // identificador, lo usa el label
                type="text" // texto común (admite correos y también usuarios cargados a mano)
                autoComplete="username" // ayuda al navegador a autocompletar
                value={correo} // lo que se ve en el campo viene de la variable "correo"
                onChange={(evento) => setCorreo(evento.target.value)} // cada vez que se escribe, se actualiza la variable
              />
              {/* Si hay error en este campo, se muestra el mensaje. */}
              {errores.correo && <p className="campo__error">{errores.correo}</p>}
            </div>

            {/* Campo de la contraseña. */}
            <div className="campo">
              <label htmlFor="password">Contraseña</label>
              <input
                id="password" // identificador, lo usa el label
                type="password" // oculta lo que se escribe con puntos
                autoComplete="current-password" // ayuda al navegador a autocompletar
                value={password} // lo que se ve viene de la variable "password"
                onChange={(evento) => setPassword(evento.target.value)} // actualiza la variable al escribir
              />
              {errores.password && <p className="campo__error">{errores.password}</p>}
            </div>

            {/* Error general (usuario o contraseña incorrectos). role="alert" hace que el lector de pantalla lo anuncie. */}
            {errorGeneral && (
              <p className="campo__error campo__error--general" role="alert">
                {errorGeneral}
              </p>
            )}

            {/* Fila con el botón principal. */}
            <div className="acceso__acciones">
              {/* Botón de envío. Se desactiva mientras se espera al servidor. */}
              <button type="submit" className="boton" disabled={enviando}>
                {/* Cambia el texto según el estado. */}
                {enviando ? "Verificando…" : "Iniciar sesión"} <span className="flecha">→</span>
              </button>
            </div>
          </form>

          {/* Enlace a la pantalla para crear una cuenta nueva. */}
          <p className="acceso__aviso">
            ¿Todavía no tenés cuenta?{" "}
            <Link className="acceso__enlace" to="/registro">
              Crear una cuenta
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}

// Permite usar este componente desde otros archivos (App.js lo importa).
export default LoginAdmin;
