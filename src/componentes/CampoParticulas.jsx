import { useEffect, useRef } from "react";
import { reducirMovimiento } from "../hooks/animaciones";
import { COLORES, NIVELES, RADIO_RATON, crearParticulas, limitar } from "./ParticulasOjo";

/* ==========================================================
   <CampoParticulas />
   Fondo de triángulos que ocupa toda la pantalla, SIN ojo. Usa las mismas
   partículas "sueltas" que el inicio. Al aparecer, los triángulos llegan
   desde afuera de la pantalla hacia su lugar (animación de entrada visible)
   y después flotan despacio y se apartan del cursor.
========================================================== */

const DURACION_ENTRADA = 2.4; // segundos
const suavizar = (t) => 1 - Math.pow(1 - t, 3);

/* `suave`: fondo discreto para pantallas con mucho texto (menos opacidad, sin
   animación de entrada). */
function CampoParticulas({ suave = false }) {
  const lienzoRef = useRef(null);

  useEffect(() => {
    const lienzo = lienzoRef.current;
    const ctx = lienzo.getContext("2d");
    const quieto = reducirMovimiento();

    let ancho = 0;
    let alto = 0;
    let particulas = [];
    let densidadActual = 0;
    let raton = null;
    let inicio = null;
    let cuadro = 0;

    function medir() {
      const caja = lienzo.getBoundingClientRect();
      ancho = caja.width;
      alto = caja.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      lienzo.width = Math.round(ancho * dpr);
      lienzo.height = Math.round(alto * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const densidad = ancho < 600 ? 0.6 : 1;
      if (densidad !== densidadActual) {
        densidadActual = densidad;
        // dos tandas con semillas distintas: más partículas que en el inicio
        particulas = [...crearParticulas(densidad, 7), ...crearParticulas(densidad, 23)].filter((p) => p.tipo === "ambiente");
      }
      if (quieto) dibujar(0);
    }

    function dibujar(t) {
      ctx.clearRect(0, 0, ancho, alto);
      if (inicio === null) inicio = t;
      const entrada = quieto || suave ? 1 : suavizar(limitar((t - inicio) / DURACION_ENTRADA, 0, 1));
      const dispersion = (1 - entrada) * (1 - entrada);

      const trazos = Array.from({ length: COLORES.length * 3 }, () => new Path2D());
      for (const p of particulas) {
        let x = p.hx * ancho + Math.sin(t * 0.25 + p.fase) * 14;
        let y = p.hy * alto + Math.cos(t * 0.2 + p.fase) * 14;

        let empujeX = 0;
        let empujeY = 0;
        if (raton) {
          const dx = x - raton.x;
          const dy = y - raton.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < RADIO_RATON * RADIO_RATON && d2 > 0.01) {
            const d = Math.sqrt(d2);
            const f = 1 - d / RADIO_RATON;
            empujeX = (dx / d) * f * f * 46;
            empujeY = (dy / d) * f * f * 46;
          }
        }
        p.ox += (empujeX - p.ox) * 0.14;
        p.oy += (empujeY - p.oy) * 0.14;

        // entrada: arrancan lejos, en la dirección de p.dx/p.dy, y se acercan girando
        x += p.ox + p.dx * dispersion * Math.max(ancho, alto) * 0.9;
        y += p.oy + p.dy * dispersion * Math.max(ancho, alto) * 0.9;
        if (x < -20 || x > ancho + 20 || y < -20 || y > alto + 20) continue;

        const radio = p.tam * (1 + 0.15 * Math.sin(t * 1.5 + p.fase)) * (1 + 1.2 * dispersion);
        const a = p.ang + t * p.vang + dispersion * 6;
        const trazo = trazos[p.color * 3 + p.nivel];
        trazo.moveTo(x + Math.cos(a) * radio, y + Math.sin(a) * radio);
        trazo.lineTo(x + Math.cos(a + 2.094) * radio, y + Math.sin(a + 2.094) * radio);
        trazo.lineTo(x + Math.cos(a + 4.189) * radio, y + Math.sin(a + 4.189) * radio);
        trazo.closePath();
      }

      ctx.lineWidth = 1.1;
      trazos.forEach((trazo, i) => {
        ctx.globalAlpha = NIVELES[i % 3] * (0.35 + 0.65 * entrada) * (suave ? 0.5 : 1);
        ctx.strokeStyle = COLORES[Math.floor(i / 3)];
        ctx.stroke(trazo);
      });
      ctx.globalAlpha = 1;
    }

    function bucle(ahora) {
      cuadro = 0;
      dibujar(ahora / 1000);
      arrancar();
    }
    function arrancar() {
      if (!cuadro && !quieto && !document.hidden) cuadro = requestAnimationFrame(bucle);
    }
    const alMover = (e) => {
      const caja = lienzo.getBoundingClientRect();
      raton = { x: e.clientX - caja.left, y: e.clientY - caja.top };
    };
    const alSalir = () => {
      raton = null;
    };

    const medidor = new ResizeObserver(medir);
    medidor.observe(lienzo);
    if (!quieto) {
      window.addEventListener("pointermove", alMover);
      document.documentElement.addEventListener("mouseleave", alSalir);
      window.addEventListener("blur", alSalir);
      document.addEventListener("visibilitychange", arrancar);
    }
    medir();
    arrancar();

    return () => {
      cancelAnimationFrame(cuadro);
      medidor.disconnect();
      window.removeEventListener("pointermove", alMover);
      document.documentElement.removeEventListener("mouseleave", alSalir);
      window.removeEventListener("blur", alSalir);
      document.removeEventListener("visibilitychange", arrancar);
    };
  }, [suave]);

  return <canvas ref={lienzoRef} className="acceso__lienzo" aria-hidden="true" />;
}

export default CampoParticulas;
