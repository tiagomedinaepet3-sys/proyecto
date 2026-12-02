import { Routes, Route } from "react-router-dom";
import Inicio from "./componentes/Inicio";
import LoginAdmin from "./componentes/LoginAdmin";
import Pantalla from "./componentes/Pantalla";
import Monitoreo from "./componentes/Monitoreo";
import PruebaMotor from "./componentes/PruebaMotor";
import RutaProtegida from "./componentes/RutaProtegida";
import { MotorVision } from "./motor/MotorVision";
import Registro from "./componentes/Registro";

function App() {
  return (
    // MotorVision envuelve todas las rutas: la cámara y el modelo se comparten entre pantallas
    <MotorVision>
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/admin/login" element={<LoginAdmin />} />
        <Route path="/registro" element={<Registro />} />
        <Route path="/vision" element={<Pantalla />} />
        <Route path="/admin/monitoreo" element={ <RutaProtegida> <Monitoreo /> </RutaProtegida> } />
        <Route path="/prueba-motor" element={<PruebaMotor />} />
      </Routes>
    </MotorVision>
  );
}
export default App;
