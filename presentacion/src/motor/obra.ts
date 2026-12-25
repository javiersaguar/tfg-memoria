// Herramientas para construir formaciones: reparten los registros entre figuras y deciden su color.
import type { Formacion } from "./particulas";
import { DATOS, M, N, R, dado } from "./datos";

export type V3 = [number, number, number];
type Azar = () => number;
/** Una figura: cuántos puntos se lleva y dónde cae cada uno. */
export interface Figura { n: number; en: (r: Azar, k: number, n: number) => V3; s?: number; c?: string; a?: number; ret?: number; flujo?: boolean }

export const NOCHE = { estrella: "#c9d6ea", azul: "#88a4ff", ataque: "#ff9a5c", tenue: "#5f7397", claro: "#eef3ff" };
export const DIA = { azul: "#3457eb", ataque: "#c2500f", pizarra: "#5d6d84", tenue: "#a9b6c8", linea: "#c3cedd" };

const memoria = new Map<string, [number, number, number]>();
export function rgb(c: string) {
  let v = memoria.get(c);
  if (!v) memoria.set(c, (v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number]));
  return v;
}

export class Obra implements Formacion {
  pos = new Float32Array(N * 4);
  col = new Uint8Array(N * 4);
  ret = new Uint8Array(N * 2);
  r = dado(23);
  private cursor = 0;

  poner(i: number, p: V3, s: number, c: string, a: number) {
    const k = i * 4, [r, g, b] = rgb(c);
    this.pos[k] = p[0]; this.pos[k + 1] = p[1]; this.pos[k + 2] = p[2]; this.pos[k + 3] = s;
    this.col[k] = r; this.col[k + 1] = g; this.col[k + 2] = b; this.col[k + 3] = a * 255;
  }
  /** Los registros sin alerta, en orden, llenan las figuras; los que sobran quedan como polvo. */
  figuras(lista: Figura[], polvo?: { a?: number; c?: string; s?: number; en?: (r: Azar) => V3 }) {
    // Si se piden más puntos de los que hay, todas las figuras ceden en la misma proporción.
    const pedidos = lista.reduce((s, f) => s + f.n, 0), cabe = Math.min(1, (M - this.cursor) / Math.max(pedidos, 1));
    for (const f of lista) {
      const n = Math.min(Math.round(f.n * cabe), M - this.cursor);
      for (let k = 0; k < n; k++) {
        const i = this.cursor++;
        this.poner(i, f.en(this.r, k, n), f.s ?? 2, f.c ?? NOCHE.estrella, f.a ?? 0.6);
        this.ret[i * 2] = Math.min((f.ret ?? 0) * 255 + this.r() * 60, 255);
        this.ret[i * 2 + 1] = f.flujo ? 1 + this.r() * 254 : 0;
      }
    }
    const en = polvo?.en ?? ((r: Azar): V3 => [960 + (r() - 0.5) * 3600, 540 + (r() - 0.5) * 2100, -500 + r() * 700]);
    for (; this.cursor < M; this.cursor++) {
      const i = this.cursor;
      this.poner(i, en(this.r), polvo?.s ?? 1.6, polvo?.c ?? NOCHE.tenue, polvo?.a ?? 0);
      this.ret[i * 2] = this.r() * 200;
    }
    return this;
  }
  /** Las 742 alertas, al final de la lista. `f` recibe el índice y su fila de datos. */
  alertas(f: (k: number, fila: (typeof DATOS.alertas)[number], r: Azar) => { p: V3; s?: number; c?: string; a?: number }) {
    for (let k = 0; k < N - M; k++) {
      const x = f(k, DATOS.alertas[k], this.r);
      this.poner(M + k, x.p, x.s ?? 4, x.c ?? NOCHE.claro, x.a ?? 1);
      this.ret[(M + k) * 2] = this.r() * 120;
    }
    return this;
  }
  /** Las alertas se suman a las figuras como un registro más (escenas que no hablan de ellas). */
  alertasComo(f: Figura) {
    const n = N - M;
    for (let k = 0; k < n; k++) { this.poner(M + k, f.en(this.r, k, n), f.s ?? 2, f.c ?? NOCHE.estrella, f.a ?? 0.6); this.ret[(M + k) * 2] = this.r() * 160; }
    return this;
  }
}

// ---------------------------------------------------------------- figuras
const TAU = Math.PI * 2;
/** Campana: suma de tres azares, centrada en 0 y casi siempre entre −1 y 1. */
export const campana = (r: Azar) => (r() + r() + r()) / 1.5 - 1;
export const disco = (x: number, y: number, radio: number, z = 0) => (r: Azar): V3 => { const a = r() * TAU, d = Math.sqrt(r()) * radio; return [x + Math.cos(a) * d, y + Math.sin(a) * d, z]; };
export const anillo = (x: number, y: number, radio: number, grosor = 3, z = 0) => (r: Azar): V3 => { const a = r() * TAU, d = radio + campana(r) * grosor; return [x + Math.cos(a) * d, y + Math.sin(a) * d, z]; };
/** Círculo tumbado en el suelo de una escena 3D. */
export const plato = (x: number, y: number, z: number, radio: number, hueco = 0) => (r: Azar): V3 => { const a = r() * TAU, d = Math.sqrt(hueco * hueco + r() * (1 - hueco * hueco)) * radio; return [x + Math.cos(a) * d, y, z + Math.sin(a) * d]; };
export const esfera = (x: number, y: number, z: number, radio: number, hueca = 0.75) => (r: Azar): V3 => {
  const u = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - u * u), d = radio * Math.cbrt(hueca ** 3 + r() * (1 - hueca ** 3));
  return [x + Math.cos(a) * q * d, y + u * d, z + Math.sin(a) * q * d];
};
export const caja = (x0: number, y0: number, x1: number, y1: number, z = 0) => (r: Azar): V3 => [x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), z];
export const cubo = (x: number, y: number, z: number, w: number, h: number, d: number) => (r: Azar): V3 => {
  // Solo las aristas: doce segmentos.
  const e = Math.floor(r() * 12), t = r() - 0.5, s = (n: number) => ((e >> n) & 1 ? 0.5 : -0.5);
  const p: V3 = e < 4 ? [t, s(0), s(1)] : e < 8 ? [s(0), t, s(1)] : [s(0), s(1), t];
  return [x + p[0] * w, y + p[1] * h, z + p[2] * d];
};
/** Segmento con grosor; `trazos` lo convierte en discontinuo (lo que no está confirmado). */
export const linea = (a: V3, b: V3, grosor = 2, trazos = 0) => (r: Azar): V3 => {
  let t = r();
  if (trazos) t = (Math.floor(t * trazos) + (t * trazos % 1) * 0.55) / trazos;
  return [a[0] + (b[0] - a[0]) * t + campana(r) * grosor, a[1] + (b[1] - a[1]) * t + campana(r) * grosor, a[2] + (b[2] - a[2]) * t + campana(r) * grosor];
};
/** Arco que sube entre dos puntos. Devuelve también su punto medio para poner el rótulo. */
export const arco = (a: V3, b: V3, alto: number, grosor = 2.4, trazos = 0) => (r: Azar): V3 => {
  let t = r();
  if (trazos) t = (Math.floor(t * trazos) + (t * trazos % 1) * 0.5) / trazos;
  return [a[0] + (b[0] - a[0]) * t + campana(r) * grosor, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * alto + campana(r) * grosor, a[2] + (b[2] - a[2]) * t + campana(r) * grosor];
};

/** Puntos dentro de un dibujo hecho en un lienzo 2D: letras, el símbolo de Zenit o cualquier trazado. */
export function mascara(ancho: number, alto: number, dibujar: (c: CanvasRenderingContext2D) => void) {
  const l = document.createElement("canvas");
  l.width = ancho; l.height = alto;
  const c = l.getContext("2d", { willReadFrequently: true })!;
  c.fillStyle = "#000";
  dibujar(c);
  const d = c.getImageData(0, 0, ancho, alto).data, px: number[] = [];
  for (let i = 3; i < d.length; i += 4) if (d[i] > 127) px.push((i - 3) / 4);
  return (x: number, y: number, escala = 1, grueso = 0) => (r: Azar): V3 => {
    const q = px[Math.floor(r() * px.length)] ?? 0;
    return [x + ((q % ancho) + r()) * escala, y + (Math.floor(q / ancho) + r()) * escala, (r() - 0.5) * grueso];
  };
}
export const ZETA = "M5 22Q5 6 21 6H55Q61 6 57 10L34 33L10 37L25 22Z M59 42Q59 58 43 58H9Q3 58 7 54L30 31L54 27L39 42Z";
let zetaMemo: ReturnType<typeof mascara> | null = null;
/** El símbolo de Zenit centrado en (cx, cy) con el lado indicado. */
export const zeta = (cx: number, cy: number, lado: number, grueso = 60) => {
  zetaMemo ??= mascara(640, 640, (c) => { c.scale(10, 10); c.fill(new Path2D(ZETA)); });
  return zetaMemo(cx - lado / 2, cy - lado / 2, lado / 640, grueso);
};

export { DATOS, M, N, R };
