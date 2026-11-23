import { useEffect, useRef } from "react";
import { reducirMovimiento } from "../hooks/animaciones";

/* ==========================================================
   <ParticulasOjo />
   Dibuja con <canvas> un ojo hecho de miles de triángulos pequeños.
   Es la imagen principal de la portada y se comporta así:
     - El iris y la pupila siguen al cursor (o miran a su alrededor
       si no hay cursor).
     - El ojo parpadea cada pocos segundos.
     - Los triángulos se apartan del cursor.
     - Al scrollear hacia abajo, el ojo se entrecierra y se deshace.
   No usa librerías: todo es JavaScript y la API Canvas 2D.
========================================================== */

// violeta, ámbar, verde azulado, magenta, azul y blanco
export const COLORES = ["#8052ff", "#ffb829", "#15846e", "#d13fd6", "#3d7bff", "#ffffff"];
export const NIVELES = [0.35, 0.65, 1]; // tres grados de transparencia
export const RADIO_RATON = 110; // distancia a la que el cursor aparta los triángulos (px)

/* Generador de números "al azar" con semilla fija: el ojo se ve siempre igual */
export function generador(semilla) {
  let a = semilla;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const limitar = (v, min, max) => Math.min(max, Math.max(min, v));

/* Forma de almendra del ojo. x va de -1 a 1; devuelve la altura del párpado */
const curva = (x) => Math.pow(Math.max(0, 1 - x * x), 0.85);
const parpadoArriba = (x) => -0.52 * curva(x);
const parpadoAbajo = (x) => 0.4 * curva(x);

/* Crea todas las partículas. `d` es la densidad (1 = completa, menos en celulares) */
export function crearParticulas(d, semilla = 7) {
  const azar = generador(semilla);
  const elegir = (lista) => lista[Math.floor(azar() * lista.length)];
  const lista = [];

  const agregar = (tipo, hx, hy, opciones) => {
    const direccion = azar() * Math.PI * 2;
    const fuerza = 0.4 + azar() * 0.9;
    lista.push({
      tipo, // "ojo" | "ambiente"
      zona: opciones.zona || tipo, // parte del ojo: arriba, abajo, pliegue, blanco, iris, pupila, brillo
      hx, // posición "de reposo" (en unidades del ojo)
      hy,
      mirada: opciones.mirada || 0, // cuánto sigue al cursor (0 = nada)
      color: opciones.color,
      nivel: opciones.nivel,
      tam: opciones.tam,
      ang: azar() * Math.PI * 2,
      vang: (azar() - 0.5) * 1.2, // velocidad de giro
      fase: azar() * Math.PI * 2,
      ox: 0, // desplazamiento causado por el cursor
      oy: 0,
      dx: Math.cos(direccion) * fuerza, // hacia dónde sale al deshacerse
      dy: Math.sin(direccion) * fuerza,
    });
  };

  // Párpados (contorno superior e inferior)
  const nLid = Math.round(260 * d);
  [
    [parpadoArriba, "arriba"],
    [parpadoAbajo, "abajo"],
  ].forEach(([borde, zona]) => {
    for (let i = 0; i < nLid; i++) {
      const x = -1 + (2 * (i + azar() * 0.8)) / nLid;
      agregar("ojo", x, borde(x) + (azar() - 0.5) * 0.02, {
        zona,
        color: elegir([1, 0, 5, 4, 1]),
        nivel: azar() < 0.6 ? 2 : 1,
        tam: 2 + azar() * 2,
      });
    }
  });

  // Pliegue sobre el párpado
  for (let i = 0; i < Math.round(140 * d); i++) {
    const x = -0.88 + 1.76 * azar();
    agregar("ojo", x, parpadoArriba(x) * 1.38 - 0.05 + (azar() - 0.5) * 0.03, {
      zona: "pliegue",
      color: elegir([0, 4, 0]),
      nivel: Math.floor(azar() * 2),
      tam: 1.6 + azar() * 1.6,
    });
  }

  // Parte blanca del ojo (dispersa)
  for (let i = 0; i < Math.round(160 * d); i++) {
    const x = -0.95 + 1.9 * azar();
    const y = parpadoArriba(x) + (parpadoAbajo(x) - parpadoArriba(x)) * azar();
    if (x * x + y * y < 0.4 * 0.4) continue;
    agregar("ojo", x, y, { zona: "blanco", color: elegir([5, 4, 0]), nivel: 0, tam: 1.6 + azar() * 1.4 });
  }

  // Iris: anillos concéntricos
  const coloresIris = [0, 4, 2, 3];
  for (let k = 0; k < 7; k++) {
    const r = 0.18 + 0.032 * k;
    const n = Math.round(r * 170 * d);
    for (let j = 0; j < n; j++) {
      const ang = ((j + azar() * 0.5) / n) * Math.PI * 2;
      agregar("ojo", Math.cos(ang) * r, Math.sin(ang) * r, {
        zona: "iris",
        mirada: 1,
        color: coloresIris[Math.floor((ang / (Math.PI * 2)) * 4 + azar() * 0.6) % 4],
        nivel: 1 + (azar() < 0.5 ? 1 : 0),
        tam: 1.8 + azar() * 1.8,
      });
    }
  }

  // Pupila (más densa)
  for (let i = 0; i < Math.round(210 * d); i++) {
    const r = 0.16 * Math.sqrt(azar());
    const ang = azar() * Math.PI * 2;
    agregar("ojo", Math.cos(ang) * r, Math.sin(ang) * r, {
      zona: "pupila",
      mirada: 1.15,
      color: elegir([0, 0, 0, 3, 5]),
      nivel: 2,
      tam: 1.6 + azar() * 1.4,
    });
  }

  // Brillo
  for (let i = 0; i < 14; i++) {
    const ang = azar() * Math.PI * 2;
    const r = 0.045 * Math.sqrt(azar());
    agregar("ojo", -0.11 + Math.cos(ang) * r, -0.12 + Math.sin(ang) * r, {
      zona: "brillo",
      mirada: 1.05,
      color: 5,
      nivel: 2,
      tam: 2.2,
    });
  }

  // Partículas sueltas por toda la portada (ambiente)
  for (let i = 0; i < Math.round(560 * d); i++) {
    agregar("ambiente", azar(), azar(), {
      color: Math.floor(azar() * COLORES.length),
      nivel: Math.floor(azar() * 2),
      tam: 2 + azar() * 3,
    });
  }
  return lista;
}

/* `ancla`: referencia (ref) a la caja donde tiene que dibujarse el ojo.
   El lienzo puede ocupar TODA la pantalla (las partículas sueltas se reparten
   por todos lados) y el ojo se coloca en el centro de esa caja.
   Sin `ancla`, el ojo se acomoda a la derecha de una portada de pantalla completa. */
function ParticulasOjo({ ancla = null }) {
  const lienzoRef = useRef(null);

  useEffect(() => {
    const lienzo = lienzoRef.current;
    const ctx = lienzo.getContext("2d");
    const quieto = reducirMovimiento(); // sin movimiento: se dibuja una sola imagen fija

    let ancho = 0;
    let alto = 0;
    let cx = 0; // centro del ojo
    let cy = 0;
    let escala = 0; // mitad del ancho del ojo, en píxeles
    let particulas = [];
    let densidadActual = 0;
    let raton = null; // posición del cursor relativa al lienzo
    const mirada = { x: 0, y: 0 };
    let visible = true;
    let cuadro = 0;

    /* Mide el lienzo y recalcula tamaños (al cargar y al cambiar la ventana) */
    function medir() {
      const caja = lienzo.getBoundingClientRect();
      ancho = caja.width;
      alto = caja.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      lienzo.width = Math.round(ancho * dpr);
      lienzo.height = Math.round(alto * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const caja2 = ancla && ancla.current ? ancla.current.getBoundingClientRect() : null;
      if (caja2 && caja2.width > 0) {
        cx = caja2.left - caja.left + caja2.width / 2;
        cy = caja2.top - caja.top + caja2.height / 2;
        // el ojo mide 2×escala de ancho y ~0.92×escala de alto
        escala = Math.min(caja2.width * 0.44, caja2.height * 0.82);
      } else {
        const movil = ancho < 900;
        cx = movil ? ancho * 0.5 : ancho * 0.71;
        cy = movil ? Math.min(alto * 0.27, 250) : alto * 0.5;
        escala = movil ? Math.min(ancho * 0.4, 220) : Math.min(ancho * 0.245, 520);
      }

      const densidad = ancho < 600 ? 0.6 : 1;
      if (densidad !== densidadActual) {
        densidadActual = densidad;
        particulas = crearParticulas(densidad);
      }
      if (quieto) dibujar(0);
    }

    /* Dibuja un cuadro de la animación. `t` = tiempo en segundos */
    function dibujar(t) {
      ctx.clearRect(0, 0, ancho, alto);

      // 1) Hacia dónde mira el ojo
      const objetivoX = raton ? limitar((raton.x - cx) / (ancho * 0.5), -1, 1) : Math.sin(t * 0.45) * 0.55;
      const objetivoY = raton ? limitar((raton.y - cy) / (alto * 0.5), -1, 1) : Math.sin(t * 0.31 + 1) * 0.3;
      mirada.x += (objetivoX - mirada.x) * 0.06;
      mirada.y += (objetivoY - mirada.y) * 0.06;

      // 2) Parpadeo (0.3 s cada 7 s) y efecto del scroll
      const ciclo = t % 7;
      const parpadeo = ciclo > 6.7 ? Math.sin(((ciclo - 6.7) / 0.3) * Math.PI) : 0;
      const avanceScroll = quieto ? 0 : limitar(window.scrollY / (alto * 0.85), 0, 1);
      const deshacer = avanceScroll * avanceScroll; // empieza lento y acelera
      const cierre = Math.max(parpadeo, avanceScroll * 0.55);

      // 3) Un "trazo" por cada combinación de color y transparencia (más rápido)
      const trazos = Array.from({ length: COLORES.length * 3 }, () => new Path2D());

      for (const p of particulas) {
        let x;
        let y;
        if (p.tipo === "ambiente") {
          x = p.hx * ancho + Math.sin(t * 0.25 + p.fase) * 14;
          y = p.hy * alto + Math.cos(t * 0.2 + p.fase) * 14;
        } else {
          x = cx + (p.hx + mirada.x * 0.2 * p.mirada) * escala + Math.sin(t * 0.9 + p.fase) * 1.4;
          y =
            cy +
            (p.hy + mirada.y * 0.12 * p.mirada) * escala * (1 - 0.9 * cierre) +
            Math.cos(t * 0.8 + p.fase) * 1.4;
        }

        // el cursor aparta los triángulos cercanos
        let empujeX = 0;
        let empujeY = 0;
        if (raton) {
          const dx = x - raton.x;
          const dy = y - raton.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < RADIO_RATON * RADIO_RATON && d2 > 0.01) {
            const d = Math.sqrt(d2);
            const fuerza = 1 - d / RADIO_RATON;
            empujeX = (dx / d) * fuerza * fuerza * 46;
            empujeY = (dy / d) * fuerza * fuerza * 46;
          }
        }
        p.ox += (empujeX - p.ox) * 0.14;
        p.oy += (empujeY - p.oy) * 0.14;

        x += p.ox + p.dx * deshacer * 420;
        y += p.oy + p.dy * deshacer * 420;
        if (x < -20 || x > ancho + 20 || y < -20 || y > alto + 20) continue;

        // triángulo: tres puntos alrededor de (x, y), girando lentamente
        const radio = p.tam * (1 + 0.15 * Math.sin(t * 1.5 + p.fase));
        const a = p.ang + t * p.vang;
        const trazo = trazos[p.color * 3 + p.nivel];
        trazo.moveTo(x + Math.cos(a) * radio, y + Math.sin(a) * radio);
        trazo.lineTo(x + Math.cos(a + 2.094) * radio, y + Math.sin(a + 2.094) * radio);
        trazo.lineTo(x + Math.cos(a + 4.189) * radio, y + Math.sin(a + 4.189) * radio);
        trazo.closePath();
      }

      ctx.lineWidth = 1.1;
      trazos.forEach((trazo, i) => {
        ctx.globalAlpha = NIVELES[i % 3] * (1 - 0.8 * deshacer);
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
      if (!cuadro && !quieto && visible && !document.hidden) {
        cuadro = requestAnimationFrame(bucle);
      }
    }

    // Cursor
    const alMover = (e) => {
      const caja = lienzo.getBoundingClientRect();
      raton = { x: e.clientX - caja.left, y: e.clientY - caja.top };
    };
    const alSalir = () => {
      raton = null;
    };

    // Solo animar cuando la portada está a la vista
    const observador = new IntersectionObserver(([entrada]) => {
      visible = entrada.isIntersecting;
      if (visible) arrancar();
    });
    observador.observe(lienzo);

    const medidor = new ResizeObserver(medir);
    medidor.observe(lienzo);
    if (ancla && ancla.current) medidor.observe(ancla.current);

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
      observador.disconnect();
      medidor.disconnect();
      window.removeEventListener("pointermove", alMover);
      document.documentElement.removeEventListener("mouseleave", alSalir);
      window.removeEventListener("blur", alSalir);
      document.removeEventListener("visibilitychange", arrancar);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <canvas ref={lienzoRef} className="hero__lienzo" aria-hidden="true" />;
}

export default ParticulasOjo;
