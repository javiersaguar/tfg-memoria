// Piezas de animación comunes. Todas acaban en la misma imagen que la versión estática: en modo
// impresión (?imprimir) se pintan ya en su estado final.
import { createContext, useContext, useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useReducedMotion } from "motion/react";

export const Estatico = createContext(false);
export const useEstatico = () => useContext(Estatico);

// Curva de salida rápida y frenada larga: el movimiento llega con fuerza y se posa suave.
export const SUAVE = [0.22, 1, 0.36, 1] as const;
// Para cortinas y barridos: arranca y frena con la misma decisión.
export const CORTINA = [0.76, 0, 0.24, 1] as const;

// Plan B: con ?fx=0 las partículas se pintan quietas, en su estado final.
export const FX = new URLSearchParams(location.search).get("fx") !== "0";

// Número con coma decimal, espacio fino entre miles desde 10 000 y signo menos tipográfico.
export function num(v: number, dec = 0) {
  const [entera, decimales] = Math.abs(v).toFixed(dec).split(".");
  const miles = Math.abs(v) >= 10000 ? entera.replace(/\B(?=(\d{3})+(?!\d))/g, " ") : entera;
  return (v < 0 ? "−" : "") + miles + (decimales ? "," + decimales : "");
}

// Props de entrada: en impresión, sin estado inicial (se pinta el final).
export function useEntrada(retardo = 0, duracion = 0.8) {
  const estatico = useEstatico();
  return (desde: Record<string, number | string>, hasta: Record<string, number | string>) =>
    estatico
      ? { initial: false as const, animate: hasta }
      : { initial: desde, animate: hasta, transition: { duration: duracion, delay: retardo, ease: SUAVE } };
}

// Titular que se descubre de izquierda a derecha. Lo que va entre asteriscos («*128* estaciones»)
// sale en cursiva y con el color de acento: es la palabra que hay que recordar.
export function Titular({ texto, tamano, ancho }: { texto: string; tamano?: number; ancho?: number }) {
  const estatico = useEstatico();
  return (
    <motion.h1
      className="titular"
      style={{ fontSize: tamano, maxWidth: ancho }}
      initial={estatico ? false : { clipPath: "inset(-10% 100% -10% 0)" }}
      animate={{ clipPath: "inset(-10% -2% -10% 0)" }}
      transition={{ duration: 1, ease: [0.65, 0, 0.35, 1] }}
    >
      {texto.split("*").map((trozo, i) => (i % 2 ? <em key={i}>{trozo}</em> : trozo.split(/(\S+-\S+)/).map((x, j) => (j % 2 ? <span key={`${i}-${j}`} style={{ whiteSpace: "nowrap" }}>{x}</span> : x))))}
    </motion.h1>
  );
}

// Bloque que sube y se posa al entrar.
export function Aparece({ children, retardo = 0, className, style }: { children: ReactNode; retardo?: number; className?: string; style?: CSSProperties }) {
  const anim = useEntrada(retardo, 0.8);
  return <motion.div className={className} style={style} {...anim({ opacity: 0, y: 30 }, { opacity: 1, y: 0 })}>{children}</motion.div>;
}

// Contenido que cambia con el paso: el anterior se va hacia arriba y el nuevo llega desde abajo. En
// impresión solo queda el último.
export function Relevo({ clave, children, className, style }: { clave: string | number; children: ReactNode; className?: string; style?: CSSProperties }) {
  const estatico = useEstatico();
  return (
    <div className={`relevo ${className ?? ""}`} style={style}>
      <AnimatePresence initial={!estatico}>
        <motion.div key={clave} initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.6, delay: 0.16, ease: SUAVE } }} exit={{ opacity: 0, y: -18, transition: { duration: 0.2, ease: "easeOut" } }}>
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// Trazo SVG que se dibuja. Con «trazos» queda discontinuo: es lo que no está confirmado.
export function Trazo({ d, retardo = 0, duracion = 1, color = "var(--acento)", ancho = 3, trazos = false }: { d: string; retardo?: number; duracion?: number; color?: string; ancho?: number; trazos?: boolean }) {
  const estatico = useEstatico();
  const entrada = { initial: estatico ? (false as const) : { pathLength: 0, opacity: 0 }, animate: { pathLength: 1, opacity: 1 }, transition: { pathLength: { duration: duracion, delay: retardo, ease: CORTINA }, opacity: { duration: 0.01, delay: retardo } } };
  if (trazos) return <motion.path d={d} fill="none" stroke={color} strokeWidth={ancho} strokeDasharray="10 9" initial={estatico ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: retardo }} />;
  return <motion.path d={d} fill="none" stroke={color} strokeWidth={ancho} strokeLinecap="round" strokeLinejoin="round" {...entrada} />;
}

// Cascada: <Revela> escalona a sus <Item> en orden de lectura.
const item = { oculto: { opacity: 0, y: 22 }, visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: SUAVE } } };
export function Revela({ children, retardo = 0.15, paso = 0.09, className, style }: { children: ReactNode; retardo?: number; paso?: number; className?: string; style?: CSSProperties }) {
  const estatico = useEstatico();
  return (
    <motion.div className={className} style={style} initial={estatico ? false : "oculto"} animate="visible"
      variants={{ oculto: {}, visible: { transition: { delayChildren: retardo, staggerChildren: paso } } }}>
      {children}
    </motion.div>
  );
}
export function Item({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return <motion.div className={className} style={style} variants={item}>{children}</motion.div>;
}

// Cifra que cuenta desde cero hasta su valor. Recibe el texto ya formateado («12 750», «84,2 %»,
// «−0,40») y conserva sus decimales, prefijo y sufijo.
const CIFRA = /^(.*?)(−?\d(?:[\d  ]*\d)?)(,\d+)?(.*)$/s;

export function Contador({ texto, retardo = 0, duracion = 1.6, svg = false }: { texto: string; retardo?: number; duracion?: number; svg?: boolean }) {
  const estatico = useEstatico();
  const reducido = useReducedMotion();
  const ref = useRef<HTMLSpanElement & SVGTSpanElement>(null);
  useEffect(() => {
    const m = texto.match(CIFRA);
    if (estatico || reducido || !m || !ref.current) return;
    const [, antes, entero, decimales = "", despues] = m;
    const n = decimales.length ? decimales.length - 1 : 0;
    const valor = Number(entero.replace(/[  ]/g, "").replace("−", "-") + (n ? "." + decimales.slice(1) : ""));
    const el = ref.current;
    const pintar = (v: number) => (el.textContent = antes + num(v, n) + despues);
    pintar(0);
    const control = animate(0, valor, {
      duration: duracion,
      delay: retardo,
      ease: SUAVE,
      onUpdate: pintar,
      // Parpadeo breve al llegar a la cifra.
      onComplete: () => el.animate?.([{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }], { duration: 260 }),
    });
    return () => control.stop();
  }, [texto, retardo, duracion, estatico, reducido]);
  if (svg) return <tspan ref={ref}>{texto}</tspan>;
  // El valor final ocupa su hueco desde el principio (invisible) y la cuenta se pinta encima: así la
  // cifra no cambia de ancho mientras cuenta y no mueve el resto de la diapositiva.
  return (
    <span className="contador">
      <span className="reserva" aria-hidden>{texto}</span>
      <span ref={ref}>{texto}</span>
    </span>
  );
}

// Aparece cuando el presentador llega al paso «desde»: actual 1, pasado 0,62 y futuro 0,34 (o
// invisible con «ocultar»).
export function Paso({ paso, desde, hasta, ocultar = false, children, className, style }: { paso: number; desde: number; hasta?: number; ocultar?: boolean; children: ReactNode; className?: string; style?: CSSProperties }) {
  const fin = hasta ?? Infinity;
  const opacidad = paso < desde ? (ocultar ? 0 : 0.34) : paso > fin ? 0.62 : 1;
  return (
    <motion.div className={className} style={style} initial={false}
      animate={{ opacity: opacidad, y: paso < desde && ocultar ? 18 : 0 }} transition={{ duration: 0.6, ease: SUAVE }}>
      {children}
    </motion.div>
  );
}
