/* ==========================================================
   motor/expresiones.js — expresiones de los ojos
   Cada expresión es un conjunto de números que DosOjos dibuja y suaviza
   (los ojos pasan de una expresión a otra sin saltos):

     apertura     cuánto se abren los ojos (1 = normal, menos = entrecerrados, más = muy abiertos)
     inclinacion  inclinación de los párpados: positivo = serio/enojado (la punta cerca de
                  la nariz baja); negativo = duda/tristeza (esa punta sube)
     iris         tamaño del iris y la pupila (1 = normal)
     seguir       cuánto siguen al cursor (0 a 1)
     vagar        cuánto miran a su alrededor por su cuenta (0 a 1)
     frente       cuánto miran de frente, "a la persona" (0 a 1)
     vertical     sesgo de la mirada (negativo = arriba, positivo = abajo)
     asimetria    un ojo más cerrado que el otro (0 a 1)
     brillo       intensidad de las partículas
     ritmo        frecuencia de parpadeo (1 = normal, 0 = casi no parpadean)

   Modo AUTOMÁTICO: la expresión depende de la CERTEZA que informa el modelo.
   Recordá que es la confianza del modelo, no una precisión comprobada.
     - no ve nada relevante     → relajados
     - certeza baja a media     → dudando (cejas "preocupadas", un ojo más cerrado, mirada que vaga)
     - certeza que va subiendo  → enfocando (se entrecierran, el iris se contrae, miran de frente)
     - supera el umbral         → enfocados (y cuanto más cerca de 100 %, más cerrados y nítidos)
========================================================== */

const limitar = (v, min, max) => Math.min(max, Math.max(min, v));

export const CLAVES = ["apertura", "inclinacion", "iris", "seguir", "vagar", "frente", "vertical", "asimetria", "brillo", "ritmo"];

const BASE = { apertura: 1, inclinacion: 0, iris: 1, seguir: 1, vagar: 1, frente: 0, vertical: 0, asimetria: 0, brillo: 1, ritmo: 1 };
const con = (cambios) => ({ ...BASE, ...cambios });

export const EXPRESIONES = {
  neutral: {
    nombre: "Neutral",
    descripcion: "Ojos normales: siguen el cursor y miran a su alrededor.",
    params: con({}),
  },
  enfocado: {
    nombre: "Enfocado",
    descripcion: "Entrecerrados, el iris se contrae y miran de frente.",
    params: con({ apertura: 0.66, inclinacion: 0.25, iris: 0.78, seguir: 0.3, vagar: 0, frente: 0.8, brillo: 1.2, ritmo: 0.5 }),
  },
  alerta: {
    nombre: "Alerta",
    descripcion: "Muy abiertos y atentos, con el iris chico.",
    params: con({ apertura: 1.12, inclinacion: 0.05, iris: 0.7, seguir: 1, vagar: 0.2, frente: 0.2, brillo: 1.25, ritmo: 0.6 }),
  },
  sorpresa: {
    nombre: "Sorpresa",
    descripcion: "Abiertos al máximo, miran de frente y casi no parpadean.",
    params: con({ apertura: 1.3, inclinacion: -0.15, iris: 1.25, seguir: 0.4, vagar: 0, frente: 1, brillo: 1.2, ritmo: 0.2 }),
  },
  curioso: {
    nombre: "Curioso",
    descripcion: "Un ojo más abierto que el otro, mirando hacia arriba.",
    params: con({ apertura: 0.95, inclinacion: -0.1, seguir: 0.6, vagar: 0.5, vertical: -0.35, asimetria: 0.45 }),
  },
  duda: {
    nombre: "Duda",
    descripcion: "Párpados caídos hacia afuera y la mirada que vaga.",
    params: con({ apertura: 0.85, inclinacion: -0.45, seguir: 0.2, vagar: 1, vertical: 0.1, asimetria: 0.25 }),
  },
  sueno: {
    nombre: "Sueño",
    descripcion: "Casi cerrados, quietos y con poco brillo.",
    params: con({ apertura: 0.32, inclinacion: -0.2, iris: 1.05, seguir: 0.15, vagar: 0.3, brillo: 0.7, ritmo: 0.35 }),
  },
  serio: {
    nombre: "Serio",
    descripcion: "Párpados inclinados hacia la nariz, mirada firme.",
    params: con({ apertura: 0.72, inclinacion: 0.55, iris: 0.9, seguir: 0.5, vagar: 0, frente: 0.5 }),
  },
};

export const ORDEN_EXPRESIONES = ["neutral", "enfocado", "alerta", "sorpresa", "curioso", "duda", "sueno", "serio"];

const RELAJADO = con({ apertura: 0.92, brillo: 0.9 });
const ENFOCADO = EXPRESIONES.enfocado.params;
const ID_AUTO = "auto";

export function expresionValida(id) {
  return id === ID_AUTO || Boolean(EXPRESIONES[id]);
}

/* Expresión que corresponde a una certeza (0 a 1). `umbral` es el que usa el filtro de eventos. */
function expresionAutomatica(certeza, detectado, umbral) {
  if (!detectado) return { params: RELAJADO, etiqueta: "Relajados" };

  const t = limitar((certeza - 0.25) / (umbral - 0.25), 0, 1); // 0 = poca certeza, 1 = justo en el umbral
  const e = t * t * (3 - 2 * t); // transición suave
  const duda = Math.sin(Math.PI * t); // la duda es mayor a mitad de camino
  const u = limitar((certeza - umbral) / (1 - umbral), 0, 1); // 0 = justo en el umbral, 1 = certeza total

  const p = {};
  CLAVES.forEach((k) => {
    p[k] = RELAJADO[k] + (ENFOCADO[k] - RELAJADO[k]) * e;
  });
  p.inclinacion += -0.45 * duda;
  p.asimetria += 0.3 * duda;
  p.vertical += 0.1 * duda;
  p.apertura -= 0.06 * u;
  p.iris -= 0.08 * u;
  p.brillo += 0.1 * u;

  let etiqueta = "Atentos";
  if (certeza >= umbral) etiqueta = "Enfocados";
  else if (t > 0.6) etiqueta = "Enfocando";
  else if (t > 0) etiqueta = "Dudando";
  return { params: p, etiqueta };
}

/* `id`: "auto" o el id de una expresión. Devuelve { params, etiqueta }. */
export function resolverExpresion(id, certeza, detectado, umbral) {
  if (id !== ID_AUTO && EXPRESIONES[id]) return { params: EXPRESIONES[id].params, etiqueta: EXPRESIONES[id].nombre };
  return expresionAutomatica(certeza, detectado, umbral);
}
