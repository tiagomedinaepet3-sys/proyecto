// Registro.jsx: pantalla para crear una cuenta nueva (ruta /registro).
// Al terminar el registro, la persona entra directo al monitoreo.

// useState permite que el componente "recuerde" valores (lo que se escribe, los errores, etc.).
import { useState } from "react";
// Link: enlace interno sin recargar la página. useNavigate: cambiar de pantalla desde el código.
import { Link, useNavigate } from "react-router-dom";
// Usa los mismos estilos que el login.
import "./LoginAdmin.css";
// Dibujo de los tres triángulos.
import Triangulos from "./Triangulos";
// Funciones de sesión: registrar un usuario nuevo e iniciar sesión.
import { iniciarSesion, registrarUsuario } from "../auth/sesion";

// Lista de los campos del formulario. Con esta lista se dibujan todos los campos con un solo bloque de código.
const CAMPOS = [
  { nombre: "nombre", etiqueta: "Nombre", tipo: "text", autocompletar: "given-name", ancho: false },
  { nombre: "apellido", etiqueta: "Apellido", tipo: "text", autocompletar: "family-name", ancho: false },
  { nombre: "dni", etiqueta: "DNI (sin puntos)", tipo: "text", autocompletar: "off", ancho: false },
  { nombre: "fecha_nacimiento", etiqueta: "Fecha de nacimiento", tipo: "date", autocompletar: "bday", ancho: false },
  { nombre: "correo", etiqueta: "Correo", tipo: "email", autocompletar: "email", ancho: true },
  { nombre: "telefono", etiqueta: "Teléfono (opcional)", tipo: "tel", autocompletar: "tel", ancho: true },
  { nombre: "password", etiqueta: "Contraseña (mínimo 6 caracteres)", tipo: "password", autocompletar: "new-password", ancho: false },
  { nombre: "password2", etiqueta: "Repetir contraseña", tipo: "password", autocompletar: "new-password", ancho: false }
];

// Valores iniciales: todos los campos arrancan vacíos.
const DATOS_VACIOS = {
  nombre: "",
  apellido: "",
  dni: "",
  fecha_nacimiento: "",
  correo: "",
  telefono: "",
  password: "",
  password2: ""
};

// Revisa los datos antes de enviarlos. Devuelve un objeto con un mensaje por cada campo incorrecto.
// (El servidor vuelve a revisar todo: esta revisión solo evita viajes innecesarios.)
function validar(datos) {
  // Objeto donde se van juntando los errores (empieza vacío).
  const errores = {};

  // Nombre: no puede estar vacío.
  if (datos.nombre.trim() === "") {
    errores.nombre = "Escribí tu nombre.";
  }
  // Apellido: no puede estar vacío.
  if (datos.apellido.trim() === "") {
    errores.apellido = "Escribí tu apellido.";
  }
  // DNI: tiene que ser de 7 u 8 números (/^[0-9]{7,8}$/ es una "expresión regular" que revisa el formato).
  if (!/^[0-9]{7,8}$/.test(datos.dni.trim())) {
    errores.dni = "El DNI debe tener 7 u 8 números, sin puntos.";
  }
  // Fecha de nacimiento: tiene que estar elegida.
  if (datos.fecha_nacimiento === "") {
    errores.fecha_nacimiento = "Elegí tu fecha de nacimiento.";
  }
  // Correo: tiene que tener forma de correo (algo@dominio.com).
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.correo.trim())) {
    errores.correo = "Escribí un correo válido.";
  }
  // Teléfono: es opcional, pero si se escribió solo puede tener números, espacios, + y -.
  if (datos.telefono.trim() !== "" && !/^[0-9+\- ]{6,20}$/.test(datos.telefono.trim())) {
    errores.telefono = "El teléfono solo puede tener números, espacios, + y -.";
  }
  // Contraseña: mínimo 6 caracteres.
  if (datos.password.length < 6) {
    errores.password = "La contraseña debe tener al menos 6 caracteres.";
  }
  // Repetir contraseña: tiene que ser igual a la anterior.
  if (datos.password2 !== datos.password) {
    errores.password2 = "Las contraseñas no coinciden.";
  }

  // Devuelve todos los errores encontrados (vacío si todo está bien).
  return errores;
}

// Define el componente de la pantalla de registro.
function Registro() {
  // Función para cambiar de pantalla desde el código.
  const navegar = useNavigate();

  // Lo que la persona escribió en cada campo (empieza todo vacío).
  const [datos, setDatos] = useState(DATOS_VACIOS);
  // Mensajes de error de cada campo. Ejemplo: { dni: "El DNI debe tener 7 u 8 números." }
  const [errores, setErrores] = useState({});
  // Mensaje de error general (por ejemplo, si no hay conexión con el servidor). Vacío = sin error.
  const [errorGeneral, setErrorGeneral] = useState("");
  // true mientras se espera la respuesta del servidor (bloquea el botón).
  const [enviando, setEnviando] = useState(false);

  // Fecha de hoy en formato AAAA-MM-DD ("en-CA" usa ese formato). Se usa para no poder elegir fechas futuras.
  const hoy = new Date().toLocaleDateString("en-CA");

  // Se ejecuta cada vez que se escribe en un campo.
  function cambiar(evento) {
    // Copia todos los datos anteriores y reemplaza solo el campo que cambió (se identifica por su "name").
    setDatos({ ...datos, [evento.target.name]: evento.target.value });
  }

  // Se ejecuta cuando se aprieta "Crear cuenta". "async" permite usar "await" para esperar al servidor.
  async function enviar(evento) {
    // Evita que el navegador recargue la página al enviar el formulario.
    evento.preventDefault();

    // Revisa los datos y guarda los errores para mostrarlos debajo de cada campo.
    const nuevosErrores = validar(datos);
    setErrores(nuevosErrores);
    // Si hay al menos un error, se corta acá y no se envía nada al servidor.
    if (Object.keys(nuevosErrores).length > 0) {
      return;
    }

    // Marca que se está enviando (bloquea el botón) y borra el error general anterior.
    setEnviando(true);
    setErrorGeneral("");

    // Envía los datos al servidor y espera la respuesta. "password2" no se envía: solo sirve para comparar.
    const respuesta = await registrarUsuario({
      nombre: datos.nombre.trim(),
      apellido: datos.apellido.trim(),
      dni: datos.dni.trim(),
      fecha_nacimiento: datos.fecha_nacimiento,
      correo: datos.correo.trim(),
      telefono: datos.telefono.trim(),
      password: datos.password
    });

    // Si el servidor rechazó el registro...
    if (!respuesta.ok) {
      // Desbloquea el botón.
      setEnviando(false);
      if (respuesta.campo) {
        // Si el servidor indicó qué campo falló (por ejemplo, DNI repetido), se muestra debajo de ese campo.
        setErrores({ [respuesta.campo]: respuesta.error });
      } else {
        // Si no, se muestra como error general.
        setErrorGeneral(respuesta.error);
      }
      return;
    }

    // La cuenta se creó: inicia sesión automáticamente con los mismos datos.
    const inicio = await iniciarSesion(datos.correo.trim(), datos.password);
    if (inicio.ok) {
      // Entra directo al monitoreo (replace evita que el botón "atrás" vuelva al formulario).
      navegar("/admin/monitoreo", { replace: true });
    } else {
      // La cuenta existe, pero el inicio automático falló: se avisa y se manda al login.
      setEnviando(false);
      setErrorGeneral("La cuenta se creó, pero no se pudo iniciar sesión. Probá desde el login.");
    }
  }

  // Lo que devuelve la función es lo que se dibuja en pantalla (JSX: HTML dentro de JavaScript).
  return (
    // Contenedor de toda la pantalla. "acceso--registro" permite que la página crezca y se pueda hacer scroll.
    <div className="acceso acceso--registro">
      {/* Contenido principal de la página. */}
      <main className="acceso__pantalla">
        {/* Enlace para volver al login. */}
        <Link className="boton-texto acceso__volver" to="/admin/login">
          <span className="flecha flecha--atras">←</span> Volver al acceso
        </Link>

        {/* Dibujo decorativo de la izquierda. */}
        <Triangulos />

        {/* Zona del formulario (derecha). */}
        <section className="acceso__formulario">
          {/* Rótulo pequeño en mayúsculas, arriba del título. */}
          <p className="rotulo">Monitorización</p>
          {/* Título de la pantalla. */}
          <h1 className="titulo titulo--md">Crear cuenta</h1>

          {/* Formulario. Al enviarlo se ejecuta la función enviar. noValidate desactiva los avisos del navegador (validamos nosotros). */}
          <form onSubmit={enviar} noValidate>
            {/* Cuadrícula de dos columnas donde se acomodan los campos. */}
            <div className="campos">
              {/* Recorre la lista CAMPOS y dibuja un bloque por cada elemento. */}
              {CAMPOS.map((campo) => (
                // "key" es un identificador único que React necesita en las listas. Los campos "ancho" ocupan las dos columnas.
                <div key={campo.nombre} className={campo.ancho ? "campo campo--ancho" : "campo"}>
                  {/* Etiqueta del campo; htmlFor la une con el input de mismo id. */}
                  <label htmlFor={campo.nombre}>{campo.etiqueta}</label>
                  <input
                    id={campo.nombre} // identificador, lo usa el label
                    name={campo.nombre} // nombre del campo: la función cambiar lo usa para saber cuál se modificó
                    type={campo.tipo} // tipo de campo (texto, fecha, contraseña, etc.)
                    autoComplete={campo.autocompletar} // ayuda al navegador a autocompletar
                    max={campo.tipo === "date" ? hoy : undefined} // en el campo de fecha, no deja elegir días futuros
                    value={datos[campo.nombre]} // lo que se ve viene de la variable "datos"
                    onChange={cambiar} // al escribir, se actualiza la variable
                  />
                  {/* Si hay error en este campo, se muestra el mensaje. */}
                  {errores[campo.nombre] && <p className="campo__error">{errores[campo.nombre]}</p>}
                </div>
              ))}
            </div>

            {/* Error general. role="alert" hace que el lector de pantalla lo anuncie. */}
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
                {enviando ? "Creando cuenta…" : "Crear cuenta"} <span className="flecha">→</span>
              </button>
            </div>
          </form>

          {/* Enlace para quienes ya tienen cuenta. */}
          <p className="acceso__aviso">
            ¿Ya tenés cuenta?{" "}
            <Link className="acceso__enlace" to="/admin/login">
              Iniciar sesión
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}

// Permite usar este componente desde otros archivos (App.js lo importa).
export default Registro;
