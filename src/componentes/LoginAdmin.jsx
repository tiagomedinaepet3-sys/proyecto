import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import "./LoginAdmin.css";
import CampoParticulas from "./CampoParticulas";
import { cerrarSesion, entrarSinLogin, haySesion, iniciarSesion, usuarioActual } from "../auth/sesion";

/* ==========================================================
   LoginAdmin — acceso del operador  (ruta /admin/login)
   Login PROVISORIO: ver auth/sesion.js. Las reglas de validación se
   muestran al salir de cada campo (no mientras se escribe).
   Fondo: triángulos que llegan desde afuera (CampoParticulas) y un triángulo
   grande que se dibuja solo. Sin el ojo, para diferenciarlo del inicio.
========================================================== */

function LoginAdmin() {
  const navigate = useNavigate();
  const ubicacion = useLocation();

  const [usuario, setUsuario] = useState("");
  const [clave, setClave] = useState("");
  const [tocados, setTocados] = useState({ usuario: false, clave: false });
  const [errorLogin, setErrorLogin] = useState("");
  const [enviando, setEnviando] = useState(false);

  // Si ya había una sesión abierta se avisa, pero el formulario se muestra igual
  // (así siempre se puede ver y probar el login).
  const [sesionAbierta, setSesionAbierta] = useState(haySesion() ? usuarioActual() : null);

  const errores = {
    usuario: usuario.trim() ? "" : "Escribí tu usuario.",
    clave: clave ? "" : "Escribí tu contraseña.",
  };

  /* TEMPORAL: entra sin credenciales. Borrar cuando exista el login real. */
  function saltear() {
    entrarSinLogin();
    navigate("/admin/monitoreo", { replace: true });
  }

  async function enviar(e) {
    e.preventDefault();
    setTocados({ usuario: true, clave: true });
    if (errores.usuario || errores.clave) return;
    setEnviando(true);
    setErrorLogin("");
    const respuesta = await iniciarSesion(usuario.trim(), clave);
    if (respuesta.ok) {
      const destino = (ubicacion.state && ubicacion.state.desde) || "/admin/monitoreo";
      navigate(destino, { replace: true });
    } else {
      setEnviando(false);
      setErrorLogin("El usuario o la contraseña no coinciden. Revisalos y probá de nuevo.");
    }
  }

  const campo = (nombre) => ({
    "aria-invalid": tocados[nombre] && errores[nombre] ? "true" : "false",
    "aria-describedby": tocados[nombre] && errores[nombre] ? `error-${nombre}` : undefined,
    onBlur: () => setTocados((t) => ({ ...t, [nombre]: true })),
  });

  return (
    <div className="acceso">
      <CampoParticulas />

      <main className="acceso__pantalla">
        <Link className="boton-texto acceso__volver" to="/">
          <span className="flecha flecha--atras">←</span> Volver al inicio
        </Link>

        {/* Triángulo grande que se dibuja solo (motivo de la marca, no un ícono) */}
        <div className="acceso__marca" aria-hidden="true">
          <svg viewBox="0 0 200 180" focusable="false">
            <g className="tri tri--exterior">
              <polygon points="100,12 188,166 12,166" pathLength="1" />
            </g>
            <g className="tri tri--medio">
              <polygon points="100,52 154,146 46,146" pathLength="1" />
            </g>
            <g className="tri tri--interior">
              <polygon points="100,88 124,130 76,130" pathLength="1" />
            </g>
          </svg>
        </div>

        <section className="acceso__formulario" aria-labelledby="titulo-acceso">
          <p className="rotulo elemento" style={{ "--i": 0 }}>
            Monitorización
          </p>
          <h1 id="titulo-acceso" className="titulo titulo--md">
            <span className="palabra">
              <span style={{ "--i": 0 }}>Acceso</span>
            </span>{" "}
            <span className="palabra">
              <span style={{ "--i": 1 }}>del</span>
            </span>{" "}
            <span className="palabra">
              <span style={{ "--i": 2 }}>operador</span>
            </span>
          </h1>

          {sesionAbierta && (
            <p className="acceso__sesion">
              Ya hay una sesión abierta ({sesionAbierta}).{" "}
              <Link className="acceso__enlace" to="/admin/monitoreo">
                Continuar al monitoreo
              </Link>{" "}
              ·{" "}
              <button
                type="button"
                className="acceso__enlace"
                onClick={() => {
                  cerrarSesion();
                  setSesionAbierta(null);
                }}
              >
                Cerrar esa sesión
              </button>
            </p>
          )}

          <form onSubmit={enviar} noValidate>
            <div className="campo elemento" style={{ "--i": 1 }}>
              <label htmlFor="usuario">Usuario</label>
              <input
                id="usuario"
                name="usuario"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck="false"
                value={usuario}
                onChange={(e) => setUsuario(e.target.value)}
                {...campo("usuario")}
              />
              {tocados.usuario && errores.usuario && (
                <p id="error-usuario" className="campo__error">
                  {errores.usuario}
                </p>
              )}
            </div>

            <div className="campo elemento" style={{ "--i": 2 }}>
              <label htmlFor="clave">Contraseña</label>
              <input
                id="clave"
                name="clave"
                type="password"
                autoComplete="current-password"
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                {...campo("clave")}
              />
              {tocados.clave && errores.clave && (
                <p id="error-clave" className="campo__error">
                  {errores.clave}
                </p>
              )}
            </div>

            {errorLogin && (
              <p className="campo__error campo__error--general" role="alert">
                {errorLogin}
              </p>
            )}

            <div className="acceso__acciones elemento" style={{ "--i": 3 }}>
              <button type="submit" className="boton" disabled={enviando}>
                {enviando ? "Verificando…" : "Iniciar sesión"} <span className="flecha">→</span>
              </button>
              {/* TEMPORAL: se quita cuando exista el login real */}
              <button type="button" className="boton-texto acceso__saltear" onClick={saltear}>
                Saltear por ahora <span className="flecha">→</span>
              </button>
            </div>
          </form>

          <p className="acceso__aviso elemento" style={{ "--i": 4 }}>
            Acceso provisorio de prueba. «Saltear por ahora» entra sin credenciales y es temporal. El inicio de
            sesión real se conectará cuando esté el backend (PHP y MySQL).
          </p>
        </section>
      </main>
    </div>
  );
}

export default LoginAdmin;
