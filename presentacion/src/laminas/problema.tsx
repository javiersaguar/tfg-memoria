import { motion } from "motion/react";
import { Aparece, Contador, Item, Relevo, Revela, SUAVE, Titular, useEstatico } from "../animacion";
import { Ancla } from "../motor/Cielo";
import { CUBRE, NODOS, RELIEVE, TABLA, TRES, alertasSolas, arteAjeno, arteNuestro, conjuntos, objetivos, portada, preguntas, rafaga, relieve, BLOQUES } from "../motor/formaciones";
import type { Plano } from "../motor/particulas";
import type { Lamina } from "../tipos";
import { Caja } from "./piezas";

const I = "El problema", II = "La propuesta";

const PORTADA: Plano = { forma: portada, oscura: true, duracion: 3.4, reparto: 0.5, arco: 0.5, dispersion: 260, deriva: 3, vaiven: 0.16 };
const RELIEVES: Plano[] = [
  { forma: relieve, oscura: true, duracion: 3, reparto: 0.55, arco: 0.1, dispersion: 220, deriva: 1.5, vaiven: 0.07, niebla: 0.35, camara: { x: 960, y: 640, z: -40, dist: 2060, incl: -0.42, giro: 0.2, ox: 40, oy: 60 } },
  { forma: alertasSolas, oscura: true, duracion: 2.2, reparto: 0.5, arco: 0, dispersion: 20, deriva: 2, vaiven: 0.07, niebla: 0.35, camara: { x: 960, y: 640, z: -40, dist: 2060, incl: -0.42, giro: 0.2, ox: 40, oy: 60 } },
  { forma: rafaga, oscura: true, duracion: 1.8, reparto: 0.4, arco: 0, dispersion: 10, deriva: 1.5, vaiven: 0.09, niebla: 0.35, camara: { x: 380, y: 600, z: 200, dist: 1000, incl: -0.24, giro: 0.34, ox: 200, oy: 70 } },
];
const VOLUMEN = [
  { t: "Media hora de ataque deja *196 081 registros*", n: "196 081", u: "registros", x: "Primer día del ejercicio en que MITRE imita al grupo APT29, sobre cuatro equipos Windows." },
  { t: "Las reglas públicas lo dejan en *742 alertas*", n: "742", u: "alertas", x: "Una cada dos segundos y medio. Nadie puede leerlas así." },
  { t: "Y 286 son *la misma regla*, en nueve segundos", n: "286", u: "alertas iguales", x: "No faltan avisos. Falta saber cuáles cuentan la historia." },
];
const EQUIPOS = ["SCRANTON", "NASHUA", "NEWYORK", "UTICA"];
const HORAS: [string, number][] = [["02:56", 37], ["03:04", 517], ["03:12", 997], ["03:20", 1477], ["03:27", 1897]];

const PREGUNTAS = [
  ["¿Es una secuencia coherente?", "O son avisos sueltos que coinciden.", "Pilar A, detección"],
  ["¿Hasta dónde puede llegar?", "Qué le queda al alcance desde donde está.", "Pilar B, razonamiento"],
  ["¿Puedo fiarme de la prioridad?", "Y entender por qué va antes que otra.", "Pilar C, priorización"],
];

const TRABAJOS = [
  ["MulVAL", "Configuración y vulnerabilidades", "No prioriza"],
  ["HOLMES", "Registros de auditoría", "Etapas alcanzadas del ataque"],
  ["NoDoze", "Alertas e historial de eventos", "Rareza del contexto"],
  ["RapSheet", "Alertas de un EDR comercial", "Orden temporal de las etapas"],
  ["Kairos", "Registros de auditoría", "Anomalía aprendida"],
  ["Sánchez-Zas et al.", "Anomalías de sensores e inteligencia", "Nivel de riesgo por reglas"],
  ["Este trabajo", "Registros en OCSF y reglas de Sigma", "Factores visibles"],
];
function Trabajos({ paso }: { paso: number }) {
  const estatico = useEstatico();
  return (
    <>
      <div className="trabajo cabecera" style={{ top: 286 }}><span>Trabajo</span><span>Parte de</span><span style={{ display: "grid", gridTemplateColumns: "190px 1fr" }}><span style={{ translate: "-24px 0" }}>Campaña</span><span style={{ translate: "-6px 0" }}>Rutas</span></span><span>Ordena por</span></div>
      {TRABAJOS.map(([n, parte, orden], i) => {
        const nuestro = i === 6;
        if (nuestro && paso < 1) return null;
        const y = TABLA.y0 + i * TABLA.fila, r = nuestro ? 0 : 0.12 + i * 0.07;
        return (
          <motion.div key={n} className={`trabajo${nuestro ? " nuestro" : ""}`} style={{ top: y - 41 }} initial={estatico ? false : { opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7, delay: r, ease: SUAVE }}
            aria-label={`${n}: campaña ${CUBRE[i][0] ? "sí" : "no"}, rutas ${CUBRE[i][1] ? "sí" : "no"}`}>
            <b>{n}</b><span>{parte}</span><span /><span>{orden}</span>
          </motion.div>
        );
      })}
      {[...Array(6)].map((_, i) => <motion.i key={i} className="filete" style={{ top: TABLA.y0 + i * TABLA.fila - 41 }} initial={estatico ? false : { scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.9, delay: 0.1 + i * 0.07, ease: SUAVE }} />)}
    </>
  );
}

const OBJETIVOS = [
  ["Ingerir y normalizar", "telemetría de red y de sistema a un esquema común"],
  ["Detectar secuencias", "de varias etapas, alineadas con ATT&CK"],
  ["Construir el grafo", "con activos, red, vulnerabilidades e inteligencia"],
  ["Razonar las rutas", "hacia los activos críticos, con lógica"],
  ["Priorizar explicando", "con factores que se pueden comprobar"],
  ["Validar", "con datos etiquetados y un despliegue reproducible"],
];
export function Nodos({ textos, clases }: { textos: string[][]; clases?: string[] }) {
  return (
    <>
      {NODOS.map(([x, y], i) => (
        <Aparece key={i} retardo={0.35 + i * 0.13}>
          {!clases && <div className="nodo-n" style={{ left: x, top: y }}>{i + 1}</div>}
          <div className={`nodo ${clases?.[i] ?? ""}`} style={{ left: x, top: y + 74 }}><b>{textos[i][0]}</b>{textos[i][1]}</div>
        </Aparece>
      ))}
    </>
  );
}

const FASES = ["Ingesta", "Reglas", "Pilar A", "Inteligencia", "Pilar B", "Pilar C", "Evaluación", "Portal", "Memoria"];
const DATOS = [
  { x: BLOQUES.x[0], w: 760, t: "Diseño y ajuste", d: "110 capturas y los dos días de APT29. Sus cifras son retrospectivas." },
  { x: BLOQUES.x[1], w: 400, t: "Validación", d: "Red real de COMISET, laboratorio propio y AIT, que es Linux." },
  { x: BLOQUES.x[2], w: 340, t: "Reserva", d: "Dos capturas de APT3. La respuesta se publicó antes de ejecutar." },
];

export const PROBLEMA: Lamina[] = [
  {
    id: "portada", titulo: "Portada", capitulo: "", portada: true, plano: () => PORTADA,
    contenido: () => (
      <>
        <Caja x={96} y={96} w={900}><Aparece retardo={0.2} className="nota">Trabajo Fin de Grado<br />Grado en Ingeniería y Sistemas de Datos</Aparece></Caja>
        <Caja x={96} y={236} w={985}><Titular tamano={72} texto="Diseño y desarrollo de una plataforma de *conciencia cibersituacional* para la detección de ataques multi-etapa y priorización de incidentes" /></Caja>
        <Caja x={96} y={800} w={900}>
          <Aparece retardo={0.7} className="texto"><b>Javier Saguar Antona</b><br />Tutora: Carmen Sánchez-Zas</Aparece>
          <Aparece retardo={0.85} className="nota" style={{ marginTop: 22 }}>Departamento de Ingeniería de Sistemas Telemáticos<br />ETSI de Telecomunicación, Universidad Politécnica de Madrid, 2027</Aparece>
        </Caja>
        <Caja x={1130} y={916} w={530} style={{ textAlign: "center" }}><Aparece retardo={2.4} className="nota">Cada punto es uno de los <b><Contador texto="196 081" retardo={2.4} duracion={2} /></b> registros reales del ataque que vamos a seguir.</Aparece></Caja>
      </>
    ),
  },
  {
    id: "volumen", titulo: "196 081 registros, 742 alertas", capitulo: I, pasos: 2, plano: (p) => RELIEVES[p],
    contenido: (p) => (
      <>
        <Caja x={96} y={150} w={p === 2 ? 820 : 1240}><Titular key={p} tamano={76} texto={VOLUMEN[p].t} /></Caja>
        <Caja x={96} y={p === 2 ? 336 : 256} w={p === 2 ? 640 : 1060}><Relevo clave={p} className="texto">{VOLUMEN[p].x}</Relevo></Caja>
        <Caja x={1380} y={150} w={444} style={{ textAlign: "right" }}><div className={`cifra ${p === 2 ? "naranja" : "azul"}`}><Contador key={p} texto={VOLUMEN[p].n} retardo={0.3} duracion={p ? 1.2 : 2.2} /></div><p className="nota">{VOLUMEN[p].u}</p></Caja>
        {EQUIPOS.map((e, h) => <Ancla key={e} className="der" en={[RELIEVE.x0 - 46, RELIEVE.y, RELIEVE.z0 - h * RELIEVE.carril]}>{p < 2 && <div><b>{e}</b></div>}</Ancla>)}
        {p < 2 && HORAS.map(([t, s]) => <Ancla key={t} en={[RELIEVE.x0 + (s / 1975) * RELIEVE.ancho, RELIEVE.y, RELIEVE.z0 + 104]}><div>{t}</div></Ancla>)}
        {p === 2 && <Ancla en={[RELIEVE.x0 + (306 / 1975) * RELIEVE.ancho, RELIEVE.y, RELIEVE.z0 + 50]} dx={-236} dy={-2} className="der"><div>SCRANTON, de <b>03:00:25</b> a <b>03:00:33</b></div></Ancla>}
        {p === 0 && <Caja x={1180} y={946} w={644} style={{ textAlign: "right" }}><p className="nota" style={{ fontSize: 20 }}>Altura: registros por tramo, en raíz cuadrada</p></Caja>}
      </>
    ),
  },
  {
    id: "preguntas", titulo: "Una alerta no es un ataque", capitulo: I, plano: () => PREG,
    contenido: () => (
      <>
        <Caja x={96} y={130} w={1500}><Titular tamano={96} texto="Una alerta *no es un ataque*" /></Caja>
        {PREGUNTAS.map(([q, d, pilar], i) => (
          <Caja key={i} x={TRES[i] - 270} y={680} w={540} style={{ textAlign: "center" }}>
            <Aparece retardo={0.7 + i * 0.3}>
              <p className="cifra" style={{ fontSize: 44, lineHeight: 1.12, letterSpacing: "-.015em", whiteSpace: "normal", fontWeight: 400 }}>{q}</p>
              <p className="texto" style={{ fontSize: 27, marginTop: 16 }}>{d}</p>
              <p className="nota azul" style={{ marginTop: 22 }}>{pilar}</p>
            </Aparece>
          </Caja>
        ))}
      </>
    ),
  },
  {
    id: "arte", titulo: "Estado del arte: cada trabajo cubre una parte", capitulo: I, pasos: 1, plano: (p) => ARTE[p],
    contenido: (p) => (
      <>
        <Caja x={96} y={124} w={1700}><Titular key={p} texto={p ? "El hueco está en *unirlas*" : "Cada trabajo cubre *una parte*"} /></Caja>
        <Trabajos paso={p} />
        <Caja x={96} y={930} w={1500}><Aparece retardo={0.8} className="nota">Campaña: agrupa las etapas de un ataque observado. Rutas: deriva hacia dónde puede avanzar. Compara alcance, no acierto.</Aparece></Caja>
      </>
    ),
  },
];
const PREG: Plano = { forma: preguntas, oscura: true, duracion: 2.6, arco: 0.35, dispersion: 160, deriva: 3, vaiven: 0.12 };
const ARTE: Plano[] = [{ forma: arteAjeno, oscura: false, duracion: 2, arco: 0.15, deriva: 0.6 }, { forma: arteNuestro, oscura: false, duracion: 1.7, arco: 0.2, reparto: 0.5, deriva: 0.6 }];
const OBJ: Plano = { forma: objetivos, oscura: false, duracion: 2.2, arco: 0.2, deriva: 0.8 };
const CONJ: Plano = { forma: conjuntos, oscura: false, duracion: 2, arco: 0.12, deriva: 0.5 };

export const PROPUESTA: Lamina[] = [
  {
    id: "objetivos", titulo: "Seis objetivos", capitulo: II, plano: () => OBJ,
    contenido: () => (
      <>
        <Caja x={96} y={130} w={1560}><Titular texto="Una plataforma que *detecta, razona y prioriza*" /></Caja>
        <Caja x={96} y={256} w={1240}><Aparece retardo={0.2} className="texto">Diseñar, implementar y validar una plataforma que detecte ataques de varias etapas en tiempo real y ordene los incidentes de forma explicable.</Aparece></Caja>
        <Nodos textos={OBJETIVOS} />
      </>
    ),
  },
  {
    id: "metodo", titulo: "Metodología y datos", capitulo: II, plano: () => CONJ,
    contenido: () => (
      <>
        <Caja x={96} y={130} w={1700}><Titular texto="Cada fase acaba en *algo que funciona*" /></Caja>
        <Caja x={96} y={300} w={1728}>
          <Revela paso={0.07} style={{ display: "grid", gridTemplateColumns: "repeat(9, 1fr)", gap: 10 }}>
            {FASES.map((f, i) => <Item key={f}><div style={{ height: 4, borderRadius: 2, background: i < 8 ? "var(--acento)" : "var(--linea)" }} /><p className="nota" style={{ marginTop: 14, color: "var(--tinta)" }}>{f}</p></Item>)}
          </Revela>
          <Aparece retardo={0.7} className="nota" style={{ marginTop: 16 }}>Cada componente se prueba con datos reales al construirlo, y cada decisión queda escrita con lo que se descartó.</Aparece>
        </Caja>
        {DATOS.map((d, i) => (
          <Caja key={d.t} x={d.x} y={490} w={d.w}><Aparece retardo={0.5 + i * 0.2}><p className="texto"><b>{d.t}</b></p></Aparece></Caja>
        ))}
        {DATOS.map((d, i) => (
          <Caja key={d.t} x={d.x} y={i ? 778 : 936} w={d.w}><Aparece retardo={0.6 + i * 0.2} className="nota">{d.d}</Aparece></Caja>
        ))}
      </>
    ),
  },
];
