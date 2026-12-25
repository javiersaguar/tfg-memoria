// La misma imagen final que el motor, calculada por programa y sin movimiento. Se usa para imprimir, si
// el sistema pide reducir el movimiento, con ?fx=0 y en ordenadores sin WebGL2.
import { N } from "./datos";
import { BRILLO, DIST, FRENTE, type Plano } from "./particulas";

export function pintarQuieto(lienzo: HTMLCanvasElement, plano: Plano, ancho: number, alto: number, escala: number) {
  const w = Math.max(Math.round(ancho), 1), h = Math.max(Math.round(alto), 1);
  lienzo.width = w; lienzo.height = h;
  const f = plano.forma(), c = { ...FRENTE, ...plano.camara }, suma = plano.oscura, niebla = plano.niebla ?? 0;
  const cg = Math.cos(c.giro), sg = Math.sin(c.giro), ci = Math.cos(c.incl), si = Math.sin(c.incl);
  const v = new Float32Array(w * h * 4);
  const punto = (x: number, y: number, r: number, g: number, b: number, a: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h || a <= 0) return;
    const k = (y * w + x) * 4, q = 1 - (suma ? 0 : a);
    v[k] = v[k] * q + r * a; v[k + 1] = v[k + 1] * q + g * a; v[k + 2] = v[k + 2] * q + b * a; v[k + 3] = v[k + 3] * q + (suma ? 0 : a);
  };
  for (let i = 0; i < N; i++) {
    const k = i * 4;
    let a = f.col[k + 3] / 255;
    if (a < 0.004) continue;
    const dx = f.pos[k] - c.x, dy = f.pos[k + 1] - c.y, dz = f.pos[k + 2] - c.z;
    const x1 = dx * cg + dz * sg, z1 = -dx * sg + dz * cg, y2 = dy * ci - z1 * si, hondo = c.dist - (dy * si + z1 * ci);
    if (hondo < 60) continue;
    const s = DIST / hondo, x = w / 2 + (c.ox + x1 * s) * escala, y = h / 2 + (c.oy + y2 * s) * escala, crudo = f.pos[k + 3] * s * escala, t = Math.max(crudo, 1);
    a *= Math.min(crudo, 1) * (1 + (Math.min(Math.max(1.55 - (hondo / c.dist) * 0.85, 0.06), 1) - 1) * niebla);
    const r = f.col[k] / 255, g = f.col[k + 1] / 255, b = f.col[k + 2] / 255;
    if (t <= 2.6) {
      // Punto pequeño: su superficie se reparte entre los cuatro píxeles que toca.
      const px = x - 0.5, py = y - 0.5, x0 = Math.floor(px), y0 = Math.floor(py), fx = px - x0, fy = py - y0, e = Math.min(t * t, 4) * a;
      punto(x0, y0, r, g, b, Math.min((1 - fx) * (1 - fy) * e, 1)); punto(x0 + 1, y0, r, g, b, Math.min(fx * (1 - fy) * e, 1));
      punto(x0, y0 + 1, r, g, b, Math.min((1 - fx) * fy * e, 1)); punto(x0 + 1, y0 + 1, r, g, b, Math.min(fx * fy * e, 1));
      continue;
    }
    const q = Math.min(Math.max((t - 5) / 6, 0), 1), halo = suma ? q * q * (3 - 2 * q) : 0, g1 = Math.min((t - 2.6) / 1.9, 1), redondo = g1 * g1 * (3 - 2 * g1);
    for (let yy = Math.floor(y - t / 2); yy <= y + t / 2; yy++) for (let xx = Math.floor(x - t / 2); xx <= x + t / 2; xx++) {
      const d = (Math.hypot(xx + 0.5 - x, yy + 0.5 - y) * 2) / t;
      const disco = 1 + (Math.min(Math.max((1 - d) * t * 0.5, 0), 1) - 1) * redondo, u = Math.min(Math.max((0.42 - d) / 0.2, 0), 1);
      punto(xx, yy, r, g, b, a * (disco + (Math.min(u * u * (3 - 2 * u) + 0.5 * Math.max(1 - d, 0) ** 2, 1) - disco) * halo));
    }
  }
  if (suma) resplandor(v, w, h);
  const ctx = lienzo.getContext("2d")!, img = ctx.createImageData(w, h), o = img.data;
  for (let k = 0; k < v.length; k += 4) {
    // De noche los colores se suman: donde hay muchos puntos el color llega a su tope sin quemarse a blanco.
    const m = Math.max(v[k], v[k + 1], v[k + 2]), A = suma ? Math.min(m, 1) : v[k + 3];
    if (A <= 0) continue;
    const q = suma ? Math.min(Math.max((m - 2) / 12, 0), 1) : 0, blanco = q * q * (3 - 2 * q) * 0.3, tope = suma ? m : A;
    for (let j = 0; j < 3; j++) o[k + j] = ((v[k + j] / tope) * (1 - blanco) + blanco) * 255;
    o[k + 3] = A * 255;
  }
  ctx.putImageData(img, 0, 0);
}

/** Resplandor como el del motor: se reduce a un cuarto, se desenfoca y se suma. */
function resplandor(v: Float32Array, w: number, h: number) {
  const qw = Math.ceil(w / 4) + 1, qh = Math.ceil(h / 4) + 1, radio = Math.max(Math.round((3 * w) / 1920), 1);
  let a = new Float32Array(qw * qh * 3), b = new Float32Array(qw * qh * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let j = 0; j < 3; j++) a[((y >> 2) * qw + (x >> 2)) * 3 + j] += Math.min(v[(y * w + x) * 4 + j], 4) / 16;
  for (let vez = 0; vez < 6; vez++) {
    // Media móvil, alternando filas y columnas: tres pasadas de cada una se parecen a una campana.
    const filas = vez % 2 === 0, largo = filas ? qw : qh, lineas = filas ? qh : qw, paso = (filas ? 1 : qw) * 3, salto = (filas ? qw : 1) * 3;
    for (let l = 0; l < lineas; l++) for (let j = 0; j < 3; j++) {
      let s = 0;
      const en = (i: number) => a[l * salto + Math.min(Math.max(i, 0), largo - 1) * paso + j];
      for (let i = -radio; i <= radio; i++) s += en(i);
      for (let i = 0; i < largo; i++) { b[l * salto + i * paso + j] = s / (2 * radio + 1); s += en(i + radio + 1) - en(i - radio); }
    }
    [a, b] = [b, a];
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const gx = Math.max((x + 0.5) / 4 - 0.5, 0), gy = Math.max((y + 0.5) / 4 - 0.5, 0), x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0, k = (y0 * qw + x0) * 3;
    for (let j = 0; j < 3; j++) v[(y * w + x) * 4 + j] += BRILLO * ((a[k + j] * (1 - fx) + a[k + 3 + j] * fx) * (1 - fy) + (a[k + qw * 3 + j] * (1 - fx) + a[k + qw * 3 + 3 + j] * fx) * fy);
  }
}
