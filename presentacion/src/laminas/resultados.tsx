import { motion } from "motion/react";
import { Aparece, Contador, Paso, Relevo, SUAVE, Titular, useEstatico } from "../animacion";
import { AUC, CAIDAS, CRIBA, EMBUDOS, LINEAS, REJILLA, campanas69, campanasYRed, cifraAuc, cribaAntes, cribaDespues, marco, ventanas } from "../motor/formaciones";
import type { Plano } from "../motor/particulas";
import type { Lamina } from "../tipos";
import { Caja } from "./piezas";
import d1 from "../img/d1.webp";
import d2 from "../img/d2.webp";
import d3 from "../img/d3.webp";
import d4 from "../img/d4.webp";
import d5 from "../img/d5.webp";

const IV = "Demostración", V = "Resultados";

// ---------------------------------------------------------------- demostración
// Capturas del portal (1600 × 900). Cada una se abre entera y se acerca a lo que se está contando.
const DEMO = [
  { img: d1, t: "Qué pasa y *qué hacer*", x: "El atacante ha tomado NASHUA y SCRANTON. Aislar los dos lo detiene.", foco: [236, 52, 1364] },
  { img: d2, t: "El ataque, *paso a paso*", x: "Un carril por equipo. Al final, lo que aún podría hacer.", foco: [240, 108, 956] },
  { img: d4, t: "Prioridad *con pruebas*", x: "Cada factor enseña su valor y de dónde sale.", foco: [690, 380, 910] },
  { img: d3, t: "Aquí *se equivoca*", x: "Una sola orden remota abre 120 procesos en un segundo. LSASS es uno más. Se marca «No lo es» y deja de contar.", foco: [700, 110, 900] },
  { img: d5, t: "Lo mínimo *y lo que cuesta*", x: "Dos equipos aislados y el resto a salvo. No se ejecuta nada.", foco: [236, 52, 1364] },
];
const MARCO: Plano = { forma: marco, oscura: true, duracion: 2.2, arco: 0.3, deriva: 6, vaiven: 0.05 };
const PANTALLA = { x: 540, y: 168, w: 1284, h: 722.25 };
function Demo({ paso }: { paso: number }) {
  const estatico = useEstatico(), d = DEMO[paso];
  return (
    <>
      <Caja x={96} y={168} w={400}>
        <Titular key={paso} texto={d.t} tamano={64} />
        <Relevo clave={paso} className="texto" style={{ marginTop: 26, fontSize: 28 }}>{d.x}</Relevo>
      </Caja>
      <Caja x={96} y={790} w={400}>
        <Aparece retardo={0.7}><a className="boton" href="http://localhost:5173/?caso=dia1" target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>Abrir el portal</a></Aparece>
      </Caja>
      <motion.div className="pantalla" style={{ left: PANTALLA.x, top: PANTALLA.y, width: PANTALLA.w, height: PANTALLA.h, transformPerspective: 1800, transformOrigin: "50% 100%" }}
        initial={estatico ? false : { opacity: 0, rotateX: 38, y: 220, scale: 0.86 }} animate={{ opacity: 1, rotateX: 0, y: 0, scale: 1 }} transition={{ duration: 1.3, delay: 0.25, ease: SUAVE }}>
        {DEMO.map(({ img, foco: [x, y, w] }, i) => {
          const s = 1600 / w, px = PANTALLA.w / 1600, cerca = { x: -x * px * s, y: -y * px * s, scale: s };
          return (
            <motion.img key={i} src={img} alt="" draggable={false} style={{ position: "absolute", inset: 0, transformOrigin: "0 0", zIndex: i === paso ? 2 : 1 }}
              initial={false}
              animate={i === paso ? { opacity: 1, ...cerca } : { opacity: 0, x: 0, y: 0, scale: 1 }}
              transition={estatico ? { duration: 0 } : i === paso ? { opacity: { duration: 0.45 }, default: { duration: 1.5, delay: paso ? 0.6 : 1.7, ease: [0.65, 0, 0.35, 1] } } : { opacity: { duration: 0.4, delay: 0.1 }, default: { duration: 0, delay: 0.6 } }} />
          );
        })}
      </motion.div>
    </>
  );
}

// ---------------------------------------------------------------- embudo
const EMB: Plano[] = EMBUDOS.map((forma) => ({ forma, oscura: false, duracion: 1.5, reparto: 0.5, arco: 0.08, deriva: 0.4 }));
const TIT_E = ["El ejercicio, en *140 acciones*", "Solo 51 *dejan rastro* localizable", "Y 36 pasan *sin que nadie avise*", "Cinco llegan *a una campaña*"];
const ETAPAS = [["140", "acciones en el plan de MITRE"], ["51", "confirmadas en los registros originales"], ["49", "llegan normalizadas"], ["13", "hacen saltar una regla"], ["5", "acaban en una campaña"]];
function Embudo({ paso }: { paso: number }) {
  const hasta = [0, 1, 3, 4][paso];
  return (
    <>
      <Caja x={96} y={130} w={1700}><Titular key={paso} texto={TIT_E[paso]} /></Caja>
      <Caja x={96} y={292} w={600}>
        {ETAPAS.map(([n, t], i) => (
          <motion.div key={t} initial={false} animate={{ opacity: i <= hasta ? (i === hasta || (paso === 2 && i === 2) ? 1 : 0.5) : 0, y: i <= hasta ? 0 : 18 }} transition={{ duration: 0.6, ease: SUAVE }}
            style={{ display: "grid", gridTemplateColumns: "190px 1fr", alignItems: "center", height: 100 }} aria-hidden={i > hasta}>
            <span className={`cifra media ${i === 3 || i === 4 ? "azul" : ""}`}>{i <= hasta ? <Contador texto={n} duracion={1} /> : n}</span>
            <span className="texto" style={{ fontSize: 27 }}>{t}</span>
          </motion.div>
        ))}
      </Caja>
      <Paso paso={paso} desde={2} hasta={3} ocultar><Caja x={786} y={826} w={1020}><p className="nota"><b className="azul">Azul</b>: una regla avisa. <b className="naranja">Naranja</b>: llega y nadie avisa, 36.{paso === 3 && " Con aro: llega a campaña."}</p></Caja></Paso>
      <Paso paso={paso} desde={3} ocultar><Caja x={786} y={872} w={1040}><p className="nota">En APT3, que quedó en reserva: avisa en <b>10 de 23</b> y en <b>15 de 45</b>, y ninguna llega a campaña.</p></Caja></Paso>
    </>
  );
}

// ---------------------------------------------------------------- correlación
const CORR: Plano[] = [campanas69, campanasYRed].map((forma) => ({ forma, oscura: false, duracion: 1.8, reparto: 0.5, arco: 0.1, deriva: 0.4 }));
function Correlacion({ paso }: { paso: number }) {
  return (
    <>
      <Caja x={96} y={130} w={1700}><Titular key={paso} texto={paso ? "Y sin ataque, *se calla*" : "Cuando avisa, *suele acertar*"} /></Caja>
      <Caja x={REJILLA.x0 - 54} y={256} w={860} style={{ display: "flex", alignItems: "baseline", gap: 26 }}>
        <span className="cifra azul"><Contador texto="77 %" duracion={1.4} /></span>
        <Aparece retardo={0.4} className="nota"><b>53 de 69 campañas</b> con el patrón correcto.<br />Intervalo del 95 %: de 66 a 87 %.</Aparece>
      </Caja>
      <Caja x={REJILLA.x0 - 54} y={828} w={860}>
        <Aparece retardo={0.8} className="nota"><b className="azul">53</b> correctas. <b className="naranja">11</b> ataques reales con otro patrón. <b className="naranja">5</b> son ruido, en hueco.<br />En el otro lado: detecta <b>38 de los 70</b> casos esperados.</Aparece>
      </Caja>
      <Paso paso={paso} desde={1} ocultar>
        <Caja x={LINEAS.x0} y={256} w={700} style={{ display: "flex", alignItems: "baseline", gap: 26 }}>
          <span className="cifra azul">0</span>
          <p className="nota"><b>campañas en 50,6 horas</b> de actividad normal<br />en 15 equipos de una red real, COMISET.</p>
        </Caja>
        <Caja x={LINEAS.x0} y={856} w={694}><p className="nota">Cada línea, un equipo; dos apenas dieron datos. Cada marca, una alerta: 0,95 por equipo y hora.</p></Caja>
      </Paso>
    </>
  );
}

// ---------------------------------------------------------------- anomalías
const ANOM: Plano[] = [
  { forma: cifraAuc, oscura: false, duracion: 2, arco: 0.15, deriva: 0.6 },
  { forma: ventanas, oscura: false, duracion: 2.2, reparto: 0.55, arco: 0.35, dispersion: 260, deriva: 0.4 },
];
const LADOS = [["3 de 65", "Solo reglas", ""], ["58 de 65", "Reglas y detector de anomalías", "naranja"]];
function Anomalias({ paso }: { paso: number }) {
  return (
    <>
      <Caja x={96} y={130} w={1700}><Titular key={paso} texto={paso ? "Medía *su parecido con las reglas*" : "Un detector *casi perfecto*"} /></Caja>
      <Caja x={96} y={248} w={1500}><Relevo clave={paso} className="texto">{paso ? "Con etiquetas independientes y el mismo coste, no encuentra ningún ataque más." : "Área bajo la curva del detector de anomalías. Las etiquetas eran las ventanas con alerta."}</Relevo></Caja>
      {paso === 1 && LADOS.map(([n, t, c], j) => (
        <Caja key={t} x={AUC.x[j] - 20} y={AUC.y0 + 250} w={700}><Aparece retardo={1.2 + j * 0.25}><p className={`cifra media ${c}`}>{n}</p><p className="texto" style={{ marginTop: 10 }}>{t}</p></Aparece></Caja>
      ))}
      {paso === 1 && <Caja x={96} y={896} w={1700}><Aparece retardo={1.7} className="nota">Ventanas de cinco minutos de actividad normal, en el laboratorio. Marcadas: las que se darían a revisar. El detector queda fuera de la prioridad.</Aparece></Caja>}
    </>
  );
}

// ---------------------------------------------------------------- versión 3
const CRIBAS: Plano[] = [cribaAntes, cribaDespues].map((forma) => ({ forma, oscura: false, duracion: 1.7, reparto: 0.5, arco: 0.05, deriva: 0.4 }));
function Version3({ paso }: { paso: number }) {
  return (
    <>
      <Caja x={96} y={130} w={1700}><Titular key={paso} texto={paso ? "Quita ocho falsas *y trece buenas*" : "¿Y si se *exige más* a cada campaña?"} /></Caja>
      <Caja x={96} y={248} w={1500}><Relevo clave={paso} className="texto">{paso ? "Mejorar una cifra empeora otra. La versión 3 no se adopta, y el portal enseña la 2." : "Las 41 campañas de robo de credenciales, antes de pedir dos reglas distintas."}</Relevo></Caja>
      {[["32", "correctas", CRIBA.x[0], "azul", "19"], ["9", "falsas", CRIBA.x[1], "naranja", "1"]].map(([a, t, x, c, b]) => (
        <Caja key={t} x={Number(x) - 26} y={378} w={400}><p style={{ display: "flex", alignItems: "baseline", gap: 14 }}><span className={`cifra media ${c}`}><Contador key={paso} texto={String(paso ? b : a)} duracion={0.9} /></span><span className="texto">{paso && b === "1" ? "falsa" : t}</span></p></Caja>
      ))}
      <Paso paso={paso} desde={1} ocultar>
        {[["13 correctas", CRIBA.x[0]], ["8 falsas", CRIBA.x[1]]].map(([x, izq]) => (
          <Caja key={x} x={Number(izq) - 26} y={CAIDAS.y - 74} w={500}><p className="nota"><b>{x}</b> se quedan fuera</p></Caja>
        ))}
        <Caja x={1300} y={392} w={524}>
          <ul className="lista">
            <li style={{ paddingTop: 0 }}><b className="naranja">Descubrimiento: no</b>105 campañas en casi seis horas de actividad legítima.</li>
            <li><b className="azul">Filtro por registro: sí</b>Quita 1.647 de 6.927 alertas y no toca ninguna campaña. Es el siguiente cambio.</li>
          </ul>
        </Caja>
      </Paso>
    </>
  );
}

export const DEMOSTRACION: Lamina[] = [{ id: "demo", titulo: "Zenit funcionando", capitulo: IV, pasos: 4, plano: () => MARCO, contenido: (p) => <Demo paso={p} /> }];
export const RESULTADOS: Lamina[] = [
  { id: "embudo", titulo: "Qué parte del ataque se ve", capitulo: V, pasos: 3, plano: (p) => EMB[p], contenido: (p) => <Embudo paso={p} /> },
  { id: "correlacion", titulo: "Cuánto acierta", capitulo: V, pasos: 1, plano: (p) => CORR[p], contenido: (p) => <Correlacion paso={p} /> },
  { id: "auc", titulo: "El número que engañaba", capitulo: V, pasos: 1, plano: (p) => ANOM[p], contenido: (p) => <Anomalias paso={p} /> },
  { id: "v3", titulo: "La versión que no se adoptó", capitulo: V, pasos: 1, plano: (p) => CRIBAS[p], contenido: (p) => <Version3 paso={p} /> },
];
