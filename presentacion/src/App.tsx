// Motor de la presentación: lienzo de 1920 × 1080 escalado a la ventana, teclado, clic y deslizar,
// pasos, rótulo de capítulo, índice, notas, ventana del presentador y barra de capítulos.
// ?imprimir → todas las diapositivas seguidas y en su estado final (para imprimir o pasar a PDF).
// ?fx=0     → plan B: las partículas no se mueven, por si el ordenador del aula va justo.
// ?v=15     → fuerza una versión (cada HTML entregado ya trae la suya).
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { Estatico, FX, SUAVE } from "./animacion";
import { Cielo, CieloFijo, Vigia, VigiaActual } from "./motor/Cielo";
import { nebulosa } from "./motor/formaciones";
import { FRENTE, type Plano } from "./motor/particulas";
import { APOYO, CAPITULOS, DIAPOSITIVAS, PRINCIPALES } from "./diapositivas";
import { Notas, Presentador, abrirPresentador } from "./Presentador";
import { VERSION, minutos, tiempoDe } from "./guion";

const ANCHO = 1920;
const ALTO = 1080;
const N = DIAPOSITIVAS.length;
const IMPRIMIR = new URLSearchParams(location.search).has("imprimir");
const dos = (n: number) => String(n).padStart(2, "0");
const leerHash = () => Math.min(Math.max(Number(location.hash.replace(/^#\/?/, "")) || 1, 1), N) - 1;

function useEscala() {
  const [escala, setEscala] = useState(1);
  useLayoutEffect(() => {
    const ajustar = () => setEscala(Math.min(innerWidth / ANCHO, innerHeight / ALTO));
    ajustar();
    addEventListener("resize", ajustar);
    return () => removeEventListener("resize", ajustar);
  }, []);
  return escala;
}

// Barra de capítulos: el activo se marca y su pista se llena según la diapositiva dentro del capítulo.
function BarraCapitulos({ i }: { i: number }) {
  const actual = DIAPOSITIVAS[i].capitulo;
  return (
    <nav className="capitulos" aria-label="Capítulos" style={{ gridTemplateColumns: `repeat(${CAPITULOS.length}, 1fr)` }}>
      {CAPITULOS.map((c) => {
        const suyas = DIAPOSITIVAS.map((x, j) => [x, j] as const).filter(([x]) => x.capitulo === c);
        const k = suyas.findIndex(([, j]) => j === i);
        const hecho = suyas.length > 0 && suyas[suyas.length - 1][1] < i;
        const llenado = hecho ? 1 : k >= 0 ? (k + 1) / suyas.length : 0;
        return (
          <div key={c} className={`capitulo${c === actual ? " activo" : ""}`}>
            <span>{c}</span>
            <div className="pista"><i style={{ transform: `scaleX(${llenado})` }} /></div>
          </div>
        );
      })}
    </nav>
  );
}

const ROMANOS = ["I", "II", "III", "IV", "V", "VI"];
// Al cambiar de capítulo, su nombre cruza la pantalla mientras las partículas viajan a la escena nueva.
// La diapositiva espera detrás; cualquier tecla se la salta. El rótulo es siempre de noche: si la escena
// que viene es de día, antes se pasa por el cielo.
const TELON: Plano = { forma: nebulosa, oscura: true, duracion: 1.5, arco: 0.2, deriva: 4, camara: { dist: 1750 }, vaiven: 0.05 };
const DURA_ROTULO = 1500;
/** Lo que tarda el papel en apartarse o en llegar: hasta entonces no se escribe encima. */
const CAMBIO_FONDO = 520;
/** El rótulo de capítulo lleva una sombra ancha: espera un poco más, a que no quede papel detrás. */
const CAMBIO_ROTULO = 760;
function Capitulo({ nombre, n }: { nombre: string; n: number }) {
  return (
    <motion.div className="portadilla" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} exit={{ opacity: 0, transition: { duration: 0.25 } }}>
      <motion.small initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>{ROMANOS[n]}</motion.small>
      <b aria-label={nombre}>
        {[...nombre].map((l, k) => (
          <span key={k} className="mascara" aria-hidden>
            <motion.i initial={{ y: "110%" }} animate={{ y: "0%" }} transition={{ duration: 0.7, delay: k * 0.022, ease: SUAVE }}>{l === " " ? "\u00a0" : l}</motion.i>
          </span>
        ))}
      </b>
    </motion.div>
  );
}

function Diapositiva({ i, paso }: { i: number; paso: number }) {
  const d = DIAPOSITIVAS[i], apoyo = d.capitulo === APOYO;
  return (
    <section className={`lamina${d.portada ? " es-portada" : ""}${d.plano(paso).oscura ? " oscura" : ""}`} aria-label={d.titulo} data-vista={`${i + 1}-${paso}`}>
      {!d.portada && <div className="numero">{apoyo ? "Apoyo" : dos(i + 1)}{!apoyo && <small>/ {dos(PRINCIPALES)}</small>}</div>}
      {d.rotulo && <p className="pregunta">{d.rotulo}</p>}
      <div className="contenido">{d.contenido(paso)}</div>
      {!d.portada && !apoyo && <BarraCapitulos i={i} />}
    </section>
  );
}

export function App() {
  const [i, setI] = useState(leerHash);
  const [paso, setPaso] = useState(0);
  const [repeticion, setRepeticion] = useState(0);
  const [verIndice, setVerIndice] = useState(false);
  const [verNotas, setVerNotas] = useState(false);
  const [ventana, setVentana] = useState<Window | null>(null);
  const [intro, setIntro] = useState(false);
  const vigia = useMemo(() => new Vigia(), []);
  const actual = useRef(i);
  const desdeDia = useRef(false);
  const ultimoClic = useRef(0);
  const toque = useRef<{ x: number; y: number } | null>(null);
  const escala = useEscala();
  const reducido = useReducedMotion();
  const animado = FX && !reducido && !IMPRIMIR;
  const pasos = DIAPOSITIVAS[i].pasos ?? 0;

  const ir = useCallback((n: number, alFinal = false) => {
    const j = Math.min(Math.max(n, 0), N - 1);
    if (j === actual.current) return;
    // Solo hay rótulo al avanzar a un capítulo nuevo de la charla.
    const antes = DIAPOSITIVAS[actual.current].capitulo, ahora = DIAPOSITIVAS[j].capitulo;
    setIntro(animado && j > actual.current && antes !== ahora && CAPITULOS.includes(ahora));
    desdeDia.current = !DIAPOSITIVAS[actual.current].plano(0).oscura;
    actual.current = j;
    setI(j);
    setPaso(alFinal ? DIAPOSITIVAS[j].pasos ?? 0 : 0);
    history.replaceState(null, "", `#${j + 1}`);
  }, [animado]);
  useEffect(() => {
    if (!intro) return;
    const id = setTimeout(() => setIntro(false), DURA_ROTULO + (desdeDia.current ? CAMBIO_ROTULO : 0));
    return () => clearTimeout(id);
  }, [intro, i]);
  const propio = DIAPOSITIVAS[i].plano(paso), plano = intro && !propio.oscura ? TELON : propio;
  // El contenido no entra hasta que su fondo está puesto: así no hay letra clara sobre papel ni al revés.
  const [puesto, setPuesto] = useState(plano.oscura);
  useEffect(() => {
    if (puesto === plano.oscura) return;
    const id = setTimeout(() => setPuesto(plano.oscura), intro ? CAMBIO_ROTULO : CAMBIO_FONDO);
    return () => clearTimeout(id);
  }, [puesto, plano.oscura, intro]);
  const listo = !animado || puesto === plano.oscura;
  const siguiente = useCallback(() => (intro ? setIntro(false) : paso < pasos ? setPaso(paso + 1) : ir(i + 1)), [intro, paso, pasos, i, ir]);
  const anterior = useCallback(() => (paso > 0 ? setPaso(paso - 1) : ir(i - 1, true)), [paso, i, ir]);

  useEffect(() => {
    if (IMPRIMIR) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const k = e.key.toLowerCase();
      if (["arrowright", "pagedown", " ", "enter"].includes(k)) { e.preventDefault(); siguiente(); }
      else if (["arrowleft", "pageup", "backspace"].includes(k)) { e.preventDefault(); anterior(); }
      else if (k === "arrowdown") { e.preventDefault(); ir(i + 1); }
      else if (k === "arrowup") { e.preventDefault(); ir(i - 1); }
      else if (k === "home") ir(0);
      else if (k === "end") ir(PRINCIPALES - 1);
      else if (k === "g") setVerIndice((v) => !v);
      else if (k === "escape") setVerIndice(false);
      else if (k === "n") setVerNotas((v) => !v);
      else if (k === "p") setVentana((v) => { if (v && !v.closed) { v.close(); return null; } return abrirPresentador(); });
      else if (k === "r") { setPaso(0); setRepeticion((v) => v + 1); }
      else if (k === "f") {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen?.();
      }
    };
    const ruta = () => ir(leerHash());
    addEventListener("keydown", tecla);
    ventana?.addEventListener("keydown", tecla);
    addEventListener("hashchange", ruta);
    return () => {
      removeEventListener("keydown", tecla);
      ventana?.removeEventListener("keydown", tecla);
      removeEventListener("hashchange", ruta);
    };
  }, [siguiente, anterior, ir, i, ventana]);

  useEffect(() => {
    document.documentElement.classList.toggle("imprimir", IMPRIMIR);
  }, []);

  if (IMPRIMIR)
    return (
      <Estatico.Provider value>
        <div className="escenario">
          {DIAPOSITIVAS.map((d, j) => (
            <div key={d.id} className="lienzo">
              <VigiaActual.Provider value={new Vigia({ ...FRENTE, ...d.plano(d.pasos ?? 0).camara })}>
                <CieloFijo plano={d.plano(d.pasos ?? 0)} />
                <Diapositiva i={j} paso={d.pasos ?? 0} />
              </VigiaActual.Provider>
            </div>
          ))}
        </div>
      </Estatico.Provider>
    );

  // Clic: el 70 % derecho avanza y el resto retrocede (sin dobles avances por clics rápidos).
  const clic = (e: MouseEvent) => {
    if (verIndice || (e.target as Element).closest("button, a, input, iframe")) return;
    const ahora = performance.now();
    if (ahora - ultimoClic.current < 250) return;
    ultimoClic.current = ahora;
    if (e.clientX > innerWidth * 0.3) siguiente();
    else anterior();
  };

  const d = DIAPOSITIVAS[i];
  const sig = intro ? propio : paso < pasos ? d.plano(paso + 1) : DIAPOSITIVAS[i + 1]?.plano(0);

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="escenario"
        data-vista={`${i + 1}-${paso}`}
        onClick={clic}
        onTouchStart={(e) => (toque.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
        onTouchEnd={(e) => {
          const t = toque.current;
          toque.current = null;
          if (!t) return;
          const dx = e.changedTouches[0].clientX - t.x;
          const dy = e.changedTouches[0].clientY - t.y;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) (dx < 0 ? siguiente : anterior)();
        }}
      >
        <Cielo plano={plano} siguiente={sig} escala={escala} animado={animado} vigia={vigia} />
        <VigiaActual.Provider value={vigia}>
        <p className="lector" aria-live="polite">Diapositiva {i + 1} de {N}. {d.titulo}</p>
        <div className="lienzo" style={{ transform: `translate(-50%, -50%) scale(${escala})` }}>
          {/* Cambio de diapositiva: un fundido corto; lo que se mueve es el contenido. */}
          <AnimatePresence mode="wait">
            {!listo ? null : intro ? (
              <Capitulo key={`cap-${d.capitulo}`} nombre={d.capitulo} n={CAPITULOS.indexOf(d.capitulo)} />
            ) : (
              <motion.div key={`${d.id}-${repeticion}`} className="capa" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.18, ease: "easeOut" } }} transition={{ duration: 0.3, ease: "easeOut" }}>
                <Diapositiva i={i} paso={paso} />
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {verNotas && (
              <motion.aside className="notas" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}>
                <small>{d.titulo}{tiempoDe(d) ? `, ${minutos(tiempoDe(d))}` : ""}</small>
                <Notas lamina={d} paso={paso} />
              </motion.aside>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {verIndice && (
              <motion.div className="indice" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <h2>Defensa de {VERSION} minutos</h2>
                <div>
                  {DIAPOSITIVAS.map((x, j) => (
                    <button key={x.id} type="button" className={j === i ? "actual" : ""} onClick={() => { ir(j); setVerIndice(false); }}>
                      <small>{[`${dos(j + 1)} ${x.capitulo}`.trim(), tiempoDe(x) && minutos(tiempoDe(x))].filter(Boolean).join(", ")}</small>
                      {x.titulo}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        </VigiaActual.Provider>
        {ventana && !ventana.closed && <Presentador ventana={ventana} laminas={DIAPOSITIVAS} i={i} paso={paso} />}
      </div>
    </MotionConfig>
  );
}
