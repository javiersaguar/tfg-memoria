// Las formaciones: qué dibujan los 196.081 registros en cada momento de la charla. Se construyen la
// primera vez que hacen falta y se guardan. Las medidas son píxeles del lienzo.
import { ATTACK, DURACION } from "./datos";
import type { Formacion } from "./particulas";
import { DATOS, DIA, M, N, NOCHE, Obra, R, anillo, arco, caja, campana, cubo, disco, esfera, linea, mascara, plato, zeta, type Figura, type V3 } from "./obra";

const guardadas = new Map<string, Formacion>();
const una = (id: string, f: () => Formacion) => () => {
  let v = guardadas.get(id);
  if (!v) guardadas.set(id, (v = f()));
  return v;
};
const TAU = Math.PI * 2;
export const FACTORES = ["confidence", "tactic_progress", "path_proximity", "asset_criticality", "exploitability"];

// ------------------------------------------------------------ portada y cierre
export const nebulosa = una("nebulosa", () => new Obra().figuras([], {
  a: 0.42, s: 2, c: NOCHE.estrella,
  en: (r) => { const a = r() * TAU, d = 260 + Math.pow(r(), 0.55) * 1900, b = d / 360; return [1330 + Math.cos(a + b) * d, 520 + Math.sin(a + b) * d * 0.62, campana(r) * 700]; },
}).alertas((_k, _f, r) => ({ p: [1330 + campana(r) * 1200, 520 + campana(r) * 700, campana(r) * 700], s: 7, a: 0.9, c: NOCHE.azul })));

const simbolo = (cx: number, cy: number, lado: number) => {
  const z = zeta(cx, cy, lado, 90);
  return new Obra().figuras([
    { n: 128000, en: z, s: 2.3, a: 0.34, c: NOCHE.azul },
    { n: 22000, en: z, s: 2.1, a: 0.5, c: NOCHE.claro, ret: 0.2 },
    { n: 26000, s: 1.7, a: 0.3, c: NOCHE.tenue, ret: 0.4, en: (r) => { const a = r() * TAU, d = lado * (0.55 + Math.pow(r(), 2.2) * 1.5); return [cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.24 + Math.cos(a) * d * 0.16, Math.sin(a) * d * 0.9]; } },
  ], { a: 0.4, s: 1.8, c: NOCHE.estrella })
    .alertas((k, _f, r) => { const p = z(r); return { p: [p[0], p[1], 50 + r() * 30], s: k % 6 ? 3 : 9, a: k % 6 ? 0.7 : 0.95, c: NOCHE.claro }; });
};
export const portada = una("portada", () => simbolo(1395, 500, 600));
export const cierre = una("cierre", () => simbolo(1330, 500, 660));

// ------------------------------------------------------------ el volumen: relieve por tiempo y equipo
export const RELIEVE = { x0: 120, ancho: 1680, y: 800, carril: 190, z0: 240 };
const TRAMOS = 210;
const alturas = (() => {
  const c = Array.from({ length: 4 }, () => new Float32Array(TRAMOS));
  for (let i = 0; i < N; i++) c[R.h[i]][Math.min(Math.floor(R.t[i] * TRAMOS), TRAMOS - 1)]++;
  return c.map((f) => f.map((v) => Math.sqrt(v) * 5.6)); // escala de raíz: si no, dos picos aplastarían el resto
})();
const suelo = (i: number, r: () => number): V3 => [RELIEVE.x0 + R.t[i] * RELIEVE.ancho, RELIEVE.y, RELIEVE.z0 - R.h[i] * RELIEVE.carril + (r() - 0.5) * 92];
const alto = (i: number) => alturas[R.h[i]][Math.min(Math.floor(R.t[i] * TRAMOS), TRAMOS - 1)];
export const sitioAlerta = (k: number): V3 => {
  const i = M + k, [s] = DATOS.alertas[k];
  return [RELIEVE.x0 + (s / DURACION) * RELIEVE.ancho, RELIEVE.y, RELIEVE.z0 - R.h[i] * RELIEVE.carril];
};
export const relieve = una("relieve", () => {
  const o = new Obra(), r = o.r;
  for (let i = 0; i < N; i++) {
    const p = suelo(i, r), h = alto(i), y = Math.pow(r(), 1.25);
    o.poner(i, [p[0], p[1] - y * h, p[2]], 2.1, y > 0.72 ? NOCHE.claro : y > 0.34 ? NOCHE.azul : NOCHE.tenue, y > 0.72 ? 0.62 : 0.4);
    o.ret[i * 2] = R.t[i] * 235;
  }
  return o;
});
const cumbre = (rafaga: boolean) => () => {
  const o = new Obra(), r = o.r;
  for (let i = 0; i < M; i++) {
    const p = suelo(i, r);
    o.poner(i, p, 1.7, NOCHE.tenue, rafaga ? 0.1 : 0.16);
    o.ret[i * 2] = R.t[i] * 120;
  }
  return o.alertas((k, [, nivel, , raf]) => {
    const p = sitioAlerta(k), dentro = raf && DATOS.alertas[k][0] < 320;
    const y = dentro ? 40 + (k * 0.6180339 % 1) * 420 : 30 + (k * 0.6180339 % 1) * (120 + nivel * 90);
    return { p: [p[0] + (dentro ? (r() - 0.5) * 34 : 0), p[1] - y, p[2] + (r() - 0.5) * (dentro ? 70 : 60)], s: dentro ? 8 : rafaga ? 5 : 8, c: dentro && rafaga ? NOCHE.ataque : nivel === 2 ? NOCHE.claro : NOCHE.azul, a: rafaga && !dentro ? 0.4 : 0.95 };
  });
};
export const alertasSolas = una("alertas", cumbre(false));
export const rafaga = una("rafaga", cumbre(true));

// ------------------------------------------------------------ tres preguntas, tres figuras
export const TRES = [350, 960, 1570];
export const preguntas = una("preguntas", () => {
  const f: Figura[] = [], y = 440, [a, b, c] = TRES;
  // Coherencia: cinco acciones encadenadas. Alcance: lo tomado y lo que tiene cerca. Prioridad: un orden.
  const cadena: V3[] = [[a - 200, y + 70, 0], [a - 105, y - 30, 60], [a, y + 40, -40], [a + 105, y - 50, 40], [a + 200, y - 130, 0]];
  cadena.forEach((p, i) => {
    f.push({ n: 9000, en: esfera(p[0], p[1], p[2], 30), s: 2, a: 0.42, c: NOCHE.azul, ret: i * 0.14 });
    if (i) f.push({ n: 3200, en: linea(cadena[i - 1], p, 1.6), s: 1.9, a: 0.6, c: NOCHE.claro, ret: i * 0.14 });
  });
  const centro: V3 = [b - 130, y, 0], cerca: V3[] = [[b - 10, y - 130, 60], [b + 10, y + 110, -50], [b + 190, y - 10, 0]];
  f.push({ n: 15000, en: esfera(...centro, 48), s: 2, a: 0.44, c: NOCHE.ataque, ret: 0.1 });
  cerca.forEach((p, i) => {
    f.push({ n: 2600, en: linea(centro, p, 1.6, i === 2 ? 11 : 0), s: 1.9, a: 0.6, c: i === 2 ? NOCHE.ataque : NOCHE.claro, ret: 0.3 });
    f.push({ n: i === 2 ? 11000 : 7000, en: i === 2 ? esfera(p[0], p[1], p[2], 42, 0.97) : esfera(...p, 26), s: 2, a: 0.4, c: i === 2 ? NOCHE.claro : NOCHE.azul, ret: 0.45 });
  });
  [1, 0.78, 0.6, 0.42, 0.27].forEach((k, i) => f.push({ n: 15000 * k, en: caja(c - 190, y - 142 + i * 62, c - 190 + 380 * k, y - 108 + i * 62), s: 2.1, a: i ? 0.3 : 0.62, c: i ? NOCHE.azul : NOCHE.claro, ret: 0.3 + i * 0.1 }));
  return new Obra().figuras(f, { a: 0.16, s: 1.5 }).alertas((_k, _f, r) => ({ p: [960 + campana(r) * 1300, 540 + campana(r) * 760, -300 + r() * 200], s: 4, a: 0.35 }));
});

// ------------------------------------------------------------ papel: polvo casi invisible para las láminas de texto
const POLVO = { a: 0.05, s: 1.6, c: DIA.pizarra };
const polvoAlerta: Figura = { n: 0, en: caja(-300, -100, 2220, 1180, -200), s: 2, a: 0.08, c: DIA.pizarra };
export const calma = una("calma", () => new Obra().figuras([], POLVO).alertasComo(polvoAlerta));

export const TABLA = { x: [1000, 1190], y0: 368, fila: 82 };
// Tabla 2.1 de la memoria: [campaña, rutas] de cada trabajo; el último es este.
export const CUBRE = [[0, 1], [1, 0], [0, 0], [1, 0], [1, 0], [0, 0], [1, 1]];
const arte = (nuestro: boolean) => () => {
  const f: Figura[] = [];
  CUBRE.forEach((fila, i) => fila.forEach((si, j) => {
    const x = TABLA.x[j], y = TABLA.y0 + i * TABLA.fila, ultimo = i === 6;
    if (ultimo && !nuestro) return;
    if (si) f.push({ n: ultimo ? 26000 : 6500, en: disco(x, y, ultimo ? 27 : 17), s: 2.2, a: ultimo ? 0.7 : 0.55, c: ultimo ? DIA.azul : DIA.pizarra, ret: ultimo ? 0.2 : i * 0.09 + j * 0.05 });
    else f.push({ n: 900, en: linea([x - 11, y, 0], [x + 11, y, 0], 1), s: 1.8, a: 0.5, c: DIA.tenue, ret: i * 0.09 });
  }));
  return new Obra().figuras(f, POLVO).alertasComo(polvoAlerta);
};
export const arteAjeno = una("arte0", arte(false));
export const arteNuestro = una("arte1", arte(true));

// ------------------------------------------------------------ objetivos: seis nodos que vuelven al final con su estado
export const NODOS: [number, number][] = [[224, 600], [518, 500], [813, 600], [1107, 500], [1402, 600], [1696, 500]];
/** Parte de cada disco que se llena al final: entero si el objetivo está cumplido, a medias si tiene un matiz. */
export const ESTADO = [1, 0.55, 1, 1, 0.55, 1];
const constelacion = (final: boolean) => () => {
  const f: Figura[] = [];
  NODOS.forEach(([x, y], i) => {
    const sig = NODOS[i + 1];
    if (sig) f.push({ n: 4200, en: linea([x + 58, y + (sig[1] - y) * 0.19, 0], [sig[0] - 58, sig[1] - (sig[1] - y) * 0.19, 0], 1.2), s: 1.8, a: 0.5, c: DIA.tenue, ret: 0.2 + i * 0.1 });
    f.push({ n: 6500, en: anillo(x, y, 50, 2.2), s: 2, a: 0.75, c: DIA.azul, ret: i * 0.13 });
    if (final) {
      const lleno = ESTADO[i], tope = y + 42 - 84 * lleno, d = disco(x, y, 42);
      f.push({ n: 17000 * lleno, s: 2.1, a: 0.6, c: lleno < 1 ? "#8ea2f3" : DIA.azul, ret: 0.15 + i * 0.13, en: (r) => { let p = d(r); while (p[1] < tope) p = d(r); return p; } });
    }
  });
  return new Obra().figuras(f, POLVO).alertasComo(polvoAlerta);
};
export const objetivos = una("objetivos", constelacion(false));
export const cumplidos = una("cumplidos", constelacion(true));

// ------------------------------------------------------------ metodología: con qué se diseña, con qué se valida y qué se reserva
export const BLOQUES = { y: 600, x: [110, 1010, 1500] };
export const conjuntos = una("conjuntos", () => {
  const f: Figura[] = [], [a, b, c] = BLOQUES.x;
  for (let i = 0; i < 112; i++) f.push({ n: 520, en: disco(a + 22 + (i % 16) * 47, BLOQUES.y + 20 + Math.floor(i / 16) * 47, i > 109 ? 19 : 14), s: 2, a: 0.62, c: i > 109 ? DIA.azul : "#7f93f0", ret: (i % 16) / 34 });
  for (let i = 0; i < 3; i++) f.push({ n: 7500, en: disco(b + 60 + i * 132, BLOQUES.y + 90, 48), s: 2, a: 0.5, c: DIA.pizarra, ret: 0.4 + i * 0.08 });
  for (let i = 0; i < 2; i++) f.push({ n: 7500, en: disco(c + 66 + i * 160, BLOQUES.y + 90, 48), s: 2, a: 0.62, c: DIA.ataque, ret: 0.55 + i * 0.08 }, { n: 3500, en: anillo(c + 66 + i * 160, BLOQUES.y + 90, 64, 1.4), s: 1.9, a: 0.7, c: DIA.ataque, ret: 0.7 });
  return new Obra().figuras(f, POLVO).alertasComo(polvoAlerta);
});

// ------------------------------------------------------------ arquitectura: el recorrido, estación por estación
export const PASO_ESTACION = 1700;
export const estacion = (k: number) => 960 + k * PASO_ESTACION;
export const RIO = 905;
/** Lo que hay en cada estación, en medidas propias: x desde su aro hacia la derecha e y desde el río. */
export const BARRAS = { x: 250, paso: 104, ancho: 62, base: 120, escala: 330 };
const PRUEBA: [number, number, number][] = [[210, -92, 40], [210, -30, -40], [210, 32, 40], [210, 94, -40], [400, -60, 0], [400, 62, 0], [590, 0, 0]];
const RAMAS = [[0, 4], [1, 4], [2, 5], [3, 5], [4, 6], [5, 6], [4, 5]];
const piezas = (): [number, Figura][] => {
  const l: [number, Figura][] = [];
  // Sigma: la reja que casi nadie cruza y el montón de lo que se queda.
  l.push([2, { n: 5200, s: 1.8, a: 0.5, c: NOCHE.azul, en: (r) => { for (;;) { const u = r() * 2 - 1, v = Math.round((r() * 2 - 1) * 7) / 7, h = r() < 0.5; const y = h ? v : u, z = h ? u : v; if (y * y + z * z < 1) return [z * 50, y * 126, z * 146]; } } }]);
  l.push([2, { n: 15000, s: 2, a: 0.3, c: NOCHE.tenue, en: (r) => { const u = r(), z = campana(r); return [-40 - Math.pow(u, 1.4) * 560, 132 - r() * 78 * (1 - u) * (1 - Math.abs(z) * 0.6), z * 210]; } }]);
  // Datalog: hechos, reglas y conclusión.
  PRUEBA.forEach((p, i) => l.push([4, { n: i === 6 ? 2600 : 1300, s: 2, a: 0.62, c: i === 6 ? NOCHE.ataque : i > 3 ? NOCHE.claro : NOCHE.azul, en: esfera(p[0], p[1], p[2], i === 6 ? 32 : i > 3 ? 22 : 17, 0.6) }]));
  for (const [i, j] of RAMAS) l.push([4, { n: 700, s: 1.8, a: 0.5, c: NOCHE.estrella, en: linea(PRUEBA[i], PRUEBA[j], 0.9) }]);
  // Prioridad: los cuatro incidentes del día, factor a factor. El nuestro es el tercero.
  DATOS.incidentes.filter((x) => x.dia === 1).forEach((x, i) => {
    let y = BARRAS.base;
    for (const n of FACTORES) {
      const h = x.factores[n][0] * BARRAS.escala, x0 = BARRAS.x + i * BARRAS.paso, y1 = y;
      l.push([5, { n: h * 34, s: 2, a: i === 2 ? 0.62 : 0.34, c: i === 2 ? NOCHE.ataque : x.factores[n][1] === "sintetico" ? NOCHE.tenue : NOCHE.azul, en: (r) => [x0 + r() * BARRAS.ancho, y1 - 3 - r() * (h - 5), (r() < 0.5 ? -1 : 1) * 26] }]);
      y -= h;
    }
  });
  // Portal: una pantalla con el símbolo, vista de lado.
  const pantalla = (u: number, v: number): V3 => [230 + u * 400, -128 + v * 240 + u * 6, 90 - u * 180], z = zeta(0.5, 0.46, 0.5, 0);
  l.push([6, { n: 5200, s: 2, a: 0.62, c: NOCHE.claro, en: (r) => { const t = r(), h = r() < 0.62; return pantalla(h ? t : r() < 0.5 ? 0 : 1, h ? (r() < 0.5 ? 0 : 1) : t); } }]);
  l.push([6, { n: 5200, s: 1.8, a: 0.16, c: NOCHE.azul, en: (r) => pantalla(r(), r()) }]);
  l.push([6, { n: 9000, s: 2, a: 0.62, c: NOCHE.azul, en: (r) => { const p = z(r); return pantalla(0.5 + (p[0] - 0.5) * 0.62, p[1]); } }]);
  return l;
};
/** De lejos todo se dibuja más grande para que se reconozca; al acercarse vuelve a su medida. */
const viaje = (lejos: boolean) => () => {
  const o = new Obra(), L = PASO_ESTACION, gx = lejos ? 2.3 : 1, gy = lejos ? 3 : 1;
  const local = (k: number, [x, y, z]: V3): V3 => [estacion(k) + x * gx, RIO + y * gy, z * gy];
  const f: Figura[] = [];
  // Entra un carril por equipo, después va todo mezclado y OCSF lo deja en hilos ordenados.
  for (let h = 0; h < 4; h++) f.push({ n: 11000, flujo: true, s: 2, a: 0.42, c: h % 2 ? NOCHE.azul : NOCHE.estrella, en: (r) => local(0, [(r() - 1) * L / gx, (h - 1.5) * 58 + campana(r) * 9, (h - 1.5) * 34 + campana(r) * 14]) });
  f.push({ n: 40000, flujo: true, s: 2, a: 0.32, c: NOCHE.estrella, en: (r) => local(0, [(r() * L) / gx, campana(r) * 96, campana(r) * 190]) });
  f.push({ n: 40000, flujo: true, s: 2, a: 0.42, c: NOCHE.azul, en: (r) => local(1, [(r() * L) / gx, (Math.floor(r() * 7) - 3) * 25 + campana(r) * 2.4, (Math.floor(r() * 3) - 1) * 84 + campana(r) * 3]) });
  f.push({ n: 3600, flujo: true, s: 2.2, a: 0.62, c: NOCHE.ataque, en: (r) => local(3, [(r() * L * 3) / gx, campana(r) * 2.4, campana(r) * 3]) });
  for (let k = 0; k < 7; k++) f.push({ n: 2100, s: 2.1, a: 0.6, c: NOCHE.azul, en: (r) => { const a = r() * TAU, d = 150 + campana(r) * 4; return local(k, [Math.sin(a) * d * 0.34, Math.cos(a) * d * 0.86, Math.sin(a) * d]); } });
  for (const [k, p] of piezas()) f.push({ ...p, en: (r, i, n) => local(k, p.en(r, i, n)) });
  // Flink: las 21 alertas de las cuatro campañas, unidas.
  const cuatro = [0, 1, 2, 3].map((q) => DATOS.alertas.map((a, k) => ({ a, k })).filter(({ a }) => a[2] === q));
  const SALE = [[190, 170], [250, 90], [440, 190], [470, 120]];
  const sitio = (q: number, i: number): V3 => { const n = cuatro[q].length; return [SALE[q][0] + (n > 1 ? (i / (n - 1)) * SALE[q][1] : 0), (q % 2 ? 52 : -52) + Math.sin(i * 1.7 + q) * 34, Math.cos(i * 1.7) * 46]; };
  cuatro.forEach((v, q) => v.forEach((_, i) => i && f.push({ n: 420, s: 1.9, a: 0.6, c: NOCHE.ataque, en: (r) => local(3, linea(sitio(q, i - 1), sitio(q, i), 0.8)(r)) })));
  o.figuras(f);
  const lugar = new Map(cuatro.flatMap((v, q) => v.map(({ k }, i) => [k, sitio(q, i)] as const)));
  o.alertas((k, _f, r) => {
    const p = lugar.get(k);
    if (p) return { p: local(3, p), s: lejos ? 60 : 15, c: NOCHE.ataque, a: 1 };
    return { p: local(2, [(r() * L) / gx, campana(r) * 30, campana(r) * 50]), s: lejos ? 26 : 7, c: NOCHE.claro, a: 0.85 };
  });
  DATOS.alertas.forEach((_, k) => { if (!lugar.has(k)) o.ret[(M + k) * 2 + 1] = 40 + o.r() * 60; });
  return o;
};
export const recorrido = una("recorrido", viaje(false));
export const recorridoLejos = una("recorridoLejos", viaje(true));

// ------------------------------------------------------------ Pilar A: las alertas en el cielo de cada equipo
export const CIELO = { x0: 250, ancho: 1560, y: [400, 560, 700, 810] };
/** Dónde cae una alerta: su hora en horizontal y su equipo en vertical, con un desorden estable. */
export const estrella = (k: number): V3 => {
  const [s] = DATOS.alertas[k], h = R.h[M + k], a = (k * 0.6180339887) % 1, b = (k * 0.7548776662) % 1;
  return [CIELO.x0 + (s / DURACION) * CIELO.ancho, CIELO.y[h] + (a - 0.5) * (h === 0 ? 120 : 84), (b - 0.5) * 60];
};
const cielo = (solo: number[] | null) => () => {
  const o = new Obra();
  return o.figuras([], { a: solo ? 0.12 : 0.2, s: 1.6, c: NOCHE.tenue, en: (r) => [960 + (r() - 0.5) * 3400, 540 + (r() - 0.5) * 2000, -700 + r() * 500] })
    .alertas((k, [, nivel, c]) => {
      const marcada = solo ? solo.includes(c) : false;
      return { p: estrella(k), s: marcada ? 17 : nivel === 2 ? 8 : 6, c: marcada ? NOCHE.ataque : nivel === 2 ? NOCHE.claro : NOCHE.azul, a: marcada ? 1 : !solo ? 0.85 : solo.length === 1 && R.h[M + k] ? 0 : 0.22 };
    });
};
export const cieloTodo = una("cielo", cielo(null));
export const cieloP1 = una("cielo1", cielo([1]));
export const cieloCuatro = una("cielo4", cielo([0, 1, 2, 3]));

/** Las mismas cuatro campañas, dos veces: arriba la versión por lotes y abajo la que va en flujo. */
export const GEMELOS = { x: 700, ancho: 1124, y: [420, 712], alto: 208 };
export const enGemelo = (v: number, p: V3): V3 => [GEMELOS.x + 40 + ((p[0] - CIELO.x0) / CIELO.ancho - 0.06) * 1.52 * (GEMELOS.ancho - 80), GEMELOS.y[v] + 14 + ((p[1] - 340) / 262) * (GEMELOS.alto - 28), 0];
export const gemelos = una("gemelos", () => {
  const f: Figura[] = [], arriba = (k: number) => R.h[M + k] < 2 && DATOS.alertas[k][0] > 125 && DATOS.alertas[k][0] < 1400;
  const c = [0, 1, 2, 3].map((q) => DATOS.alertas.map((a, k) => [a, k] as const).filter(([a]) => a[2] === q).map(([, k]) => estrella(k)));
  for (const v of [0, 1]) c.forEach((ps) => ps.forEach((p, i) => { if (i) f.push({ n: 1300, en: linea(enGemelo(v, ps[i - 1]), enGemelo(v, p), 0.9), s: 1.9, a: 0.62, c: NOCHE.ataque, ret: v * 0.35 + i * 0.03 }); }));
  // La copia de abajo la pintan otros registros, seis por alerta.
  DATOS.alertas.forEach(([, , q], k) => { if (arriba(k)) { const p = enGemelo(1, estrella(k)); f.push({ n: 8, en: disco(p[0], p[1], q >= 0 ? 5 : 1.6), s: q >= 0 ? 2.6 : 2, a: q >= 0 ? 0.9 : 0.3, c: q >= 0 ? NOCHE.ataque : NOCHE.azul, ret: 0.35 }); } });
  return new Obra().figuras(f, { a: 0.12, s: 1.6, en: (r) => [960 + (r() - 0.5) * 3400, 540 + (r() - 0.5) * 2000, -700 + r() * 500] })
    .alertas((k, [, , q]) => ({ p: enGemelo(0, estrella(k)), s: q >= 0 ? 11 : 4, c: q >= 0 ? NOCHE.ataque : NOCHE.azul, a: !arriba(k) ? 0 : q >= 0 ? 1 : 0.5 }));
});

// ------------------------------------------------------------ Pilar B: ATT&CK completo, 4.823 nodos y 22.352 relaciones
export const GLOBO = { x: 1290, y: 540, radio: 430 };
export const enGlobo = (x: number, y: number, z: number): V3 => [GLOBO.x + x * GLOBO.radio, GLOBO.y + y * GLOBO.radio, z * GLOBO.radio];
export const conocimiento = una("attack", () => {
  const { p, tipo, e, n, m } = ATTACK, o = new Obra(), r = o.r;
  const nodo = (i: number) => enGlobo(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
  // Relaciones: los registros se reparten entre las 22.352 líneas, unos siete puntos en cada una.
  const enNodos = n * 6;
  for (let i = 0; i < M; i++) {
    if (i < enNodos) {
      const k = i % n, q = nodo(k), t = tipo[k];
      o.poner(i, i < n ? q : [q[0] + campana(r) * 5, q[1] + campana(r) * 5, q[2] + campana(r) * 5], i < n ? (t === 4 ? 15 : t === 0 ? 5.5 : 4) : 1.8, t === 1 ? NOCHE.ataque : t === 0 ? NOCHE.claro : t === 2 ? NOCHE.azul : NOCHE.estrella, i < n ? 0.95 : 0.4);
    } else {
      const k = (i - enNodos) % m, a = nodo(e[k * 2]), b = nodo(e[k * 2 + 1]), t = r();
      o.poner(i, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], 1.5, tipo[e[k * 2]] === 1 ? NOCHE.ataque : NOCHE.azul, 0.13);
    }
    o.ret[i * 2] = r() * 180;
  }
  return o.alertasComo({ n: 0, en: (rr) => { const q = nodo(Math.floor(rr() * n)); return q; }, s: 3, a: 0.5, c: NOCHE.claro });
});

// La red del primer día: tres zonas y los equipos encima. Sale del inventario y de las conexiones observadas.
export const RED: Record<string, V3> = {
  "192.168.0.5": [830, 690, 270], "192.168.0.4": [830, 690, 80], "172.18.39.2": [830, 690, -110], internet: [830, 690, -300],
  SCRANTON: [1230, 690, 270], NASHUA: [1230, 690, 60], UTICA: [1230, 690, -140], "10.0.1.10": [1230, 690, -330],
  NEWYORK: [1650, 690, -40],
};
// Los trece pares de equipos que se hablan en las 43 conexiones observadas ese día.
const CONEXIONES: [string, string][] = [["SCRANTON", "192.168.0.5"], ["SCRANTON", "192.168.0.4"], ["NASHUA", "192.168.0.4"], ["SCRANTON", "172.18.39.2"], ["SCRANTON", "internet"], ["NASHUA", "internet"], ["UTICA", "internet"], ["NEWYORK", "internet"], ["SCRANTON", "NASHUA"], ["SCRANTON", "NEWYORK"], ["NASHUA", "NEWYORK"], ["UTICA", "NEWYORK"], ["10.0.1.10", "NEWYORK"]];
const zona = (x: number, z: number, w: number, d: number) => (r: () => number): V3 => {
  // Losa: borde marcado y una trama suave dentro.
  if (r() < 0.45) { const t = r() * 2 * (w + d); const q: V3 = t < w ? [t, 0, 0] : t < w + d ? [w, 0, t - w] : t < 2 * w + d ? [t - w - d, 0, d] : [0, 0, t - 2 * w - d]; return [x - w / 2 + q[0], 720, z - d / 2 + q[2]]; }
  return [x - w / 2 + Math.round((r() * w) / 26) * 26, 720, z - d / 2 + Math.round((r() * d) / 26) * 26];
};
const torre = (p: V3, dc: boolean) => (r: () => number): V3 => {
  const h = dc ? 150 : 84, w = dc ? 74 : 92, d = dc ? 74 : 46, y = Math.round((r() * h) / 9) * 9;
  const cara = r() < 0.5, s = r() < 0.5 ? -0.5 : 0.5, t = r() - 0.5;
  return cara ? [p[0] + t * w, 716 - y, p[2] + s * d] : [p[0] + s * w, 716 - y, p[2] + t * d];
};
export interface Escena { tomados?: string[]; pasos?: [string, string][]; posible?: [string, string]; aislados?: string[]; aSalvo?: string[]; cortado?: boolean }
export const alturaArco = (a: V3, b: V3) => 70 + Math.hypot(a[0] - b[0], a[2] - b[2]) * 0.36;
const cima = (n: string): V3 => { const p = RED[n]; return [p[0], n === "NEWYORK" ? 566 : p[0] < 900 ? 660 : 630, p[2]]; };
export const medioArco = (de: string, a: string): V3 => { const p = cima(de), q = cima(a); return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - alturaArco(p, q), (p[2] + q[2]) / 2]; };
const red = (id: string, e: Escena) => una("red-" + id, () => {
  const f: Figura[] = [
    { n: 15000, en: zona(830, -15, 230, 800), s: 1.7, a: 0.34, c: NOCHE.tenue },
    { n: 17000, en: zona(1230, -30, 270, 860), s: 1.7, a: 0.34, c: NOCHE.tenue },
    { n: 9000, en: zona(1650, -40, 240, 300), s: 1.7, a: 0.34, c: NOCHE.tenue },
  ];
  for (const [n, p] of Object.entries(RED)) {
    const tomado = e.tomados?.includes(n), fuera = p[0] < 900, malo = n.startsWith("192");
    const color = tomado || malo ? NOCHE.ataque : e.aSalvo?.includes(n) ? NOCHE.claro : NOCHE.azul;
    f.push({ n: 6500, en: fuera ? esfera(p[0], 676, p[2], 26) : torre(p, n === "NEWYORK"), s: 2, a: fuera && !malo ? 0.25 : 0.5, c: color });
    f.push({ n: 3000, en: plato(p[0], 717, p[2], 78, 0.9), s: 1.9, a: 0.6, c: color });
    if (e.aislados?.includes(n)) f.push({ n: 9000, en: cubo(p[0], 660, p[2], 172, 158, 128), s: 2.2, a: 0.85, c: NOCHE.claro });
  }
  for (const [a, b] of CONEXIONES) f.push({ n: 1300, en: linea([RED[a][0], 716, RED[a][2]], [RED[b][0], 716, RED[b][2]], 1), s: 1.6, a: 0.4, c: NOCHE.tenue });
  for (const [a, b] of e.pasos ?? []) { const p = cima(a), q = cima(b); f.push({ n: 11000, en: arco(p, q, alturaArco(p, q), 2.6), s: 2.2, a: 0.62, c: NOCHE.ataque, ret: 0.35 }); }
  if (e.posible) {
    const p = cima(e.posible[0]), q = cima(e.posible[1]);
    if (e.cortado) f.push({ n: 4200, s: 2.2, a: 0.5, c: NOCHE.tenue, ret: 0.1, en: (r) => { const v = arco(p, q, alturaArco(p, q), 2.2, 26)(r), t = (v[0] - p[0]) / (q[0] - p[0]); return t < 0.3 ? v : [v[0] + campana(r) * 120, 724 + r() * 12, v[2] + campana(r) * 120]; } });
    else f.push({ n: 8000, en: arco(p, q, alturaArco(p, q), 2.4, 26), s: 2.2, a: 0.75, c: NOCHE.ataque, ret: 0.35 });
  }
  return new Obra().figuras(f, { a: 0.1, s: 1.5, en: (r) => [960 + (r() - 0.5) * 3800, 540 + (r() - 0.5) * 2200, -1300 + r() * 500] })
    .alertasComo({ n: 0, s: 3, a: 0.4, c: NOCHE.estrella, en: (r) => [960 + (r() - 0.5) * 3600, 100 + (r() - 0.5) * 900, -1200 + r() * 300] });
});
const DOS = ["SCRANTON", "NASHUA"];
export const RUTA = [
  red("0", {}),
  red("1", { tomados: ["SCRANTON"], pasos: [["192.168.0.5", "SCRANTON"]] }),
  red("2", { tomados: DOS, pasos: [["192.168.0.5", "SCRANTON"], ["SCRANTON", "NASHUA"]] }),
  red("3", { tomados: DOS, pasos: [["192.168.0.5", "SCRANTON"], ["SCRANTON", "NASHUA"]], posible: ["SCRANTON", "NEWYORK"] }),
  red("4", { tomados: DOS, aislados: DOS, aSalvo: ["NEWYORK", "UTICA", "10.0.1.10"], posible: ["SCRANTON", "NEWYORK"], cortado: true }),
];

// ------------------------------------------------------------ Pilar C: cada incidente, una columna de factores
export const COLUMNAS = { x0: 706, paso: 113, ancho: 76, base: 872, escala: 560 };
/** Color según de dónde sale el dato: observado, deducido por el razonador o sintético. */
const DE_DONDE: Record<string, [string, number]> = { observado: [DIA.azul, 0.72], derivado: ["#7f93f0", 0.62], sintetico: [DIA.pizarra, 0.3] };
export const prioridad = una("prioridad", () => {
  const f: Figura[] = [], { x0, paso, ancho, base, escala } = COLUMNAS;
  DATOS.incidentes.forEach((x, i) => {
    let y = base;
    for (const nombre of FACTORES) {
      const [v, origen] = x.factores[nombre], h = v * escala, [c, a] = DE_DONDE[origen];
      f.push({ n: h * (origen === "sintetico" ? 34 : 62), en: caja(x0 + i * paso, y - h + 3, x0 + i * paso + ancho, y - 1), s: 2, a, c, ret: i * 0.06 });
      y -= h;
    }
  });
  return new Obra().figuras(f, POLVO).alertasComo(polvoAlerta);
});

/** Un incidente de cerca: su columna, tramo a tramo. */
export const DESGLOSE = { x: 800, ancho: 170, base: 900, escala: 700 };
export const desglose = una("desglose", () => {
  const f: Figura[] = [], { x, ancho, base, escala } = DESGLOSE;
  let y = base;
  for (const nombre of FACTORES) {
    const [v, origen] = DATOS.incidentes[0].factores[nombre], h = v * escala, [c, a] = DE_DONDE[origen];
    f.push({ n: h * (origen === "sintetico" ? 110 : 190), en: caja(x, y - h + 5, x + ancho, y - 2), s: 2, a, c });
    y -= h;
  }
  return new Obra().figuras(f, POLVO).alertasComo(polvoAlerta);
});

// ------------------------------------------------------------ demo: el cielo se aparta y deja sitio a la pantalla
export const marco = una("marco", () => new Obra().figuras([], {
  a: 0.34, s: 1.8, c: NOCHE.tenue,
  // Se deja libre la franja de los capítulos y la esquina del número.
  en: (r) => { for (;;) { const a = r() * TAU, d = 1 + Math.pow(r(), 1.7) * 1.1, x = 960 + Math.cos(a) * 1150 * d, y = 540 + Math.sin(a) * 760 * d; if (y < 930 && !(x > 1560 && y < 190)) return [x, y, -200 + r() * 300]; } },
}).alertas((_k, _f, r) => { const a = r() * TAU; return { p: [960 + Math.cos(a) * (1050 + r() * 500), 540 + Math.sin(a) * (660 + r() * 300), 0], s: 5, a: 0.6 }; }));

// ------------------------------------------------------------ resultados
export const EMBUDO = { x0: 800, y0: 330, dx: 53, dy: 74, columnas: 20 };
/** Orden de lectura: primero las que llegan más lejos, para que cada paso apague solo la cola. */
export const celda = (i: number): [number, number] => [EMBUDO.x0 + (i % EMBUDO.columnas) * EMBUDO.dx, EMBUDO.y0 + Math.floor(i / EMBUDO.columnas) * EMBUDO.dy];
const embudo = (llegan: number, alerta: boolean, campanas: boolean) => () => {
  const f: Figura[] = [];
  for (let i = 0; i < 140; i++) {
    const [x, y] = celda(i), dentro = i < llegan, avisa = alerta && i < 13, sola = campanas && i < 5;
    if (!dentro) { f.push({ n: 420, en: anillo(x, y, 11, 1), s: 1.7, a: 0.4, c: DIA.tenue, ret: (i % 20) / 60 }); continue; }
    if (sola) f.push({ n: 900, en: anillo(x, y, 25, 1.4), s: 1.9, a: 0.85, c: DIA.azul });
    f.push({ n: 1150, en: disco(x, y, avisa ? 18 : 15), s: 2.1, a: campanas && !sola ? 0.28 : 0.68, c: alerta ? (avisa ? DIA.azul : DIA.ataque) : DIA.pizarra, ret: (i % 20) / 60 });
  }
  return new Obra().figuras(f, POLVO).alertasComo(polvoAlerta);
};
export const EMBUDOS = [una("e0", embudo(140, false, false)), una("e1", embudo(51, false, false)), una("e2", embudo(49, true, false)), una("e3", embudo(49, true, true))];

export const REJILLA = { x0: 150, y0: 440, d: 66, columnas: 12 };
export const LINEAS = { x0: 1130, ancho: 660, y0: 412, dy: 30 };
const lamina69 = (lineas: boolean) => () => {
  const f: Figura[] = [];
  for (let i = 0; i < 69; i++) {
    const x = REJILLA.x0 + (i % REJILLA.columnas) * REJILLA.d, y = REJILLA.y0 + Math.floor(i / REJILLA.columnas) * REJILLA.d, bien = i < 53, ruido = i >= 64;
    f.push({ n: ruido ? 900 : 1700, en: ruido ? anillo(x, y, 19, 2) : disco(x, y, 21), s: 2.1, a: 0.68, c: bien ? DIA.azul : DIA.ataque, ret: i / 90 });
  }
  if (lineas) {
    const maximo = DATOS.comiset[0][0];
    DATOS.comiset.forEach(([horas, avisos], i) => {
      const y = LINEAS.y0 + i * LINEAS.dy, largo = (horas / maximo) * LINEAS.ancho;
      f.push({ n: 3400 * (horas / maximo), en: linea([LINEAS.x0, y, 0], [LINEAS.x0 + largo, y, 0], 0.9), s: 1.8, a: 0.6, c: DIA.pizarra, ret: i / 30 });
      for (const m of avisos) f.push({ n: 200, en: disco(LINEAS.x0 + (m / maximo) * LINEAS.ancho, y, 5), s: 2, a: 0.8, c: DIA.azul, ret: 0.6 });
    });
  }
  return new Obra().figuras(f, POLVO).alertasComo(polvoAlerta);
};
export const campanas69 = una("69", lamina69(false));
export const campanasYRed = una("69b", lamina69(true));

export const AUC = { x: [230, 1080], y0: 470, d: 50, columnas: 13 };
export const cifraAuc = una("auc", () => {
  const letras = mascara(1500, 560, (c) => { c.font = '400 520px "Fraunces Variable", Georgia, serif'; c.textBaseline = "alphabetic"; c.textAlign = "center"; c.fillText("0,995", 750, 440); });
  return new Obra().figuras([{ n: 150000, en: letras(210, 330), s: 2.2, a: 0.62, c: DIA.azul }], POLVO).alertasComo({ n: 0, en: letras(210, 330, 1, 60), s: 5, a: 0.8, c: DIA.azul });
});
export const ventanas = una("ventanas", () => {
  const f: Figura[] = [];
  [3, 58].forEach((marcadas, j) => {
    for (let i = 0; i < 65; i++) {
      const x = AUC.x[j] + (i % AUC.columnas) * AUC.d, y = AUC.y0 + Math.floor(i / AUC.columnas) * AUC.d, si = i < marcadas;
      f.push({ n: si ? 1700 : 420, en: si ? caja(x - 19, y - 19, x + 19, y + 19) : (r) => { const t = r() * 4, q = t % 1 * 36 - 18, l = Math.floor(t); return [x + (l === 0 ? q : l === 1 ? 18 : l === 2 ? q : -18), y + (l === 0 ? -18 : l === 1 ? q : l === 2 ? 18 : q), 0]; }, s: 2, a: si ? 0.72 : 0.5, c: si ? DIA.ataque : DIA.tenue, ret: j * 0.25 + i / 110 });
    }
  });
  return new Obra().figuras(f, POLVO).alertasComo(polvoAlerta);
});

// Las 41 campañas de robo de credenciales: 32 bien y 9 mal. La regla más estricta quita 8 de unas y 13 de las otras.
export const CRIBA = { x: [180, 1010], y0: 500, d: 74 };
/** Las que se quedan fuera caen a una fila aparte, para que también se puedan contar. */
export const CAIDAS = { y: 868, d: 45, r: 15 };
const criba = (estricta: boolean) => () => {
  const f: Figura[] = [];
  const poner = (x: number, y: number, c: string, cae: boolean, i: number, xc = 0) => {
    f.push({ n: cae ? 600 : 3000, en: cae ? anillo(x, y, 24, 1.3) : disco(x, y, 26), s: 2.1, a: cae ? 0.55 : 0.68, c, ret: i / 60 });
    if (cae) f.push({ n: 2400, s: 2, a: 0.3, c, ret: 0.1 + i / 60, en: disco(xc, CAIDAS.y, CAIDAS.r) });
  };
  for (let i = 0; i < 32; i++) poner(CRIBA.x[0] + (i % 8) * CRIBA.d, CRIBA.y0 + Math.floor(i / 8) * CRIBA.d, DIA.azul, estricta && i >= 19, i, CRIBA.x[0] - 10 + (i - 19) * CAIDAS.d);
  for (let i = 0; i < 9; i++) poner(CRIBA.x[1] + (i % 3) * CRIBA.d, CRIBA.y0 + Math.floor(i / 3) * CRIBA.d, DIA.ataque, estricta && i >= 1, i, CRIBA.x[1] - 10 + (i - 1) * CAIDAS.d);
  return new Obra().figuras(f, POLVO).alertasComo(polvoAlerta);
};
export const cribaAntes = una("criba0", criba(false));
export const cribaDespues = una("criba1", criba(true));

// ------------------------------------------------------------ impacto: todo cabe en un portátil
export const portatil = una("portatil", () => {
  const cx = 1390, y = 700, w = 620, h = 380, d = 400, z0 = 130;
  const z = zeta(cx, 0, 210, 0);
  const tapa = (px: number, alto: number, delante = 0): V3 => [px, y - alto * 0.97, z0 - d - alto * 0.22 + delante];
  const f: Figura[] = [
    { n: 34000, s: 1.9, a: 0.4, c: DIA.pizarra, en: (r) => { const t = r(), u = r(); const borde = r() < 0.4; return borde ? (r() < 0.5 ? tapa(cx - w / 2 + t * w, r() < 0.5 ? 0 : h) : tapa(cx + (r() < 0.5 ? -w / 2 : w / 2), u * h)) : tapa(cx - w / 2 + 16 + t * (w - 32), 16 + u * (h - 32)); } },
    { n: 40000, s: 2.1, a: 0.66, c: DIA.azul, ret: 0.4, en: (r) => { const p = z(r); return tapa(p[0], h / 2 - p[1], 4); } },
    { n: 30000, s: 1.9, a: 0.42, c: DIA.pizarra, ret: 0.15, en: (r) => { const t = r(), u = r(); return r() < 0.35 ? (r() < 0.5 ? [cx - w / 2 + t * w, y, z0 - (r() < 0.5 ? 0 : d)] : [cx + (r() < 0.5 ? -w / 2 : w / 2), y, z0 - u * d]) : [cx - w / 2 + 40 + Math.floor(t * 14) * ((w - 80) / 14) + r() * 30, y, z0 - d + 40 + Math.floor(u * 5) * 44 + r() * 30]; } },
    { n: 6000, s: 1.9, a: 0.4, c: DIA.pizarra, ret: 0.2, en: caja3(cx - 90, y, z0 - 120, 180, 90) },
  ];
  return new Obra().figuras(f, POLVO).alertasComo(polvoAlerta);
});
function caja3(x: number, y: number, z: number, w: number, d: number) { return (r: () => number): V3 => [x + r() * w, y, z + r() * d]; }

// ------------------------------------------------------------ futuro: las 36 acciones que hoy no ve ninguna regla
export const FUTURO = { x: 470, y: 560, radio: 250 };
export const futuro = una("futuro", () => {
  const f: Figura[] = [], { x, y, radio } = FUTURO;
  f.push({ n: 46000, en: zeta(x, y, 210, 40), s: 2.1, a: 0.42, c: NOCHE.azul });
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU - Math.PI / 2, cx = x + Math.cos(a) * radio, cy = y + Math.sin(a) * radio;
    f.push({ n: 1500, en: esfera(cx, cy, 0, 11, 0.4), s: 1.9, a: 0.6, c: NOCHE.ataque, ret: i / 50 });
    f.push({ n: 340, en: linea([x + Math.cos(a) * 160, y + Math.sin(a) * 160, 0], [cx, cy, 0], 0.7, 7), s: 1.6, a: 0.4, c: NOCHE.tenue, ret: i / 50 });
  }
  return new Obra().figuras(f, { a: 0.2, s: 1.6 }).alertas((_k, _f, r) => ({ p: [960 + campana(r) * 1500, 540 + campana(r) * 850, -300], s: 4, a: 0.4 }));
});
export const sombra = una("sombra", () => new Obra().figuras([], { a: 0.2, s: 1.6 }).alertas((_k, _f, r) => ({ p: [960 + campana(r) * 1500, 540 + campana(r) * 850, -300], s: 4, a: 0.4 })));
