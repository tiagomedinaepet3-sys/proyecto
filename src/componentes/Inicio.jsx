import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Inicio.css";
import Imagen from "./Imagen";
import ParticulasOjo from "./ParticulasOjo";
import { useRevelar, useMagnetico, reducirMovimiento } from "../hooks/animaciones";

/* ------------------------------------------------------------
   CONTENIDO DE LA PÁGINA
   Los textos y los nombres de las imágenes se editan acá, sin
   tocar el diseño. Las imágenes se buscan en  public/imagenes/
------------------------------------------------------------ */
const EQUIPO = [
  { nombre: "Tiago Emanuel Medina", imagen: "equipo-tiago.jpg" },
  { nombre: "Juliana Valentina Cesanelli", imagen: "equipo-juliana.jpg" },
  { nombre: "Camila Luz Funes", imagen: "equipo-camila.jpg" },
];
const DOCENTES = ["Martín Hugo Echeverría", "Noelia Paulina Ordoñez"];
const TECNOLOGIAS = ["React", "PHP", "MySQL", "Teachable Machine", "TensorFlow.js"];

/* Triángulos decorativos del fondo. Posiciones fijas calculadas con fórmulas
   (sin azar) para que siempre queden iguales. */
const COLORES_TRI = ["#8052ff", "#ffb829", "#15846e", "#d13fd6", "#3d7bff"];
const TRIANGULOS = Array.from({ length: 26 }, (_, i) => ({
  x: (i * 37.7) % 98,
  y: (i * 61.8) % 98,
  tam: 12 + ((i * 13) % 26),
  color: COLORES_TRI[i % COLORES_TRI.length],
  opacidad: 0.14 + ((i * 5) % 6) / 24,
  duracion: 40 + ((i * 5) % 50),
}));

/* Título cuyas palabras suben una por una al aparecer. */
function Palabras({ texto, base = 0 }) {
  return texto.split(" ").map((palabra, i) => (
    <span key={`${palabra}-${i}`}>
      <span className="palabra">
        <span style={{ "--i": i + base }}>{palabra}</span>
      </span>{" "}
    </span>
  ));
}

/* ------------------------------------------------------------
   Pantalla de inicio: una sola vista, sin scroll en pantallas grandes
------------------------------------------------------------ */
function Inicio() {
  const raiz = useRef(null);
  const botonPrincipal = useRef(null);
  const cajaOjo = useRef(null); // lugar de la pantalla donde se dibuja el ojo
  const navigate = useNavigate();
  const [saliendo, setSaliendo] = useState(false);

  /* Transición hacia la pantalla de las personas: el ojo se acerca hasta
     llenar la pantalla, todo lo demás se desvanece y recién entonces se
     cambia de ruta. Ahí los dos ojos se arman desde cero (DosOjos). */
  function irALosOjos(e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // abrir en otra pestaña funciona normal
    e.preventDefault();
    if (saliendo) return;
    if (reducirMovimiento()) {
      navigate("/vision");
      return;
    }
    const caja = cajaOjo.current.getBoundingClientRect();
    const contenedor = raiz.current.getBoundingClientRect();
    raiz.current.style.setProperty("--ojo-x", `${caja.left - contenedor.left + caja.width / 2}px`);
    raiz.current.style.setProperty("--ojo-y", `${caja.top - contenedor.top + caja.height / 2}px`);
    setSaliendo(true);
    setTimeout(() => navigate("/vision"), 800);
  }

  useRevelar(raiz); // animación de aparición al cargar
  useMagnetico(botonPrincipal); // el botón principal se acerca al cursor

  return (
    <div className={`inicio${saliendo ? " inicio--saliendo" : ""}`} ref={raiz}>
      {/* Partículas por TODA la pantalla; el ojo se dibuja sobre la caja "cajaOjo" */}
      <ParticulasOjo ancla={cajaOjo} />

      {/* Triángulos decorativos */}
      <div className="fondo-triangulos" aria-hidden="true">
        {TRIANGULOS.map((t, i) => (
          <span
            key={i}
            className="triangulo"
            style={{ "--x": `${t.x}%`, "--y": `${t.y}%`, "--color": t.color, "--op": t.opacidad, "--dur": `${t.duracion}s` }}
          >
            <svg width={t.tam} height={t.tam} viewBox="0 0 24 24" focusable="false">
              <polygon points="12,3 22,21 2,21" />
            </svg>
          </span>
        ))}
      </div>

      <main className="pantalla">
        {/* ============ COLUMNA IZQUIERDA: presentación y accesos ============ */}
        <section className="hero" aria-labelledby="titulo-principal">
          <p className="rotulo" data-revelar="arriba">
            Robot web multisensorial
          </p>
          <h1 id="titulo-principal" className="titulo titulo--display" data-revelar="palabras">
            <Palabras texto="Sistema" />
            <br />
            <Palabras texto="de Visión" base={1} />
          </h1>
          <p className="hero__bajada" data-revelar="arriba" style={{ "--retraso": 300 }}>
            Los ojos del robot. Interpretan lo que ve la cámara y se lo cuentan al Cerebro como
            información estructurada, sin enviar nunca la imagen.
          </p>
          <div className="hero__acciones" data-revelar="arriba" style={{ "--retraso": 450 }}>
            <Link ref={botonPrincipal} className="boton" to="/vision" onClick={irALosOjos}>
              Ver los ojos del robot <span className="flecha">→</span>
            </Link>
            <Link className="boton-texto" to="/admin/login">
              Iniciar sesión como operador <span className="flecha">→</span>
            </Link>
          </div>
          <span className="etiqueta" data-revelar="arriba" style={{ "--retraso": 600 }}>
            Prototipo · Etapa 2 en desarrollo
          </span>
        </section>

        {/* ============ COLUMNA DERECHA: el ojo y el equipo ============ */}
        <div className="lateral">
          <div className="ojo" ref={cajaOjo} aria-hidden="true" />

          <section aria-labelledby="titulo-equipo" className="equipo-bloque">
            <h2 id="titulo-equipo" className="sr-only">
              Equipo
            </h2>
            <ul className="equipo">
              {EQUIPO.map((e, i) => (
                <li key={e.nombre} className="integrante" data-revelar="arriba" style={{ "--retraso": 500 + i * 120 }}>
                  <div className="integrante__foto">
                    <Imagen nombre={e.imagen} alt={`Foto de ${e.nombre}`} proporcion="1 / 1" />
                  </div>
                  <div>
                    <p className="rotulo integrante__rol">Integrante</p>
                    <p className="integrante__nombre">{e.nombre}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* ============ FRANJA INFERIOR: escuela, método y tecnologías ============ */}
        <footer className="franja" data-revelar="arriba" style={{ "--retraso": 700 }}>
          <section aria-labelledby="pie-institucion" className="franja__institucion">
            <div className="franja__logo">
              {/* Si todavía no pusiste el logo, se ve un recuadro con el triángulo */}
              <Imagen nombre="logo-epet3.png" alt="Logo de la escuela" proporcion="1 / 1" />
            </div>
            <div>
              <h2 id="pie-institucion" className="rotulo">
                Institución
              </h2>
              <p>Escuela Provincial de Educación Técnica N°3</p>
              <p>6to Primera · Programación II y Estructura y Base de Datos</p>
              <p className="franja__docentes">Docentes: {DOCENTES.join(" · ")}</p>
            </div>
          </section>

          <section aria-labelledby="pie-metodo">
            <h2 id="pie-metodo" className="rotulo">
              Método de trabajo
            </h2>
            <p>
              Trabajo por etapas: análisis, diseño y programación, integración con los demás
              subsistemas y proyección a hardware. Desarrollo incremental, con un contrato de eventos
              provisional hasta acordarlo con los otros grupos.
            </p>
          </section>

          <section aria-labelledby="pie-tecnologias">
            <h2 id="pie-tecnologias" className="rotulo">
              Tecnologías
            </h2>
            <ul className="franja__etiquetas">
              {TECNOLOGIAS.map((t) => (
                <li key={t}>
                  {/* translate="no": evita que el traductor del navegador cambie nombres propios */}
                  <span className="etiqueta" translate="no">
                    {t}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </footer>
      </main>
    </div>
  );
}

export default Inicio;
