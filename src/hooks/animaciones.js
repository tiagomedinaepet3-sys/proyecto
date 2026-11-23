/* ==========================================================
   hooks/animaciones.js
   Funciones reutilizables para las animaciones al hacer scroll.
   No usan librerías externas: solo JavaScript y el navegador.

   Idea general: JavaScript NO anima nada "a mano"; solo avisa al CSS
   (agregando clases o variables) y el CSS hace la animación.
   ========================================================== */
import { useEffect, useState } from "react";

/* ¿El usuario pidió "reducir movimiento" en su sistema operativo? */
export function reducirMovimiento() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/* Ejecuta `funcion` cuando se hace scroll o se cambia el tamaño de la
   ventana, pero como máximo UNA vez por cuadro (así no se traba). */
function alHacerScroll(funcion) {
  let pendiente = false;
  const manejar = () => {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(() => {
      pendiente = false;
      funcion();
    });
  };
  window.addEventListener("scroll", manejar, { passive: true });
  window.addEventListener("resize", manejar);
  manejar(); // una primera vez, al empezar
  return () => {
    window.removeEventListener("scroll", manejar);
    window.removeEventListener("resize", manejar);
  };
}

/* ----------------------------------------------------------
   1) Variables de scroll en el elemento raíz
   Escribe en el CSS:
     --scroll    → píxeles scrolleados (para el efecto parallax)
     --progreso  → de 0 a 1, cuánto de la página se recorrió
   y marca con atributos data-* si la cabecera se oculta o tiene fondo.
---------------------------------------------------------- */
export function useVariablesScroll(ref) {
  useEffect(() => {
    const raiz = ref.current;
    if (!raiz) return undefined;
    let anterior = window.scrollY;
    return alHacerScroll(() => {
      const y = window.scrollY;
      const maximo = document.documentElement.scrollHeight - window.innerHeight;
      raiz.style.setProperty("--scroll", String(Math.round(y)));
      raiz.style.setProperty("--progreso", maximo > 0 ? (y / maximo).toFixed(4) : "0");
      raiz.dataset.fondo = y > 40 ? "si" : "no";
      // la cabecera se esconde al bajar y reaparece al subir
      if (Math.abs(y - anterior) > 6) {
        raiz.dataset.cabecera = y > anterior && y > 160 ? "oculta" : "visible";
        anterior = y;
      }
    });
  }, [ref]);
}

/* ----------------------------------------------------------
   2) Revelar al entrar en pantalla
   Todo elemento con el atributo data-revelar recibe la clase
   "visible" cuando aparece en pantalla. El CSS decide qué animación
   hace (subir, máscara, palabras...).
   Si el navegador no soporta la animación (o el usuario pidió menos
   movimiento), se muestra todo de entrada.
---------------------------------------------------------- */
export function useRevelar(ref) {
  useEffect(() => {
    const raiz = ref.current;
    if (!raiz) return undefined;
    const elementos = raiz.querySelectorAll("[data-revelar]");

    if (reducirMovimiento() || !("IntersectionObserver" in window)) {
      elementos.forEach((el) => el.classList.add("visible"));
      return undefined;
    }

    raiz.dataset.anim = "si"; // recién ahora el CSS oculta los elementos
    const observador = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((entrada) => {
          if (entrada.isIntersecting) {
            entrada.target.classList.add("visible");
            observador.unobserve(entrada.target); // se revela una sola vez
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
    );
    elementos.forEach((el) => observador.observe(el));
    return () => observador.disconnect();
  }, [ref]);
}

/* ----------------------------------------------------------
   3) ¿Ya se vio este elemento? (devuelve true la primera vez)
---------------------------------------------------------- */
export function useVisible(ref, umbral = 0.4) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (reducirMovimiento() || !("IntersectionObserver" in window)) {
      setVisible(true);
      return undefined;
    }
    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (entrada.isIntersecting) {
          setVisible(true);
          observador.disconnect();
        }
      },
      { threshold: umbral }
    );
    observador.observe(el);
    return () => observador.disconnect();
  }, [ref, umbral]);
  return visible;
}

/* ----------------------------------------------------------
   4) Contador animado: sube de 0 hasta `objetivo` cuando `activo` es true
---------------------------------------------------------- */
export function useContador(objetivo, activo, duracion = 1600) {
  const [valor, setValor] = useState(0);
  useEffect(() => {
    if (!activo) return undefined;
    if (reducirMovimiento()) {
      setValor(objetivo);
      return undefined;
    }
    let cuadro;
    let inicio;
    const paso = (ahora) => {
      if (!inicio) inicio = ahora;
      const avance = Math.min((ahora - inicio) / duracion, 1);
      const suavizado = 1 - Math.pow(1 - avance, 3); // frena al final
      setValor(Math.round(objetivo * suavizado));
      if (avance < 1) cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro);
  }, [objetivo, activo, duracion]);
  return valor;
}

/* ----------------------------------------------------------
   5) Elemento que está en el centro de la pantalla
   Devuelve el índice del hijo (según `selector`) que cruza el centro
   de la ventana. Sirve para la historia de pasos y la lista de
   elementos reconocibles.
---------------------------------------------------------- */
export function useElementoCentral(ref, selector, inicial = 0) {
  const [indice, setIndice] = useState(inicial);
  useEffect(() => {
    const contenedor = ref.current;
    if (!contenedor || !("IntersectionObserver" in window)) return undefined;
    const elementos = Array.from(contenedor.querySelectorAll(selector));
    const observador = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((entrada) => {
          if (entrada.isIntersecting) setIndice(elementos.indexOf(entrada.target));
        });
      },
      { rootMargin: "-45% 0px -45% 0px" } // franja del 10 % en el centro
    );
    elementos.forEach((el) => observador.observe(el));
    return () => observador.disconnect();
  }, [ref, selector]);
  return indice;
}

/* ----------------------------------------------------------
   6) Texto que se "enciende" palabra por palabra al scrollear
   Cada palabra debe tener el atributo data-palabra. Se les agrega la
   clase "on" a medida que el párrafo avanza por la pantalla.
---------------------------------------------------------- */
export function useLlenadoTexto(ref) {
  useEffect(() => {
    const parrafo = ref.current;
    if (!parrafo) return undefined;
    const palabras = parrafo.querySelectorAll("[data-palabra]");
    if (reducirMovimiento()) {
      palabras.forEach((p) => p.classList.add("on"));
      return undefined;
    }
    return alHacerScroll(() => {
      const caja = parrafo.getBoundingClientRect();
      const alto = window.innerHeight;
      const avance = Math.min(1, Math.max(0, (alto * 0.8 - caja.top) / (caja.height + alto * 0.35)));
      const encendidas = Math.round(avance * palabras.length);
      palabras.forEach((p, i) => p.classList.toggle("on", i < encendidas));
    });
  }, [ref]);
}

/* ----------------------------------------------------------
   7) Sección activa (para resaltar el enlace del menú)
---------------------------------------------------------- */
export function useSeccionActiva(ids) {
  const [activa, setActiva] = useState("");
  useEffect(() => {
    return alHacerScroll(() => {
      const referencia = window.innerHeight * 0.4;
      let encontrada = "";
      ids.forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        const caja = el.getBoundingClientRect();
        if (caja.top <= referencia && caja.bottom > referencia) encontrada = id;
      });
      setActiva(encontrada);
    });
  }, [ids]);
  return activa;
}

/* ----------------------------------------------------------
   8) Marquesina que acelera cuando scrolleás rápido
   Busca las filas `.marquesina__fila` y cambia la velocidad de su
   animación CSS según qué tan rápido se mueve el scroll.
---------------------------------------------------------- */
export function useVelocidadMarquesina(ref) {
  useEffect(() => {
    const contenedor = ref.current;
    if (!contenedor || reducirMovimiento()) return undefined;
    const animaciones = Array.from(contenedor.querySelectorAll(".marquesina__fila"))
      .map((fila) => (fila.getAnimations ? fila.getAnimations()[0] : null))
      .filter(Boolean);
    if (!animaciones.length) return undefined;

    let y0 = window.scrollY;
    let velocidad = 0;
    let tasa = 1;
    let cuadro;
    const paso = () => {
      const y = window.scrollY;
      velocidad = velocidad * 0.92 + (y - y0) * 0.08; // promedio suave
      y0 = y;
      const nueva = 1 + Math.min(Math.abs(velocidad) * 0.5, 10);
      if (Math.abs(nueva - tasa) > 0.02) {
        tasa = nueva;
        animaciones.forEach((a) => a.updatePlaybackRate(nueva));
      }
      cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro);
  }, [ref]);
}

/* ----------------------------------------------------------
   9) Botón "magnético": se inclina levemente hacia el cursor
---------------------------------------------------------- */
export function useMagnetico(ref) {
  useEffect(() => {
    const el = ref.current;
    if (!el || reducirMovimiento()) return undefined;
    if (!window.matchMedia("(hover: hover)").matches) return undefined; // no en pantallas táctiles
    const mover = (e) => {
      const caja = el.getBoundingClientRect();
      const dx = (e.clientX - (caja.left + caja.width / 2)) / caja.width;
      const dy = (e.clientY - (caja.top + caja.height / 2)) / caja.height;
      el.style.transform = `translate(${dx * 12}px, ${dy * 10}px)`;
    };
    const salir = () => {
      el.style.transform = "";
    };
    el.addEventListener("pointermove", mover);
    el.addEventListener("pointerleave", salir);
    return () => {
      el.removeEventListener("pointermove", mover);
      el.removeEventListener("pointerleave", salir);
    };
  }, [ref]);
}
