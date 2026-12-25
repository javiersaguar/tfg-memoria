// Los datos del trabajo que dibuja la presentación (los prepara scripts/datos.py). Cada punto de la
// pantalla es uno de los 196.081 registros reales del primer día del ataque de APT29.
import binRegistros from "../datos/registros.bin?inline";
import binAttack from "../datos/attack.bin?inline";
import crudo from "../datos/datos.json";

const bytes = (url: string) => {
  const s = atob(url.slice(url.indexOf(",") + 1));
  const b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return b;
};

type Fila = [number, number, number, number];
export const DATOS = crudo as unknown as {
  inicio: number;
  fin: number;
  alertas: Fila[]; // segundo desde el inicio, nivel, campaña (−1 si ninguna), de la ráfaga
  campanas: [string, number, number][];
  rotulos: [string, number, number, number][];
  comiset: [number, number[]][];
  incidentes: { titulo: string; dia: number; total: number; factores: Record<string, [number, string]> }[];
};

// Generador estable: cada recarga dibuja exactamente lo mismo.
export function dado(semilla: number) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function leerRegistros() {
  const b = bytes(binRegistros);
  const t: number[] = [], h: number[] = [], f: number[] = [], esAlerta: number[] = [];
  let acumulado = 0;
  for (let i = 0; i < b.length; ) {
    while (b[i] === 255) { acumulado += 255; i++; }
    acumulado += b[i++];
    const c = b[i++];
    t.push(acumulado / 65535); h.push(c & 3); f.push((c >> 2) & 7); esAlerta.push(c >> 5);
  }
  const n = t.length;
  // Los registros sin alerta se barajan, así cualquier tramo de la lista es una muestra sin sesgo. Las
  // alertas van al final y en su orden: se pintan encima y conservan su identidad en toda la charla.
  const sin: number[] = [], con: number[] = [];
  for (let i = 0; i < n; i++) (esAlerta[i] ? con : sin).push(i);
  const r = dado(11);
  for (let i = sin.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [sin[i], sin[j]] = [sin[j], sin[i]]; }
  const orden = [...sin, ...con];
  return {
    n, m: sin.length, // total y cuántos no tienen alerta
    t: Float32Array.from(orden, (i) => t[i]),
    h: Uint8Array.from(orden, (i) => h[i]),
    f: Uint8Array.from(orden, (i) => f[i]),
  };
}
export const R = leerRegistros();
export const N = R.n;
export const M = R.m;
export const DURACION = DATOS.fin - DATOS.inicio + 1;
export const alerta = (i: number) => DATOS.alertas[i - M];

function leerAttack() {
  const b = bytes(binAttack);
  const v = new DataView(b.buffer);
  const n = v.getUint16(0, true), m = v.getUint16(2, true);
  const p = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) p[i] = v.getInt16(4 + i * 2, true) / 20000;
  let o = 4 + n * 6;
  const tipo = b.slice(o, o + n);
  o += n; o += o % 2;
  const e = new Uint16Array(m * 2);
  for (let i = 0; i < m * 2; i++) e[i] = v.getUint16(o + i * 2, true);
  // El centro concentra las técnicas más usadas: se abre un poco para que se distingan.
  for (let i = 0; i < n; i++) {
    const k = i * 3, r = Math.hypot(p[k], p[k + 1], p[k + 2]) || 1e-6, a = Math.pow(r, 0.56) / r;
    p[k] *= a; p[k + 1] *= a; p[k + 2] *= a;
  }
  return { n, m, p, tipo, e };
}
export const ATTACK = leerAttack();
export const abrir = (x: number, y: number, z: number): [number, number, number] => {
  const r = Math.hypot(x, y, z) || 1e-6, a = Math.pow(r, 0.56) / r;
  return [x * a, y * a, z * a];
};
