// Fondo de toda la presentación: noche o papel, y encima las partículas. Ocupa la ventana entera, así en
// un proyector que no sea 16:9 no quedan bandas vacías.
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { FRENTE, Motor, proyectar, type Camara, type Plano } from "./particulas";
import { nebulosa } from "./formaciones";
import { pintarQuieto } from "./quieto";
import type { V3 } from "./obra";

type Oyente = (c: Camara) => void;
/** Quien quiera pegar algo a un punto del espacio se apunta aquí y recibe la cámara en cada fotograma. */
export class Vigia {
  private oyentes = new Set<Oyente>();
  camara: Camara;
  constructor(c: Camara = FRENTE) { this.camara = c; }
  avisar = (c: Camara) => { this.camara = c; this.oyentes.forEach((f) => f(c)); };
  suscribir(f: Oyente) { this.oyentes.add(f); f(this.camara); return () => void this.oyentes.delete(f); }
}
export const VigiaActual = createContext(new Vigia());

export function Cielo({ plano, siguiente, escala, animado, vigia }: { plano: Plano; siguiente?: Plano; escala: number; animado: boolean; vigia: Vigia }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const motor = useRef<Motor | null>(null);
  const [vivo, setVivo] = useState(animado);
  const inicial = useRef(plano);

  useEffect(() => {
    if (!vivo || !lienzo.current) return;
    let m: Motor;
    try {
      // Todo empieza en la nebulosa: la primera imagen de la charla es el ruido que se ordena.
      m = new Motor(lienzo.current, { forma: nebulosa, oscura: inicial.current.oscura, deriva: 5, camara: { dist: 1900 }, vaiven: 0.05 });
    } catch {
      setVivo(false);
      return;
    }
    motor.current = m;
    m.escala = escala;
    m.alPintar = vigia.avisar;
    m.arrancar();
    const id = setTimeout(() => m.ir(inicial.current), 500);
    return () => { clearTimeout(id); motor.current = null; m.parar(); };
    // La escala se actualiza aparte: cambiar el tamaño de la ventana no debe reiniciar la escena.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vivo, vigia]);

  useEffect(() => {
    inicial.current = plano;
    motor.current?.ir(plano);
    // La formación siguiente se prepara en un rato libre: al avanzar no hay que esperarla.
    const id = setTimeout(() => siguiente?.forma(), 1400);
    return () => clearTimeout(id);
  }, [plano, siguiente]);

  useLayoutEffect(() => { if (motor.current) motor.current.escala = escala; }, [escala]);

  useLayoutEffect(() => {
    if (vivo || !lienzo.current) return;
    vigia.avisar({ ...FRENTE, ...plano.camara });
    pintarQuieto(lienzo.current, plano, innerWidth, innerHeight, escala);
  }, [vivo, plano, escala, vigia]);

  return (
    <div className={`fondo${plano.oscura ? "" : " de-dia"}${animado ? "" : " quieto"}`} aria-hidden>
      <i className="papel" />
      <canvas key={vivo ? "gl" : "2d"} ref={lienzo} />
    </div>
  );
}

/** Copia fija de una formación, para imprimir. */
export function CieloFijo({ plano }: { plano: Plano }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => pintarQuieto(lienzo.current!, plano, 1920, 1080, 1), [plano]);
  return <div className={`fondo fijo${plano.oscura ? "" : " de-dia"} quieto`} aria-hidden><i className="papel" /><canvas ref={lienzo} /></div>;
}

/** Elemento pegado a un punto del espacio: sigue a la cámara sin pasar por React. */
export function Ancla({ en, dx = 0, dy = 0, className, style, children }: { en: V3; dx?: number; dy?: number; className?: string; style?: CSSProperties; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null), vigia = useContext(VigiaActual), [x, y, z] = en;
  useLayoutEffect(() => vigia.suscribir((c) => {
    const [px, py] = proyectar(c, x, y, z);
    if (ref.current) ref.current.style.transform = `translate(${(px + dx).toFixed(1)}px, ${(py + dy).toFixed(1)}px)`;
  }), [vigia, x, y, z, dx, dy]);
  return <div ref={ref} className={`ancla ${className ?? ""}`} style={style}>{children}</div>;
}

/** Capa plana (z = 0) que se mueve y se acerca con la cámara: para trazados que deben caer sobre los puntos. */
export function Mundo({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null), vigia = useContext(VigiaActual);
  useLayoutEffect(() => vigia.suscribir((c) => {
    const [x, y, s] = proyectar(c, 0, 0, 0);
    if (ref.current) ref.current.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${s.toFixed(4)})`;
  }), [vigia]);
  return <div ref={ref} className="mundo">{children}</div>;
}
