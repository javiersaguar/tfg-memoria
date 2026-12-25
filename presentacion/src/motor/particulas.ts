// Motor de partículas en WebGL2, sin bibliotecas. Dibuja los 196.081 registros y los lleva de una
// formación a otra: cada partícula sale cuando le toca, hace un arco y se posa. Si llega una orden a
// mitad de camino, el viaje sigue desde donde esté cada punto.
// Las coordenadas son píxeles del lienzo (1920 × 1080, y hacia abajo) con profundidad z: lo que está en
// z = 0 y se mira de frente cae exactamente en el mismo píxel que el HTML de encima.
import { N, dado } from "./datos";

export interface Formacion {
  pos: Float32Array; // x, y, z y tamaño
  col: Uint8Array; // color y opacidad
  ret: Uint8Array; // retardo de salida y flujo continuo, 0–255
}
/** `ox` y `oy` desplazan la escena en la pantalla: permiten girar algo sobre sí mismo sin tenerlo en el centro. */
export interface Camara { x: number; y: number; z: number; dist: number; giro: number; incl: number; ox: number; oy: number }
export interface Plano {
  forma: () => Formacion;
  camara?: Partial<Camara>;
  /** Vaivén lento de la cámara, en radianes (solo con movimiento). */
  vaiven?: number;
  /** Giro continuo, en radianes por segundo. */
  rotar?: number;
  oscura: boolean;
  duracion?: number;
  /** Parte del viaje que se reparte en retardos (0 = todas a la vez). */
  reparto?: number;
  arco?: number;
  dispersion?: number;
  deriva?: number;
  /** Tramos por los que corre el flujo: origen, largo de cada tramo y velocidad. */
  flujo?: [number, number, number];
  /** Cuánto se apaga lo lejano (0 = nada). */
  niebla?: number;
}

export const DIST = 1600;
/** Fuerza del resplandor de noche. */
export const BRILLO = 0.55;
export const FRENTE: Camara = { x: 960, y: 540, z: 0, dist: DIST, giro: 0, incl: 0, ox: 0, oy: 0 };

/** Posición en el lienzo de un punto del espacio, su escala y su profundidad. */
export function proyectar(c: Camara, x: number, y: number, z: number): [number, number, number] {
  const dx = x - c.x, dy = y - c.y, dz = z - c.z;
  const cg = Math.cos(c.giro), sg = Math.sin(c.giro), ci = Math.cos(c.incl), si = Math.sin(c.incl);
  const x1 = dx * cg + dz * sg, z1 = -dx * sg + dz * cg;
  const y2 = dy * ci - z1 * si, z2 = dy * si + z1 * ci;
  const s = DIST / Math.max(c.dist - z2, 1);
  return [960 + c.ox + x1 * s, 540 + c.oy + y2 * s, s];
}

const VS = `#version 300 es
precision highp float;
in vec4 aA; in vec4 aB; in vec4 cA; in vec4 cB; in vec2 aR; in vec4 aS;
uniform float uP, uReparto, uArco, uDisp, uT, uTf, uDeriva, uEscala, uDist, uNiebla;
uniform vec2 uMedio, uSitio; uniform vec3 uCam, uFlujo; uniform vec4 uRot;
out vec4 vC; out float vT;
void main() {
  float t = clamp((uP - aR.x * uReparto) / (1.0 - uReparto), 0.0, 1.0);
  t = t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) * 0.5;
  vec4 p = mix(aA, aB, t);
  float w = sin(3.14159265 * t);
  vec3 d = aB.xyz - aA.xyz;
  p.xyz += vec3(-d.y, d.x, (aS.z - 0.5) * length(d.xy)) * w * uArco * (0.2 + 0.8 * aS.x);
  p.xyz += (aS.xyz - 0.5) * w * uDisp;
  vec4 c = mix(cA, cB, t);
  if (aR.y > 0.0 && uFlujo.y > 0.0) {
    float q = (p.x - uFlujo.x) / uFlujo.y, tramo = floor(q);
    q = fract(q - tramo + uTf * uFlujo.z * (0.6 + 0.8 * aR.y));
    p.x = uFlujo.x + (tramo + q) * uFlujo.y;
  }
  p.xyz += uDeriva * vec3(sin(uT * (0.3 + 0.4 * aS.x) + aS.y * 6.283), cos(uT * (0.25 + 0.4 * aS.y) + aS.z * 6.283), sin(uT * (0.2 + 0.4 * aS.z) + aS.x * 6.283));
  vec3 q = p.xyz - uCam;
  vec3 r = vec3(q.x * uRot.x + q.z * uRot.y, q.y, -q.x * uRot.y + q.z * uRot.x);
  float y2 = r.y * uRot.z - r.z * uRot.w, z2 = r.y * uRot.w + r.z * uRot.z;
  float hondo = uDist - z2;
  if (hondo < 60.0 || c.a < 0.004) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
  float s = 1600.0 / hondo;
  gl_Position = vec4((r.x * s + uSitio.x) / uMedio.x, -(y2 * s + uSitio.y) / uMedio.y, 0.0, 1.0);
  float tam = p.w * s * uEscala;
  // Un punto menor que un píxel se pinta de un píxel y más tenue: así no parpadea al moverse.
  gl_PointSize = max(tam, 1.0);
  c.a *= min(tam, 1.0);
  c.a *= mix(1.0, clamp(1.55 - hondo / uDist * 0.85, 0.06, 1.0), uNiebla);
  vC = c; vT = gl_PointSize;
}`;
const FS = `#version 300 es
precision mediump float;
in vec4 vC; in float vT; out vec4 o; uniform float uSuma;
void main() {
  float a = 1.0;
  if (vT > 1.6) {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    // De noche, las grandes son estrellas: un núcleo y un halo. De día, discos limpios.
    // Un punto de dos o tres píxeles no tiene sitio para ser redondo: se pinta entero o quedaría apagado.
    float disco = mix(1.0, clamp((1.0 - d) * vT * 0.5, 0.0, 1.0), smoothstep(2.6, 4.5, vT));
    float halo = smoothstep(5.0, 11.0, vT) * uSuma;
    float estrella = smoothstep(0.42, 0.22, d) + 0.5 * pow(max(1.0 - d, 0.0), 2.0);
    a = mix(disco, min(estrella, 1.0), halo);
  }
  float A = vC.a * a;
  o = vec4(vC.rgb * A, A * (1.0 - uSuma));
}`;

// Revelado. Los puntos se suman en una textura de coma flotante y aquí se pasan a pantalla: donde hay
// muchos el color llega a su tope sin volverse blanco (el naranja del atacante sigue siendo naranja), y
// lo brillante deja un resplandor alrededor.
const VS_PANTALLA = `#version 300 es
out vec2 v; void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); v = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
const FS_DESENFOQUE = `#version 300 es
precision mediump float; in vec2 v; out vec4 o; uniform sampler2D uTex; uniform vec2 uPaso;
void main() {
  vec4 s = min(texture(uTex, v), 4.0) * 0.227;
  s += (min(texture(uTex, v + uPaso * 1.385), 4.0) + min(texture(uTex, v - uPaso * 1.385), 4.0)) * 0.316;
  s += (min(texture(uTex, v + uPaso * 3.231), 4.0) + min(texture(uTex, v - uPaso * 3.231), 4.0)) * 0.0703;
  o = s;
}`;
/** Reduce a un cuarto promediando los dieciséis puntos: sin esto el desenfoque deja una trama a cuadros. */
const FS_REDUCE = `#version 300 es
precision mediump float; in vec2 v; out vec4 o; uniform sampler2D uTex; uniform vec2 uPaso;
void main() {
  o = (min(texture(uTex, v + uPaso), 4.0) + min(texture(uTex, v - uPaso), 4.0)
    + min(texture(uTex, v + vec2(uPaso.x, -uPaso.y)), 4.0) + min(texture(uTex, v + vec2(-uPaso.x, uPaso.y)), 4.0)) * 0.25;
}`;
const FS_REVELADO = `#version 300 es
precision mediump float; in vec2 v; out vec4 o; uniform sampler2D uTex, uLuz; uniform float uNoche;
void main() {
  vec4 c = texture(uTex, v);
  c.rgb += texture(uLuz, v).rgb * ${BRILLO} * uNoche;
  float m = max(max(c.r, c.g), c.b);
  vec3 q = c.rgb / max(m, 1.0);
  q = mix(q, vec3(1.0), smoothstep(2.0, 14.0, m) * 0.3 * uNoche);
  o = vec4(q, max(min(c.a, 1.0), uNoche * min(m, 1.0)));
}`;

const ATRIBUTOS = ["aA", "aB", "cA", "cB", "aR", "aS"] as const;
const semillas = (() => {
  const r = dado(5), s = new Uint8Array(N * 4);
  for (let i = 0; i < s.length; i++) s[i] = r() * 256;
  return s;
})();
const suave = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

interface Lamina { tex: WebGLTexture; marco: WebGLFramebuffer; w: number; h: number }
interface Cuarto { reduce: WebGLProgram; uMitad: WebGLUniformLocation | null; desenfoque: WebGLProgram; uPaso: WebGLUniformLocation | null; revelado: WebGLProgram; uNoche: WebGLUniformLocation | null; grande: Lamina; a: Lamina; b: Lamina }

export class Motor {
  private gl: WebGL2RenderingContext;
  private puntos: WebGLProgram;
  private cuarto: Cuarto | null = null;
  private bufer: Record<string, WebGLBuffer> = {};
  private u: Record<string, WebGLUniformLocation | null> = {};
  private A: Formacion;
  private B: Formacion;
  private plano: Plano;
  private previo: Plano;
  private inicio = 0;
  private llegada = 0;
  private nace = 0;
  private medida = { n: 0, suma: 0, ultima: 0 };
  private calidad = 1.5;
  private suma: number;
  private espera = 0;
  camara: Camara;
  private velocidad: Camara = { x: 0, y: 0, z: 0, dist: 0, giro: 0, incl: 0, ox: 0, oy: 0 };
  private antes = 0;
  private vuelta = 0;
  private bucle = 0;
  escala = 1;
  alPintar: ((c: Camara) => void) | null = null;

  constructor(private lienzo: HTMLCanvasElement, plano: Plano) {
    const gl = lienzo.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("Este navegador no tiene WebGL2");
    this.gl = gl;
    const p = (this.puntos = this.programa(VS, FS));
    // Sin texturas de coma flotante se pinta directamente en pantalla, como en cualquier otro caso de suma.
    if (gl.getExtension("EXT_color_buffer_float")) {
      const d = this.programa(VS_PANTALLA, FS_DESENFOQUE), m = this.programa(VS_PANTALLA, FS_REDUCE), v = this.programa(VS_PANTALLA, FS_REVELADO);
      gl.useProgram(v);
      gl.uniform1i(gl.getUniformLocation(v, "uLuz"), 1);
      this.cuarto = { reduce: m, uMitad: gl.getUniformLocation(m, "uPaso"), desenfoque: d, uPaso: gl.getUniformLocation(d, "uPaso"), revelado: v, uNoche: gl.getUniformLocation(v, "uNoche"), grande: this.lamina(), a: this.lamina(), b: this.lamina() };
    }
    gl.useProgram(p);
    for (const n of ["uP", "uReparto", "uArco", "uDisp", "uT", "uTf", "uDeriva", "uEscala", "uDist", "uNiebla", "uMedio", "uSitio", "uCam", "uFlujo", "uRot", "uSuma"]) this.u[n] = gl.getUniformLocation(p, n);
    gl.bindVertexArray(gl.createVertexArray());
    ATRIBUTOS.forEach((a, i) => {
      this.bufer[a] = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufer[a]);
      gl.enableVertexAttribArray(i);
      if (i < 2) { gl.bufferData(gl.ARRAY_BUFFER, N * 16, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 0, 0); }
      else if (a === "aR") { gl.bufferData(gl.ARRAY_BUFFER, N * 2, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(i, 2, gl.UNSIGNED_BYTE, true, 0, 0); }
      else { gl.bufferData(gl.ARRAY_BUFFER, N * 4, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(i, 4, gl.UNSIGNED_BYTE, true, 0, 0); }
    });
    this.subir("aS", semillas);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    this.plano = this.previo = plano;
    this.A = this.B = plano.forma();
    this.camara = { ...FRENTE, ...plano.camara };
    this.suma = plano.oscura ? 1 : 0;
    this.subirFormas();
    this.nace = this.antes = performance.now() / 1000;
    this.inicio = -1e9;
  }

  private programa(vs: string, fs: string) {
    const { gl } = this, p = gl.createProgram()!;
    for (const [tipo, codigo] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(tipo)!;
      gl.shaderSource(s, codigo);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "sombreador");
      gl.attachShader(p, s);
    }
    if (vs === VS) ATRIBUTOS.forEach((a, i) => gl.bindAttribLocation(p, i, a));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "programa");
    return p;
  }
  private lamina(): Lamina {
    const { gl } = this, tex = gl.createTexture()!, marco = gl.createFramebuffer()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, marco);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { tex, marco, w: 0, h: 0 };
  }
  private enLamina(l: Lamina, w: number, h: number) {
    const { gl } = this;
    if (l.w !== w || l.h !== h) {
      gl.bindTexture(gl.TEXTURE_2D, l.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      l.w = w; l.h = h;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, l.marco);
    gl.viewport(0, 0, w, h);
  }
  /** Pasa a pantalla lo que se ha sumado: dos desenfoques a un cuarto de tamaño y el revelado. */
  private revelar(w: number, h: number) {
    const { gl } = this, c = this.cuarto!, qw = Math.max(w >> 2, 1), qh = Math.max(h >> 2, 1);
    gl.disable(gl.BLEND);
    if (this.suma > 0.01) {
      this.enLamina(c.b, qw, qh);
      gl.useProgram(c.reduce);
      gl.bindTexture(gl.TEXTURE_2D, c.grande.tex);
      gl.uniform2f(c.uMitad, 1 / w, 1 / h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.useProgram(c.desenfoque);
      let origen = c.b;
      for (const [x, y, destino] of [[1, 0, c.a], [0, 1, c.b], [1.6, 0, c.a], [0, 1.6, c.b]] as const) {
        this.enLamina(destino, qw, qh);
        gl.bindTexture(gl.TEXTURE_2D, origen.tex);
        gl.uniform2f(c.uPaso, x / qw, y / qh);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        origen = destino;
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.useProgram(c.revelado);
    gl.uniform1f(c.uNoche, this.suma);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, c.b.tex);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, c.grande.tex);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND);
  }

  private subir(a: string, d: ArrayBufferView) {
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.bufer[a]);
    this.gl.bufferSubData(this.gl.ARRAY_BUFFER, 0, d as Uint8Array);
  }
  private subirFormas() {
    this.subir("aA", this.A.pos); this.subir("cA", this.A.col);
    this.subir("aB", this.B.pos); this.subir("cB", this.B.col); this.subir("aR", this.B.ret);
  }

  private avance(ahora: number) {
    return Math.min((ahora - this.inicio) / (this.plano.duracion ?? 2), 1);
  }

  /** Dónde está ahora cada punto: la misma cuenta que hace el sombreador, para no dar saltos al cambiar de rumbo. */
  private actual(ahora: number): Formacion {
    const p = this.avance(ahora), { A, B, plano } = this;
    const fl = plano.flujo, tf = Math.max(ahora - this.llegada, 0);
    if (p >= 1 && !fl) return B;
    const rep = plano.reparto ?? 0.45, arco = plano.arco ?? 0.12, disp = plano.dispersion ?? 90;
    const pos = new Float32Array(N * 4), col = new Uint8Array(N * 4);
    for (let i = 0; i < N; i++) {
      const k = i * 4, t = suave(Math.min(Math.max((p - (B.ret[i * 2] / 255) * rep) / (1 - rep), 0), 1)), w = Math.sin(Math.PI * t);
      const dx = B.pos[k] - A.pos[k], dy = B.pos[k + 1] - A.pos[k + 1];
      const s0 = semillas[k] / 255, s1 = semillas[k + 1] / 255, s2 = semillas[k + 2] / 255, g = w * arco * (0.2 + 0.8 * s0);
      let x = A.pos[k] + dx * t - dy * g + (s0 - 0.5) * w * disp;
      if (fl && B.ret[i * 2 + 1] && p >= 1) {
        const q = (x - fl[0]) / fl[1], tramo = Math.floor(q), v = q - tramo + tf * fl[2] * (0.6 + 0.8 * (B.ret[i * 2 + 1] / 255));
        x = fl[0] + (tramo + v - Math.floor(v)) * fl[1];
      }
      pos[k] = x;
      pos[k + 1] = A.pos[k + 1] + dy * t + dx * g + (s1 - 0.5) * w * disp;
      pos[k + 2] = A.pos[k + 2] + (B.pos[k + 2] - A.pos[k + 2]) * t + (s2 - 0.5) * (Math.hypot(dx, dy) * g + w * disp);
      pos[k + 3] = A.pos[k + 3] + (B.pos[k + 3] - A.pos[k + 3]) * t;
      for (let j = 0; j < 4; j++) col[k + j] = A.col[k + j] + (B.col[k + j] - A.col[k + j]) * t;
    }
    return { pos, col, ret: B.ret };
  }

  ir(plano: Plano) {
    if (plano.oscura !== this.plano.oscura) this.espera = plano.oscura ? 0.66 : 0.36;
    if (plano === this.plano) return;
    const ahora = performance.now() / 1000, destino = plano.forma();
    if (destino !== this.B) {
      this.A = this.actual(ahora);
      this.B = destino;
      this.subirFormas();
      this.inicio = ahora;
      this.llegada = ahora + (plano.duracion ?? 2);
    }
    this.previo = this.plano;
    this.plano = plano;
  }

  arrancar() {
    const paso = () => { this.bucle = requestAnimationFrame(paso); this.pintar(performance.now() / 1000); };
    paso();
  }
  parar() {
    cancelAnimationFrame(this.bucle);
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }

  private moverCamara(dt: number, ahora: number) {
    const meta = { ...FRENTE, ...this.plano.camara };
    this.vuelta = this.plano.rotar ? this.vuelta + this.plano.rotar * dt : 0;
    if (this.plano.vaiven) meta.giro += Math.sin((ahora - this.nace) * 0.22) * this.plano.vaiven;
    meta.giro += this.vuelta;
    // Muelle sin rebote: arranca y frena solo, y admite un destino nuevo en cualquier momento.
    const w = 3.6;
    for (const k of Object.keys(meta) as (keyof Camara)[]) {
      let falta = this.camara[k] - meta[k];
      if (k === "giro" && !this.plano.rotar) falta = Math.atan2(Math.sin(falta), Math.cos(falta));
      const c = (this.velocidad[k] + w * falta) * dt, e = Math.exp(-w * dt);
      this.velocidad[k] = (this.velocidad[k] - w * c) * e;
      this.camara[k] = meta[k] + (falta + c) * e;
    }
    // Los puntos cambian de modo cuando el papel ya ha pasado por encima; antes darían un destello.
    this.espera = Math.max(this.espera - dt, 0);
    if (!this.espera) this.suma += ((this.plano.oscura ? 1 : 0) - this.suma) * (1 - Math.exp(-dt * 8));
  }

  pintar(ahora: number) {
    const { gl, u, plano, lienzo } = this;
    const dt = Math.min(ahora - this.antes, 0.05);
    this.medir(ahora);
    this.antes = ahora;
    this.moverCamara(dt, ahora);
    const ancho = lienzo.clientWidth || 1920, alto = lienzo.clientHeight || 1080, dpr = Math.min(devicePixelRatio || 1, this.calidad);
    const w = Math.max(Math.round(ancho * dpr), 1), h = Math.max(Math.round(alto * dpr), 1);
    if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; }
    if (this.cuarto) this.enLamina(this.cuarto.grande, w, h);
    else gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.puntos);
    const c = this.camara, p = this.avance(ahora), mezcla = Math.min(p * 1.6, 1);
    const entre = (a: number, b: number) => a + (b - a) * mezcla;
    gl.uniform1f(u.uP, p);
    gl.uniform1f(u.uReparto, plano.reparto ?? 0.45);
    gl.uniform1f(u.uArco, plano.arco ?? 0.12);
    gl.uniform1f(u.uDisp, plano.dispersion ?? 90);
    gl.uniform1f(u.uT, ahora - this.nace);
    gl.uniform1f(u.uTf, Math.max(ahora - this.llegada, 0));
    gl.uniform1f(u.uDeriva, entre(this.previo.deriva ?? 2, plano.deriva ?? 2));
    gl.uniform1f(u.uEscala, this.escala * dpr);
    gl.uniform1f(u.uDist, c.dist);
    gl.uniform1f(u.uNiebla, entre(this.previo.niebla ?? 0, plano.niebla ?? 0));
    gl.uniform2f(u.uMedio, ancho / 2 / this.escala, alto / 2 / this.escala);
    gl.uniform2f(u.uSitio, c.ox, c.oy);
    gl.uniform3f(u.uCam, c.x, c.y, c.z);
    gl.uniform3f(u.uFlujo, ...(plano.flujo ?? [0, 0, 0]));
    gl.uniform4f(u.uRot, Math.cos(c.giro), Math.sin(c.giro), Math.cos(c.incl), Math.sin(c.incl));
    gl.uniform1f(u.uSuma, this.suma);
    gl.drawArrays(gl.POINTS, 0, N);
    if (this.cuarto) this.revelar(w, h);
    this.alPintar?.(c);
  }

  // Si el ordenador del aula va justo, baja la nitidez de los puntos antes que la fluidez.
  private medir(ahora: number) {
    const m = this.medida, dt = ahora - this.antes;
    if (dt > 0.25) return;
    m.n++; m.suma += dt;
    if (m.n === 45) {
      if (m.suma / m.n > 0.026 && this.calidad > 0.6) this.calidad = Math.max(this.calidad * 0.75, 0.6);
      m.n = 0; m.suma = 0;
    }
  }
}
