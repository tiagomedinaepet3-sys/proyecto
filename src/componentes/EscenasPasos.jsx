/* ==========================================================
   EscenasPasos.jsx
   Cinco ilustraciones animadas, una por cada paso de "Cómo analiza".
   Están dibujadas con HTML y CSS (las animaciones están en Inicio.css).
   OJO: son ejemplos ilustrativos del funcionamiento previsto, no
   resultados reales del sistema.
========================================================== */

/* ---------- 1. Captura: un fotograma hecho de píxeles ---------- */
const COLUMNAS = 16;
const FILAS = 12;

/* Cada píxel es más claro si cae dentro de una silueta (cabeza + hombros) */
function brilloPixel(i) {
  const x = i % COLUMNAS;
  const y = Math.floor(i / COLUMNAS);
  const enCabeza = (x - 7.5) ** 2 + (y - 4) ** 2 < 2.4 ** 2;
  const enTorso = ((x - 7.5) / 4.6) ** 2 + ((y - 10.2) / 3.4) ** 2 < 1;
  const ruido = ((i * 37 + x * 11 + y * 7) % 10) / 10;
  if (enCabeza || enTorso) return 0.5 + ruido * 0.35;
  return 0.05 + ruido * 0.17;
}

function EscenaCaptura() {
  return (
    <div className="escena">
      <p className="escena__rotulo">Paso 01 · Captura</p>
      <div className="captura__marco" aria-hidden="true">
        {Array.from({ length: COLUMNAS * FILAS }, (_, i) => (
          <span
            key={i}
            className="captura__pixel"
            style={{ "--o": brilloPixel(i), "--d": ((i * 13) % 17) / 17 }}
          />
        ))}
        <span className="captura__barrido" />
      </div>
      <p className="escena__pie">Fuente: webcam · un fotograma tras otro. Imagen de ejemplo.</p>
    </div>
  );
}

/* ---------- 2. Reconocimiento: probabilidad por clase ---------- */
const CLASES = [
  { nombre: "persona", valor: 94, principal: true },
  { nombre: "nada_relevante", valor: 4 },
  { nombre: "qr", valor: 2 },
];

function EscenaReconocimiento() {
  return (
    <div className="escena">
      <p className="escena__rotulo">Paso 02 · Reconocimiento</p>
      <p className="escena__grande">
        persona <span>0,94</span>
      </p>
      <ul className="clases">
        {CLASES.map((c, i) => (
          <li key={c.nombre} className={c.principal ? "clase clase--principal" : "clase"}>
            <span className="clase__nombre">{c.nombre}</span>
            <span className="clase__barra">
              <i style={{ "--w": `${c.valor}%`, "--d": `${0.15 * i + 0.1}s` }} />
            </span>
            <span className="clase__valor">0,{String(c.valor).padStart(2, "0")}</span>
          </li>
        ))}
      </ul>
      <p className="escena__pie">
        Salida de ejemplo del modelo. La confianza es una estimación, no una medida de precisión.
      </p>
    </div>
  );
}

/* ---------- 3. Filtro: umbral y fotogramas seguidos ---------- */
function EscenaFiltro() {
  const pasa = ["0,86", "0,91", "0,94", "0,93", "0,95"];
  const falla = ["0,91", "0,62", "—", "—", "—"];
  return (
    <div className="escena">
      <p className="escena__rotulo">Paso 03 · Filtro</p>
      <div className="filtro-escena">
        <div>
          <p className="filtro-escena__titulo">Se sostiene sobre el umbral (0,80)</p>
          <div className="filtro-escena__fila">
            {pasa.map((v, i) => (
              <span key={i} className="cuadro" style={{ "--i": i }}>
                {v}
              </span>
            ))}
          </div>
          <p className="filtro-escena__resultado">5 de 5 fotogramas → se genera el evento</p>
        </div>
        <div>
          <p className="filtro-escena__titulo">Una detección dudosa o pasajera</p>
          <div className="filtro-escena__fila">
            {falla.map((v, i) => (
              <span
                key={i}
                className={`cuadro ${i === 0 ? "cuadro--breve" : i === 1 ? "cuadro--falla" : "cuadro--nulo"}`}
                style={{ "--i": i }}
              >
                {v}
              </span>
            ))}
          </div>
          <p className="filtro-escena__resultado filtro-escena__resultado--no">
            Un fotograma bajo el umbral reinicia la cuenta → no hay evento
          </p>
        </div>
      </div>
      <p className="escena__pie">Valores de ejemplo. Los umbrales definitivos se calibran con pruebas.</p>
    </div>
  );
}

/* ---------- 4. Evento: de dónde sale cada dato ---------- */
const CAMPOS = [
  { campo: "evento", valor: "PERSONA_DETECTADA", origen: "clase reconocida" },
  { campo: "objeto", valor: "persona", origen: "clase reconocida" },
  { campo: "confianza", valor: "0.94", origen: "modelo" },
  { campo: "fecha", valor: "2026-10-21T19:41:07-03:00", origen: "reloj del sistema" },
  { campo: "id", valor: "vis-000123", origen: "generado" },
];

function EscenaEvento() {
  return (
    <div className="escena">
      <p className="escena__rotulo">Paso 04 · Evento</p>
      <ul className="campos">
        {CAMPOS.map((c, i) => (
          <li key={c.campo} className="campo" style={{ "--i": i }}>
            <span className="campo__nombre">{c.campo}</span>
            <span className="campo__valor">{c.valor}</span>
            <span className="campo__origen">← {c.origen}</span>
          </li>
        ))}
      </ul>
      <p className="campo-validacion" style={{ "--i": CAMPOS.length }}>
        ✓ Validado: evento permitido · confianza ≥ 0,80 · sin imágenes
      </p>
      <p className="escena__pie">Se arma un mensaje JSON; el backend lo vuelve a validar antes de registrarlo.</p>
    </div>
  );
}

/* ---------- 5. Registro y envío ---------- */
const ESTADOS = ["generado", "registrado", "enviado", "confirmado"];

function EscenaEnvio() {
  return (
    <div className="escena">
      <p className="escena__rotulo">Paso 05 · Registro y envío</p>
      <div className="envio">
        <div className="envio__nodo">
          <strong>Registro</strong>
          <small>base de datos</small>
        </div>
        <span className="envio__linea" aria-hidden="true">
          <i />
        </span>
        <div className="envio__nodo">
          <strong>Envío</strong>
          <small>API · HTTP</small>
        </div>
        <span className="envio__linea" aria-hidden="true">
          <i style={{ animationDelay: "1.2s" }} />
        </span>
        <div className="envio__nodo">
          <strong>Cerebro</strong>
          <small>otro subsistema</small>
        </div>
      </div>
      <ol className="estados">
        {ESTADOS.map((e, i) => (
          <li key={e} style={{ "--i": i }}>
            {e}
          </li>
        ))}
      </ol>
      <p className="escena__pie">
        Si el envío falla, el evento queda como «fallido» con el motivo y no se considera comunicado.
      </p>
    </div>
  );
}

const ESCENAS = [EscenaCaptura, EscenaReconocimiento, EscenaFiltro, EscenaEvento, EscenaEnvio];

function Escena({ paso }) {
  const Componente = ESCENAS[paso] || EscenaCaptura;
  return <Componente />;
}

export default Escena;
