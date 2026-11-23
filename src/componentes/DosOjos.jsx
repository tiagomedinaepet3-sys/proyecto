import { useEffect, useRef } from "react";
import { reducirMovimiento } from "../hooks/animaciones";
import { COLORES, NIVELES, RADIO_RATON, crearParticulas, limitar } from "./ParticulasOjo";
import { CLAVES, resolverExpresion } from "../motor/expresiones";
import { puntosDeForma } from "../motor/formasPupila";
import { lecturaOjos } from "../motor/controlesOjos";

/* ==========================================================
   <DosOjos />
   Los dos ojos de partículas de la pantalla de las personas. Usa las mismas
   partículas que el ojo del inicio (ParticulasOjo), pero dibuja dos ojos,
   cambia de expresión y puede mostrar una silueta en la pupila.

   Props:
     ancla   → ref de la caja donde se dibujan los ojos (el lienzo ocupa toda
               la pantalla y los ojos se acomodan dentro de esa caja).
     estado  → ref con un objeto que la pantalla va actualizando:
                 apertura   0..1  estado del sistema (cargando = entrecerrados, error = casi cerrados)
                 expresion  "auto" o id de una expresión (motor/expresiones.js)
                 forma      "auto" o id de una forma de pupila (motor/formasPupila.js)
                 formaAuto  id de la forma que corresponde a lo que ve (se usa si forma = "auto")
                 certeza    0..1  confianza del modelo en lo que ve
                 detectado  true si el modelo ve algo relevante
                 umbral     umbral de confianza del filtro de eventos
                 parpadeos  contador: cada vez que sube, los ojos parpadean
                 saliendo   true = los ojos se deshacen (al volver al inicio)
   Se usa un ref (y no estado de React) para no redibujar el componente
   decenas de veces por segundo.

   Animación de entrada: las partículas llegan desde afuera hacia su lugar
   mientras los párpados se abren. Es la continuación de la transición que
   empieza en el inicio (el ojo se acerca hasta llenar la pantalla).
========================================================== */

const DURACION_ENTRADA = 1.7; // segundos
const DURACION_SALIDA = 0.75;
const RADIO_FORMA = 0.33; // tamaño de la silueta, en unidades del ojo (el iris llega a ~0.37)

const suavizar = (t) => 1 - Math.pow(1 - t, 3); // arranca rápido y frena al llegar

function DosOjos({ ancla, estado }) {
  const lienzoRef = useRef(null);

  useEffect(() => {
    const lienzo = lienzoRef.current;
    const ctx = lienzo.getContext("2d");
    const quieto = reducirMovimiento();

    let ancho = 0;
    let alto = 0;
    let escala = 0; // mitad del ancho de cada ojo, en píxeles
    let centros = []; // [{x, y}, {x, y}]
    let ojos = []; // partículas de cada ojo (cada uno tiene las suyas)
    let pupilas = []; // las partículas de pupila de cada ojo
    let ambiente = []; // partículas sueltas de toda la pantalla
    let densidadActual = 0;
    let raton = null;
    const mirada = { x: 0, y: 0 };
    let apertura = quieto ? 1 : 0; // apertura del sistema, suavizada
    const actual = {}; // parámetros de expresión suavizados
    let paramsListos = false;
    let formaAplicada = null; // forma cuyos puntos ya se repartieron
    let faseParpadeo = 0;
    let parpadeosVistos = 0;
    let inicioParpadeoManual = -10;
    let anterior = null;
    let inicio = null; // momento del primer cuadro
    let inicioSalida = null;
    let cuadro = 0;
    let idQuieto = 0;

    function medir() {
      const caja = lienzo.getBoundingClientRect();
      ancho = caja.width;
      alto = caja.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      lienzo.width = Math.round(ancho * dpr);
      lienzo.height = Math.round(alto * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const a = ancla && ancla.current ? ancla.current.getBoundingClientRect() : caja;
      const cx = a.left - caja.left + a.width / 2;
      const cy = a.top - caja.top + a.height / 2;
      if (a.height > a.width * 1.1) {
        // pantalla vertical (celular): un ojo arriba del otro
        escala = Math.min(a.width * 0.4, a.height * 0.22);
        centros = [
          { x: cx, y: cy - escala * 1.05 },
          { x: cx, y: cy + escala * 1.05 },
        ];
      } else {
        // pantalla horizontal: uno al lado del otro
        escala = Math.min(a.width * 0.19, a.height * 0.85);
        centros = [
          { x: cx - escala * 1.15, y: cy },
          { x: cx + escala * 1.15, y: cy },
        ];
      }

      const densidad = ancho < 600 ? 0.6 : 1;
      if (densidad !== densidadActual) {
        densidadActual = densidad;
        const a1 = crearParticulas(densidad, 7);
        const a2 = crearParticulas(densidad, 19); // otra semilla: los dos ojos no son idénticos
        ojos = [a1.filter((p) => p.tipo === "ojo"), a2.filter((p) => p.tipo === "ojo")];
        ambiente = a1.filter((p) => p.tipo === "ambiente");
        pupilas = ojos.map((lista) => lista.filter((p) => p.zona === "pupila"));
        // posición actual de cada partícula de pupila (cambia cuando se pasa a una silueta)
        pupilas.forEach((lista) =>
          lista.forEach((p) => {
            p.fx = p.hx;
            p.fy = p.hy;
            p.tx = p.hx;
            p.ty = p.hy;
            p.tcolor = p.color;
            p.vel = 0.05 + 0.07 * (p.fase / (Math.PI * 2)); // cada partícula llega a su ritmo
          })
        );
        formaAplicada = null;
      }
      if (quieto) dibujar(0);
    }

    /* Reparte las partículas de la pupila sobre la silueta elegida */
    function aplicarForma(id) {
      formaAplicada = id;
      const puntos = id === "normal" ? null : puntosDeForma(id, pupilas[0].length);
      pupilas.forEach((lista) =>
        lista.forEach((p, j) => {
          if (!puntos) {
            p.tx = p.hx;
            p.ty = p.hy;
            p.tcolor = p.color;
          } else {
            const q = puntos[j % puntos.length];
            p.tx = q.x * RADIO_FORMA;
            p.ty = q.y * RADIO_FORMA;
            p.tcolor = q.k === "borde" ? 5 : 0; // borde blanco, relleno violeta
          }
          if (quieto) {
            p.fx = p.tx;
            p.fy = p.ty;
          }
        })
      );
    }

    function dibujar(t) {
      ctx.clearRect(0, 0, ancho, alto);
      const est = (estado && estado.current) || {};
      const dt = anterior === null ? 0.016 : Math.min(0.1, Math.max(0, t - anterior));
      anterior = t;

      // --- progreso de la entrada y de la salida ---
      if (inicio === null) inicio = t;
      const entrada = quieto ? 1 : suavizar(limitar((t - inicio) / DURACION_ENTRADA, 0, 1));
      let dispersion = (1 - entrada) * (1 - entrada);
      if (est.saliendo && !quieto) {
        if (inicioSalida === null) inicioSalida = t;
        const s = limitar((t - inicioSalida) / DURACION_SALIDA, 0, 1);
        dispersion = Math.max(dispersion, s * s);
      }

      // --- expresión: se calcula la que corresponde y se suaviza ---
      const umbral = est.umbral || 0.8;
      const { params, etiqueta } = resolverExpresion(est.expresion || "auto", est.certeza || 0, Boolean(est.detectado), umbral);
      CLAVES.forEach((k) => {
        actual[k] = !paramsListos || quieto ? params[k] : actual[k] + (params[k] - actual[k]) * 0.06;
      });
      paramsListos = true;
      const objetivoApertura = est.apertura === undefined ? 1 : est.apertura;
      apertura += (objetivoApertura - apertura) * 0.05;

      // --- silueta de la pupila ---
      const formaId = est.forma && est.forma !== "auto" ? est.forma : est.formaAuto || "normal";
      if (pupilas.length && formaId !== formaAplicada) aplicarForma(formaId);
      const conSilueta = formaAplicada !== null && formaAplicada !== "normal";
      lecturaOjos.etiqueta = etiqueta;
      lecturaOjos.forma = formaAplicada || "normal";

      // --- hacia dónde miran ---
      const mx = (centros[0].x + centros[centros.length - 1].x) / 2;
      const my = (centros[0].y + centros[centros.length - 1].y) / 2;
      const haciaCursorX = raton ? limitar((raton.x - mx) / (ancho * 0.5), -1, 1) : 0;
      const haciaCursorY = raton ? limitar((raton.y - my) / (alto * 0.5), -1, 1) : 0;
      let objetivoX = actual.seguir * haciaCursorX + actual.vagar * Math.sin(t * 0.45) * 0.55;
      let objetivoY = actual.seguir * haciaCursorY + actual.vagar * Math.sin(t * 0.31 + 1) * 0.3 + actual.vertical;
      objetivoX *= 1 - 0.85 * actual.frente;
      objetivoY = objetivoY * (1 - 0.85 * actual.frente) + actual.vertical * 0.85 * actual.frente;
      mirada.x += (objetivoX - mirada.x) * 0.06;
      mirada.y += (objetivoY - mirada.y) * 0.06;

      // --- parpadeo (automático según el ritmo, y manual desde el monitoreo) ---
      faseParpadeo += dt * actual.ritmo;
      const ciclo = faseParpadeo % 6;
      let parpadeo = ciclo > 5.7 ? Math.sin(((ciclo - 5.7) / 0.3) * Math.PI) : 0;
      if ((est.parpadeos || 0) !== parpadeosVistos) {
        parpadeosVistos = est.parpadeos || 0;
        inicioParpadeoManual = t;
      }
      const u = (t - inicioParpadeoManual) / 0.38;
      if (u >= 0 && u <= 1) parpadeo = Math.max(parpadeo, Math.sin(u * Math.PI));

      // --- tamaño vertical de cada ojo ---
      const escalaY = [0, 1].map((k) => {
        const asimetria = k === 0 ? 1 + actual.asimetria * 0.1 : 1 - actual.asimetria * 0.45;
        const ap = limitar(actual.apertura * apertura * asimetria, 0, 1.4);
        return Math.max(0.06, (0.1 + 0.9 * ap) * (1 - 0.92 * parpadeo));
      });

      const trazos = Array.from({ length: COLORES.length * 3 }, () => new Path2D());

      function agregarTriangulo(p, x, y, t, color, tam) {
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
        x += p.ox + p.dx * dispersion * 460;
        y += p.oy + p.dy * dispersion * 460;
        if (x < -20 || x > ancho + 20 || y < -20 || y > alto + 20) return;
        const radio = tam * (1 + 0.15 * Math.sin(t * 1.5 + p.fase));
        const a = p.ang + t * p.vang;
        const trazo = trazos[color * 3 + p.nivel];
        trazo.moveTo(x + Math.cos(a) * radio, y + Math.sin(a) * radio);
        trazo.lineTo(x + Math.cos(a + 2.094) * radio, y + Math.sin(a + 2.094) * radio);
        trazo.lineTo(x + Math.cos(a + 4.189) * radio, y + Math.sin(a + 4.189) * radio);
        trazo.closePath();
      }

      // partículas sueltas por toda la pantalla
      for (const p of ambiente) {
        agregarTriangulo(p, p.hx * ancho + Math.sin(t * 0.25 + p.fase) * 14, p.hy * alto + Math.cos(t * 0.2 + p.fase) * 14, t, p.color, p.tam);
      }

      // los dos ojos
      ojos.forEach((particulas, k) => {
        const c = centros[k];
        for (const p of particulas) {
          const zona = p.zona;
          const esPupila = zona === "pupila";
          if (zona === "brillo" && conSilueta) continue; // el brillito se oculta si hay silueta

          let hx = p.hx;
          let hy = p.hy;
          if (esPupila) {
            // la pupila viaja hacia su lugar en la silueta
            p.fx += (p.tx - p.fx) * p.vel;
            p.fy += (p.ty - p.fy) * p.vel;
            hx = p.fx;
            hy = p.fy;
          }

          // el iris se contrae o se dilata (la silueta, bastante menos)
          let sc = 1;
          if (p.mirada > 0) sc = esPupila && conSilueta ? 1 + (actual.iris - 1) * 0.4 : actual.iris;

          // inclinación de los párpados: la punta cercana a la nariz sube o baja
          let inclinar = 0;
          if (zona === "arriba" || zona === "pliegue") {
            const cercaDeLaNariz = k === 0 ? p.hx : -p.hx; // -1 (lado de la oreja) a 1 (lado de la nariz)
            inclinar = actual.inclinacion * 0.3 * cercaDeLaNariz;
          }

          const x = c.x + (hx * sc + mirada.x * 0.2 * p.mirada) * escala + Math.sin(t * 0.9 + p.fase) * 1.4;
          const y = c.y + (hy * sc + inclinar + mirada.y * 0.12 * p.mirada) * escala * escalaY[k] + Math.cos(t * 0.8 + p.fase) * 1.4;

          const color = esPupila && conSilueta ? p.tcolor : p.color;
          const tam = esPupila && conSilueta ? p.tam * 1.25 : p.tam;
          agregarTriangulo(p, x, y, t, color, tam);
        }
      });

      ctx.lineWidth = 1.1;
      trazos.forEach((trazo, i) => {
        ctx.globalAlpha = Math.min(1, NIVELES[i % 3] * actual.brillo) * (1 - 0.85 * dispersion);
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
    if (ancla && ancla.current) medidor.observe(ancla.current);

    if (!quieto) {
      window.addEventListener("pointermove", alMover);
      document.documentElement.addEventListener("mouseleave", alSalir);
      window.addEventListener("blur", alSalir);
      document.addEventListener("visibilitychange", arrancar);
    } else {
      // sin movimiento: no hay animación, pero la imagen se actualiza cuando cambia la expresión
      idQuieto = setInterval(() => dibujar(0), 500);
    }
    medir();
    arrancar();

    return () => {
      cancelAnimationFrame(cuadro);
      clearInterval(idQuieto);
      medidor.disconnect();
      window.removeEventListener("pointermove", alMover);
      document.documentElement.removeEventListener("mouseleave", alSalir);
      window.removeEventListener("blur", alSalir);
      document.removeEventListener("visibilitychange", arrancar);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <canvas ref={lienzoRef} className="ojos__lienzo" aria-hidden="true" />;
}

export default DosOjos;
