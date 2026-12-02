// RutaProtegida.jsx: envuelve las pantallas que solo puede ver un usuario con sesión iniciada (por ejemplo, el monitoreo).

// Navigate: redirige a otra pantalla. useLocation: dice en qué dirección está el usuario ahora.
import { Navigate, useLocation } from "react-router-dom";
// haySesion: responde si hay un usuario con sesión abierta.
import { haySesion } from "../auth/sesion";

// "children" es la pantalla que se quiere proteger (lo que va escrito entre las etiquetas en App.js).
function RutaProtegida({ children }) {
  // Dirección a la que el usuario intentó entrar (por ejemplo, /admin/monitoreo).
  const ubicacion = useLocation();

  // Si NO hay sesión abierta...
  if (!haySesion()) {
    // ...lo manda al login. "replace" evita que el botón "atrás" vuelva acá.
    // "state" guarda a dónde quería ir, para llevarlo ahí después de iniciar sesión.
    return <Navigate to="/admin/login" replace state={{ desde: ubicacion.pathname }} />;
  }

  // Si hay sesión, muestra la pantalla protegida.
  return children;
}

// Permite usar este componente desde otros archivos (App.js lo importa).
// Importante: esto solo oculta la pantalla en el navegador; no es una protección real del servidor.
export default RutaProtegida;
