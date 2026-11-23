/* ==========================================================
   motor/formasPupila.js — siluetas que pueden aparecer en la pupila
   Cada forma se describe con figuras simples en un cuadrado de -1 a 1:
     { t: "poli", p: [[x, y], ...], rel }   polígono cerrado
     { t: "lin",  p: [[x, y], ...] }        línea abierta
     { t: "circ", c: [x, y], r, rel }       círculo
     { t: "rect", x, y, w, h, rel }         rectángulo
   `rel: true` = además del borde se rellena de partículas.
   Para agregar una forma nueva: sumá una entrada a FORMAS y su id a ORDEN_FORMAS.
========================================================== */

export const FORMAS = {
  normal: {
    nombre: "Normal",
    descripcion: "La pupila redonda de siempre.",
    prim: [{ t: "circ", c: [0, 0], r: 0.8, rel: true }],
  },
  persona: {
    nombre: "Persona",
    descripcion: "Cabeza y hombros.",
    prim: [
      { t: "circ", c: [0, -0.42], r: 0.3, rel: true },
      {
        t: "poli",
        rel: true,
        p: [[-0.85, 0.85], [-0.8, 0.45], [-0.55, 0.22], [-0.25, 0.12], [0.25, 0.12], [0.55, 0.22], [0.8, 0.45], [0.85, 0.85]],
      },
    ],
  },
  objeto: {
    nombre: "Objeto",
    descripcion: "Un cubo.",
    prim: [
      { t: "poli", rel: true, p: [[0, -0.9], [0.78, -0.45], [0, 0], [-0.78, -0.45]] },
      { t: "poli", p: [[0, 0], [0.78, -0.45], [0.78, 0.45], [0, 0.9]] },
      { t: "poli", p: [[0, 0], [-0.78, -0.45], [-0.78, 0.45], [0, 0.9]] },
    ],
  },
  movimiento: {
    nombre: "Movimiento",
    descripcion: "Tres flechas hacia la derecha.",
    prim: [-0.95, -0.35, 0.25].map((x0) => ({
      t: "poli",
      rel: true,
      p: [[x0, -0.6], [x0 + 0.35, -0.6], [x0 + 0.8, 0], [x0 + 0.35, 0.6], [x0, 0.6], [x0 + 0.45, 0]],
    })),
  },
  qr: {
    nombre: "Código QR",
    descripcion: "Los tres cuadrados de un código QR y unos puntos.",
    prim: [
      { t: "rect", x: -0.9, y: -0.9, w: 0.6, h: 0.6 },
      { t: "rect", x: -0.74, y: -0.74, w: 0.28, h: 0.28, rel: true },
      { t: "rect", x: 0.3, y: -0.9, w: 0.6, h: 0.6 },
      { t: "rect", x: 0.46, y: -0.74, w: 0.28, h: 0.28, rel: true },
      { t: "rect", x: -0.9, y: 0.3, w: 0.6, h: 0.6 },
      { t: "rect", x: -0.74, y: 0.46, w: 0.28, h: 0.28, rel: true },
      { t: "rect", x: 0.3, y: 0.3, w: 0.2, h: 0.2, rel: true },
      { t: "rect", x: 0.62, y: 0.3, w: 0.2, h: 0.2, rel: true },
      { t: "rect", x: 0.46, y: 0.62, w: 0.2, h: 0.2, rel: true },
      { t: "rect", x: -0.1, y: -0.1, w: 0.2, h: 0.2, rel: true },
    ],
  },
  obstaculo: {
    nombre: "Obstáculo",
    descripcion: "Triángulo de advertencia con un signo de exclamación.",
    prim: [
      { t: "poli", p: [[0, -0.9], [0.95, 0.8], [-0.95, 0.8]] },
      { t: "rect", x: -0.08, y: -0.3, w: 0.16, h: 0.6, rel: true },
      { t: "circ", c: [0, 0.52], r: 0.1, rel: true },
    ],
  },
};

export const ORDEN_FORMAS = ["normal", "persona", "objeto", "movimiento", "qr", "obstaculo"];

export function formaValida(id) {
  return id === "auto" || Boolean(FORMAS[id]);
}

/* ---------- Reparto de partículas sobre la forma ---------- */

function generador(semilla) {
  let a = semilla;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Lista de puntos [x, y] del contorno de una figura (cerrado o no) */
function contorno(f) {
  if (f.t === "rect") {
    return { puntos: [[f.x, f.y], [f.x + f.w, f.y], [f.x + f.w, f.y + f.h], [f.x, f.y + f.h]], cerrado: true };
  }
  if (f.t === "poli") return { puntos: f.p, cerrado: true };
  if (f.t === "lin") return { puntos: f.p, cerrado: false };
  return null; // círculo: se trata aparte
}

function areaPoligono(p) {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const [x1, y1] = p[i];
    const [x2, y2] = p[(i + 1) % p.length];
    a += x1 * y2 - x2 * y1;
  }
  return Math.abs(a) / 2;
}

function dentro(p, x, y) {
  let d = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i];
    const [xj, yj] = p[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d;
  }
  return d;
}

const cache = new Map();

/* Devuelve `n` puntos { x, y, k } con k = "borde" | "relleno".
   Siempre da el mismo resultado para el mismo (id, n). */
export function puntosDeForma(id, n) {
  const clave = `${id}:${n}`;
  if (cache.has(clave)) return cache.get(clave);

  const azar = generador(11);
  const figuras = FORMAS[id].prim;

  // Bordes: cada tramo con su largo
  const tramos = [];
  let largoTotal = 0;
  figuras.forEach((f) => {
    if (f.t === "circ") {
      const largo = 2 * Math.PI * f.r;
      tramos.push({ circ: f, largo });
      largoTotal += largo;
      return;
    }
    const { puntos, cerrado } = contorno(f);
    const cuantos = cerrado ? puntos.length : puntos.length - 1;
    for (let i = 0; i < cuantos; i++) {
      const a = puntos[i];
      const b = puntos[(i + 1) % puntos.length];
      const largo = Math.hypot(b[0] - a[0], b[1] - a[1]);
      tramos.push({ a, b, largo });
      largoTotal += largo;
    }
  });

  // Rellenos: cada figura con su área
  const rellenos = [];
  let areaTotal = 0;
  figuras.forEach((f) => {
    if (!f.rel) return;
    let area;
    if (f.t === "circ") area = Math.PI * f.r * f.r;
    else area = areaPoligono(contorno(f).puntos);
    rellenos.push({ f, area });
    areaTotal += area;
  });

  const nRelleno = rellenos.length ? Math.round(n * 0.45) : 0;
  const nBorde = n - nRelleno;
  const puntos = [];

  for (let i = 0; i < nBorde; i++) {
    let r = ((i + azar() * 0.6) / nBorde) * largoTotal;
    const tramo = tramos.find((t) => (r -= t.largo) <= 0) || tramos[tramos.length - 1];
    const u = tramo.largo > 0 ? 1 + r / tramo.largo : 0;
    let x;
    let y;
    if (tramo.circ) {
      const ang = u * Math.PI * 2;
      x = tramo.circ.c[0] + Math.cos(ang) * tramo.circ.r;
      y = tramo.circ.c[1] + Math.sin(ang) * tramo.circ.r;
    } else {
      x = tramo.a[0] + (tramo.b[0] - tramo.a[0]) * u;
      y = tramo.a[1] + (tramo.b[1] - tramo.a[1]) * u;
    }
    puntos.push({ x: x + (azar() - 0.5) * 0.03, y: y + (azar() - 0.5) * 0.03, k: "borde" });
  }

  rellenos.forEach(({ f, area }, idx) => {
    const cuantos = idx === rellenos.length - 1 ? nRelleno - puntos.filter((p) => p.k === "relleno").length : Math.round((nRelleno * area) / areaTotal);
    for (let i = 0; i < cuantos; i++) {
      if (f.t === "circ") {
        const ang = azar() * Math.PI * 2;
        const rr = f.r * Math.sqrt(azar());
        puntos.push({ x: f.c[0] + Math.cos(ang) * rr, y: f.c[1] + Math.sin(ang) * rr, k: "relleno" });
      } else {
        const poli = contorno(f).puntos;
        const xs = poli.map((q) => q[0]);
        const ys = poli.map((q) => q[1]);
        const x0 = Math.min(...xs);
        const x1 = Math.max(...xs);
        const y0 = Math.min(...ys);
        const y1 = Math.max(...ys);
        for (let intento = 0; intento < 40; intento++) {
          const x = x0 + (x1 - x0) * azar();
          const y = y0 + (y1 - y0) * azar();
          if (dentro(poli, x, y)) {
            puntos.push({ x, y, k: "relleno" });
            break;
          }
        }
      }
    }
  });

  // Por si el redondeo dejó puntos de más o de menos
  while (puntos.length < n) puntos.push({ ...puntos[puntos.length % Math.max(1, puntos.length)] });
  puntos.length = n;
  cache.set(clave, puntos);
  return puntos;
}
