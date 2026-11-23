import { Navigate, useLocation } from "react-router-dom";
import { haySesion } from "../auth/sesion";

/* Envuelve las pantallas que solo puede ver el operador.
   Si no hay sesión, manda al login y recuerda a dónde quería ir.
   ⚠ Con la sesión provisoria esto solo oculta la pantalla; la protección
   real la tiene que dar el backend. */
function RutaProtegida({ children }) {
  const ubicacion = useLocation();
  if (!haySesion()) {
    return <Navigate to="/admin/login" replace state={{ desde: ubicacion.pathname }} />;
  }
  return children;
}

export default RutaProtegida;
