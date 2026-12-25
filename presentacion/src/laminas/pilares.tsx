import { AnimatePresence, motion } from "motion/react";
import { Aparece, Contador, Relevo, SUAVE, Titular, Trazo, num, useEstatico } from "../animacion";
import { Ancla, Mundo } from "../motor/Cielo";
import { DATOS, DURACION } from "../motor/datos";
import { BARRAS, CIELO, COLUMNAS, DESGLOSE, FACTORES, GEMELOS, PASO_ESTACION, RED, RIO, RUTA, cieloCuatro, cieloP1, cieloTodo, conocimiento, desglose, enGlobo, estacion, estrella, gemelos, medioArco, prioridad, recorrido, recorridoLejos } from "../motor/formaciones";
import type { Plano } from "../motor/particulas";
import type { Lamina } from "../tipos";
import { Caja } from "./piezas";

const II = "La propuesta", III = "Tres pilares";

// ---------------------------------------------------------------- arquitectura
const FLUJO: [number, number, number] = [estacion(-1), PASO_ESTACION, 0.03];
const base = { forma: recorrido, oscura: true, flujo: FLUJO, deriva: 2, duracion: 2.6, arco: 0.2 } as const;
const VIAJE: Plano[] = [
  { ...base, forma: recorridoLejos, vaiven: 0.02, camara: { x: estacion(3), y: 905, dist: 10600, giro: 0.55, incl: -0.4, ox: 150, oy: 170 } },
  ...[0, 1, 2, 3, 4, 5, 6].map((k): Plano => ({ ...base, camara: { x: estacion(k) + 40, y: 580, dist: 1600, giro: -0.12 }, vaiven: 0.04 })),
];
const ESTACIONES = [
  { n: "Telemetría", c: "Redpanda", t: "Los registros llegan en bruto a un bus de eventos.", v: "196 081", u: "registros del primer día" },
  { n: "Normalización", c: "OCSF", t: "Todo pasa a un esquema común. Lo que no se puede traducir va a una cola, con su motivo.", v: "25 706", u: "registros por segundo" },
  { n: "Detección", c: "Sigma", t: "2.093 reglas públicas miran cada registro. Casi todos se quedan aquí.", v: "742", u: "alertas" },
  { n: "Correlación", c: "Apache Flink", t: "Tres patrones buscan secuencias en el mismo equipo y dentro de una ventana.", v: "4", u: "campañas" },
  { n: "Razonamiento", c: "Neo4j y Datalog", t: "El grafo dice qué hay alrededor, y la lógica, qué permite.", v: "12", u: "reglas lógicas" },
  { n: "Prioridad", c: "Puntuación explicable", t: "Cinco factores, cada uno con su valor y su prueba.", v: "66", u: "sobre 100" },
  { n: "Portal", c: "FastAPI y React", t: "De solo lectura. El sistema propone y la persona decide.", v: "4", u: "incidentes que revisar" },
];
// El mismo registro real en cada estación.
const FICHA: { t: string; f: [string, string][] }[] = [
  { t: "Registro original", f: [["Channel", "Sysmon/Operational"], ["EventID", "10"], ["Hostname", "SCRANTON"], ["SourceImage", "…\\PowerShell.exe"], ["TargetImage", "…\\lsass.exe"], ["GrantedAccess", "0x1fffff"]] },
  { t: "Evento en OCSF", f: [["class_uid", "1007"], ["type_name", "Process Activity: Open"], ["device.hostname", "SCRANTON"], ["actor.process", "PowerShell.exe"], ["process.name", "lsass.exe"], ["time", "03:05:16.654"]] },
  { t: "Alerta de Sigma", f: [["regla", "Potential Credential Dumping Activity Via LSASS"], ["nivel", "medio"], ["técnica", "T1003.001"], ["táctica", "Credential Access"]] },
  { t: "Campaña", f: [["patrón", "P1, robo de credenciales"], ["03:00:29", "deja procdump64.exe"], ["03:00:31", "deja procdump.exe"], ["03:05:16", "abre lsass.exe"], ["confianza", "85 sobre 100"]] },
  { t: "Conclusión", f: [["hecho", "administrador en SCRANTON"], ["hecho", "pbeesly tiene sesión"], ["regla", "robo de credenciales"], ["concluye", "tiene las credenciales de pbeesly"]] },
  { t: "Puntuación", f: [["explotabilidad", "19,96"], ["confianza", "17,00"], ["avance", "12,00"], ["criticidad", "10,00"], ["proximidad", "6,67"], ["total", "65,63"]] },
  { t: "Incidente", f: [["título", "Robo de credenciales en SCRANTON"], ["prioridad", "66"], ["pruebas", "3 alertas"], ["puesto", "3 de 4 ese día"]] },
];
function Viaje({ paso }: { paso: number }) {
  const estatico = useEstatico(), k = Math.max(paso - 1, 0), e = ESTACIONES[k], f = FICHA[k];
  if (!paso) return (
    <>
      <Caja x={96} y={150} w={1500}><Titular tamano={96} texto="Siete estaciones, *un solo registro*" /></Caja>
      <Caja x={96} y={300} w={1000}><Aparece retardo={0.2} className="texto">Sin coste de licencias. Seguimos un acceso real a la memoria de LSASS, donde Windows guarda las contraseñas.</Aparece></Caja>
      {ESTACIONES.map((x, i) => (
        <Ancla key={x.n} en={[estacion(i), RIO - 390, 0]} dy={-58}><div><Aparece retardo={0.7 + i * 0.09} style={{ textAlign: "center" }}><b style={{ fontSize: 28 }}>{x.n}</b><br /><span style={{ fontSize: 22 }}>{x.c.replace(" explicable", "")}</span></Aparece></div></Ancla>
      ))}
    </>
  );
  return (
    <>
      <Caja x={96} y={150} w={820}>
        <Relevo clave={k}>
          <p className="nota">{e.c}</p>
          <h1 className="titular" style={{ marginTop: 6 }}>{e.n}</h1>
          <p className="texto" style={{ marginTop: 22, maxWidth: 700 }}>{e.t}</p>
          <p className="cifra" style={{ marginTop: 40 }}><span className={k === 5 ? "naranja" : "azul"}><Contador key={k} texto={e.v} retardo={0.25} duracion={1.1} /></span> <span className="nota" style={{ fontFamily: "var(--texto)", letterSpacing: 0 }}>{e.u}</span></p>
        </Relevo>
      </Caja>
      <Caja x={1010} y={150} w={814} h={510} style={{ perspective: 1600 }}>
        <AnimatePresence initial={!estatico} mode="popLayout">
          <motion.div key={k} className="tarjeta" style={{ position: "absolute", left: 0, right: 0, top: 0, padding: "28px 38px 20px", transformOrigin: "50% 100%" }}
            initial={{ opacity: 0, rotateX: -64, y: 40 }} animate={{ opacity: 1, rotateX: 0, y: 0, transition: { duration: 0.85, delay: 0.2, ease: SUAVE } }} exit={{ opacity: 0, rotateX: 52, y: -60, transition: { duration: 0.35, ease: SUAVE } }}>
            <p style={{ fontSize: 30, fontWeight: 600, marginBottom: 14 }}>{f.t}</p>
            <div className="mono">{f.f.map(([a, b], i) => (
              <motion.div key={i} className="campo" initial={estatico ? false : { opacity: 0, x: 26 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.45 + i * 0.07, ease: SUAVE }}><span>{a}</span><b style={{ fontWeight: 500 }}>{b}</b></motion.div>
            ))}</div>
          </motion.div>
        </AnimatePresence>
      </Caja>
      {k === 0 && ["UTICA", "NEWYORK", "NASHUA", "SCRANTON"].map((n, h) => <Ancla key={n} className="izq" en={[estacion(0) - 860, RIO + (h - 1.5) * 58, (h - 1.5) * 34]} dy={-26}><div style={{ fontSize: 20 }}><b>{n}</b></div></Ancla>)}
      {k === 5 && [71, 67, 66, 64].map((v, i) => <Ancla key={v + "-" + i} en={[estacion(5) + BARRAS.x + i * BARRAS.paso + BARRAS.ancho / 2, RIO + BARRAS.base - (v / 100) * BARRAS.escala, 0]} dy={-26}><div><b className={i === 2 ? "naranja" : ""}>{v}</b></div></Ancla>)}
      {k === 4 && <Ancla className="izq" en={[estacion(4) + 590, RIO, 0]} dx={-30} dy={-84}><div><Aparece retardo={1.2}><b>roba las credenciales</b><br />de pbeesly</Aparece></div></Ancla>}
    </>
  );
}

// ---------------------------------------------------------------- Pilar A
const enX = (s: number) => CIELO.x0 + (s / DURACION) * CIELO.ancho;
const CIELOS: Plano[] = [
  { forma: cieloTodo, oscura: true, duracion: 2.4, arco: 0.2, deriva: 1.6 },
  { forma: cieloP1, oscura: true, duracion: 1.4, arco: 0, deriva: 1, camara: { x: 690, y: 315, dist: 610, oy: -64 } },
  { forma: cieloCuatro, oscura: true, duracion: 1.4, arco: 0, deriva: 1, camara: { x: 830, y: 420, dist: 1100 } },
  { forma: gemelos, oscura: true, duracion: 2, arco: 0.1, deriva: 0.6 },
];
const DE_CAMPANA = [0, 1, 2, 3].map((c) => DATOS.alertas.map((a, k) => [a, k] as const).filter(([a]) => a[2] === c).map(([a, k]) => ({ s: a[0], p: estrella(k) })));
const LINEA = DE_CAMPANA.map((v) => v.map(({ p }, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(""));
const NOMBRES = [["Escalada y persistencia", "02:58"], ["Robo de credenciales", "03:00"], ["Salto a NASHUA", "03:09"], ["Robo de credenciales", "03:09, falso positivo"]];
const SITIO: [number, number][] = [[enX(330), 322], [enX(470), 482], [enX(1130), 622], [enX(1090), 502]];
const PATRONES = [["Robo de credenciales", ["Herramienta", "Acceso a LSASS", "Volcado", "Limpieza"]], ["Movimiento lateral", ["Conexión", "Ejecución remota", "Credenciales o servicio"]], ["Escalada", ["Escalada", "Descubrimiento o persistencia"]]] as const;
const TIT_A = ["¿Cuáles de estas 742 *cuentan la historia*?", "Por separado, avisos. Juntas, *una intención*", "De 742 alertas a *cuatro campañas*", "Tres patrones, y cada uno *escrito dos veces*"];
const TXT_A = [
  "Cada alerta, a su hora y en su equipo.",
  "Mismo equipo y menos de diez minutos: el doble de lo que tarda el ataque observado.",
  "Solo 21 alertas sostienen las cuatro.",
  "Así aparecieron errores en los dos lados, también en la referencia.",
];
function PilarA({ paso }: { paso: number }) {
  const p1 = DE_CAMPANA[1];
  return (
    <>
      <Caja x={96} y={130} w={1720}><Titular key={paso} texto={TIT_A[paso]} /></Caja>
      <Caja x={96} y={236} w={1100}><Relevo clave={paso} className="texto">{TXT_A[paso]}</Relevo></Caja>
      <Mundo>
        <svg aria-hidden>
          {paso < 3 && CIELO.y.slice(0, paso === 2 ? 2 : 4).map((y, h) => <line key={h} x1={CIELO.x0} x2={CIELO.x0 + CIELO.ancho} y1={y + (h ? 52 : 70)} y2={y + (h ? 52 : 70)} stroke="var(--linea)" strokeWidth={1} vectorEffect="non-scaling-stroke" />)}
          {paso === 1 && <>
            <Trazo d={LINEA[1]} color="var(--ataque)" ancho={1.6} retardo={0.6} duracion={1.4} />
            <Trazo d={`M${p1[0].p[0]} 482V490H${enX(p1[0].s + 600)}V482`} color="var(--tenue)" ancho={0.8} retardo={1.4} />
          </>}
          {paso === 2 && LINEA.map((d, i) => <Trazo key={i} d={d} color="var(--ataque)" ancho={2.4} retardo={0.2 + i * 0.35} duracion={1.1} trazos={i === 3} />)}
        </svg>
      </Mundo>
      {(paso === 0 || paso === 2) && ["SCRANTON", "NASHUA", "NEWYORK", "UTICA"].slice(0, paso ? 2 : 4).map((e, h) => <Ancla key={e} className={paso ? "izq" : "der"} en={[paso ? 236 : CIELO.x0 - 18, CIELO.y[h], 0]}><div><b>{e}</b></div></Ancla>)}
      {paso === 0 && [["02:56", 37], ["03:04", 517], ["03:12", 997], ["03:20", 1477], ["03:27", 1897]].map(([t, s]) => <Ancla key={t} en={[enX(Number(s)), 896, 0]}><div>{t}</div></Ancla>)}
      {paso === 1 && <>
        <Ancla className="izq" en={p1[0].p} dx={-90} dy={-104}><div><Aparece retardo={0.8}><b>procdump64.exe</b>, 03:00:29<br />la herramienta llega al disco</Aparece></div></Ancla>
        <Ancla className="izq" en={p1[2].p} dx={-60} dy={-104}><div><Aparece retardo={1.7}><b>lsass.exe</b>, 03:05:16<br />PowerShell abre la memoria</Aparece></div></Ancla>
        <Ancla en={[enX(p1[0].s + 300), 490, 0]} dy={34}><div><Aparece retardo={2}>Ventana de 10 minutos. Entre los dos hechos pasan <b className="naranja">4 min 47 s</b></Aparece></div></Ancla>
      </>}
      {paso === 2 && NOMBRES.map(([n, h], i) => <Ancla key={i} en={[SITIO[i][0], SITIO[i][1], 0]}><div><Aparece retardo={0.7 + i * 0.35} style={{ textAlign: "center" }}><b>{n}</b> {h}</Aparece></div></Ancla>)}
      {paso === 3 && <>
        <Caja x={96} y={400} w={540}>
          <ul className="lista">
            {PATRONES.map(([n, e], i) => <motion.li key={n} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, delay: 0.3 + i * 0.14, ease: SUAVE }} style={{ fontSize: 24 }}><b>{n}</b>{e.join(" + ")}</motion.li>)}
          </ul>
        </Caja>
        {["SQL, por lotes: la referencia", "Flink, sobre el flujo"].map((x, v) => (
          <Aparece key={x} retardo={0.4 + v * 0.5}>
            <div className="tarjeta" style={{ position: "absolute", left: GEMELOS.x, top: GEMELOS.y[v], width: GEMELOS.ancho, height: GEMELOS.alto, background: "none" }} />
            <Caja x={GEMELOS.x} y={GEMELOS.y[v] - 42}><p className="nota"><b>{x}</b></p></Caja>
          </Aparece>
        ))}
        <Caja x={GEMELOS.x + 720} y={GEMELOS.y[1] - 42} w={404} style={{ textAlign: "right" }}><Aparece retardo={1.6} className="nota"><b className="azul">Idénticas, campo a campo</b></Aparece></Caja>
      </>}
    </>
  );
}

// ---------------------------------------------------------------- Pilar B
const GRAFOS: Plano[] = [
  { forma: conocimiento, oscura: true, duracion: 3, arco: 0.35, dispersion: 260, deriva: 2, rotar: 0.1, niebla: 0.75, camara: { x: 1290, y: 540, z: 0, dist: 1600, ox: 370 } },
  { forma: RUTA[0], oscura: true, duracion: 2.6, arco: 0.25, dispersion: 200, deriva: 1, vaiven: 0.09, niebla: 0.3, camara: { x: 1130, y: 600, z: -20, dist: 1790, incl: -0.52, giro: 0.42, ox: 250, oy: -10 } },
];
const RUTAS: Plano[] = [0, 1, 2, 3, 3, 4].map((k, i) => ({ forma: RUTA[k], oscura: true, duracion: i === 5 ? 1.8 : 1.5, reparto: 0.4, arco: 0.05, dispersion: 40, deriva: 1, vaiven: 0.09, niebla: 0.3, camara: { x: 1130, y: 600, z: -20, dist: 1790, incl: -0.52, giro: 0.42, ox: 250, oy: -10 } }));
const ROTULOS_RED: [string, string][] = [["SCRANTON", ""], ["NASHUA", ""], ["UTICA", ""], ["10.0.1.10", ""], ["NEWYORK", "controlador\nde dominio"], ["192.168.0.5", "atacante"], ["192.168.0.4", "atacante"], ["172.18.39.2", "sin identificar"], ["internet", ""]];
function Equipos() {
  return (
    <>
      {ROTULOS_RED.map(([n, x]) => {
        const p = RED[n], fuera = p[0] < 900, dc = n === "NEWYORK";
        return (
          <Ancla key={n} className={fuera ? "der" : "izq"} en={[p[0], dc ? 660 : fuera ? 690 : 700, p[2]]} dx={dc ? 128 : fuera ? -88 : 88}>
            <div style={{ lineHeight: 1.15, fontSize: 22, whiteSpace: "pre-line" }}><b>{n}</b>{x && <><br /><span className={x === "atacante" ? "naranja" : ""} style={{ fontSize: 20 }}>{x}</span></>}</div>
          </Ancla>
        );
      })}
    </>
  );
}
const ATT = Object.fromEntries(DATOS.rotulos.map(([n, ...p]) => [n, p]));
/** Mismo reparto que la formación, que separa un poco el centro del grafo. */
const lugarDe = (n: string) => ATT[n] as [number, number, number];
const PASOS_RUTA = [
  ["SCRANTON contacta con el atacante", "02:55:59", 1],
  ["Pasa a administrador", "02:58:30", 1],
  ["Roba las credenciales de pbeesly", "03:05:16", 1],
  ["Salta a NASHUA con ellas", "03:09:23", 2],
  ["Podría controlar el dominio", "sin confirmar", 3],
] as const;
const TIT_R = ["Cada conclusión *trae su prueba*", "Dentro de SCRANTON, *tres pasos*", "Y uno más, *hasta NASHUA*", "Lo que *podría* pasar, aparte"];
function Regla() {
  return (
    <div className="tarjeta" style={{ padding: "28px 34px", width: 590 }}>
      <div className="regla"><i>roba</i>(H, U) :- <u>exec</u>(H, "admin"),{"\n"}             <u>session_prior</u>(U, H).</div>
      <p className="nota" style={{ marginTop: 16 }}>Si el atacante es administrador en un equipo donde alguien ha iniciado sesión, puede robar sus credenciales.</p>
      <div className="mono" style={{ marginTop: 18, borderTop: "1px solid var(--linea)", paddingTop: 16 }}>H = SCRANTON<br />U = pbeesly</div>
    </div>
  );
}

// ---------------------------------------------------------------- Pilar C
const PRIO: Plano[] = [{ forma: prioridad, oscura: false, duracion: 2, arco: 0.1, deriva: 0.5 }, { forma: desglose, oscura: false, duracion: 1.5, arco: 0.08, deriva: 0.5 }];
const F_TEXTO: Record<string, [string, string]> = {
  confidence: ["Confianza de la detección", "75 sobre 100"],
  tactic_progress: ["Avance del ataque", "táctica 11 de las 15 de ATT&CK"],
  path_proximity: ["Cercanía a lo más crítico", "no queda ningún paso sin confirmar"],
  asset_criticality: ["Importancia del equipo", "controlador de dominio, 10 sobre 10; sintético"],
  exploitability: ["Vulnerabilidad a su alcance", "CVE-2020-1472, EPSS 0,99; sintético"],
};
const corto = (t: string) => (t.startsWith("Mov") ? ["Salto a", t.split("-> ")[1]] : [t.startsWith("Esc") ? "Escalada" : "Credenciales", t.split(" en ")[1]]);
function Tramos() {
  let y = DESGLOSE.base;
  return (
    <>
      {FACTORES.map((n, i) => {
        const [v] = DATOS.incidentes[0].factores[n], h = v * DESGLOSE.escala, cy = y - h / 2;
        y -= h;
        return (
          <Caja key={n} x={DESGLOSE.x + DESGLOSE.ancho + 34} y={cy - 32} w={800}>
            <Aparece retardo={0.5 + i * 0.12} style={{ display: "grid", gridTemplateColumns: "110px 1fr", alignItems: "center" }}>
              <span className="cifra" style={{ fontSize: 48 }}>{num(v * 100, 0)}</span>
              <span><b style={{ fontSize: 28, fontWeight: 600 }}>{F_TEXTO[n][0]}</b><br /><span className="nota">{F_TEXTO[n][1]}</span></span>
            </Aparece>
          </Caja>
        );
      })}
    </>
  );
}

export const ARQUITECTURA: Lamina = { id: "arquitectura", titulo: "Un registro cruza Zenit", capitulo: II, pasos: 7, plano: (p) => VIAJE[p], contenido: (p) => <Viaje paso={p} /> };

export const PILARES: Lamina[] = [
  { id: "pilarA", titulo: "Pilar A: la secuencia", capitulo: III, rotulo: "Pilar A: ¿es una secuencia coherente?", pasos: 3, plano: (p) => CIELOS[p], contenido: (p) => <PilarA paso={p} /> },
  {
    id: "grafo", titulo: "Pilar B: el grafo", capitulo: III, rotulo: "Pilar B: ¿hasta dónde puede llegar?", pasos: 1, plano: (p) => GRAFOS[p],
    contenido: (p) => (
      <>
        <Caja x={96} y={p ? 130 : 220} w={p ? 760 : 700}><Titular key={p} texto={p ? "Y la red *de ese día*" : "Todo lo que se sabe de *cómo se ataca*"} /></Caja>
        {p === 0 ? <>
          <Caja x={96} y={540} w={620}><Aparece retardo={0.3} className="texto">ATT&CK completo, dentro del grafo de Zenit.</Aparece></Caja>
          <Caja x={96} y={650} w={330}><p className="cifra media azul"><Contador texto="4.823" retardo={0.4} /></p><p className="nota">nodos</p></Caja>
          <Caja x={400} y={650} w={330}><p className="cifra media azul"><Contador texto="22 352" retardo={0.4} /></p><p className="nota">relaciones</p></Caja>
          <Caja x={96} y={830} w={620}><Aparece retardo={0.9} className="nota">En <b className="naranja">naranja</b>, grupos y campañas. En blanco, técnicas. En azul, programas.</Aparece></Caja>
          <Ancla en={enGlobo(...lugarDe("APT29"))}><Aparece retardo={1.9} style={{ position: "absolute" }}><svg width={260} height={250} style={{ position: "absolute", left: 0, top: -250, overflow: "visible" }}><Trazo d="M0 250L210 20" color="var(--ataque)" ancho={1.5} retardo={2} duracion={0.8} /></svg><span className="chapa" style={{ position: "absolute", left: 206, top: -258 }}><b>APT29</b>, el grupo del ejercicio</span></Aparece></Ancla>
        </> : <>
          <Caja x={96} y={256} w={660}><Aparece retardo={0.3} className="texto">43 conexiones observadas entre nueve equipos y direcciones.</Aparece><Aparece retardo={0.6} className="nota" style={{ marginTop: 22 }}>Vulnerabilidades y activos críticos: sintéticos, y marcados como tales.</Aparece></Caja>
          <Equipos />
        </>}
      </>
    ),
  },
  {
    id: "ruta", titulo: "Datalog y la ruta", capitulo: III, rotulo: "Pilar B: ¿hasta dónde puede llegar?", pasos: 3, plano: (p) => RUTAS[p],
    contenido: (p) => (
      <>
        <Caja x={96} y={130} w={1500}><Titular key={p} texto={TIT_R[p]} /></Caja>
        {p === 0 ? <Caja x={96} y={270}><Aparece retardo={0.4}><Regla /></Aparece></Caja> : (
          <Caja x={96} y={270} w={560}>
            <ol className="lista">
              {PASOS_RUTA.filter(([, , desde]) => desde <= p).map(([t, h, desde], i) => (
                <motion.li key={t} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, delay: desde === p ? 0.2 + (p === 1 ? i * 0.35 : 0) : 0, ease: SUAVE }} style={{ padding: "14px 0" }}>
                  <b className={desde === 3 ? "naranja" : ""} style={{ fontSize: 28 }}>{t}</b><span className="nota">{h}{desde < 3 && ", confirmado"}</span>
                </motion.li>
              ))}
            </ol>
            {p === 3 && <Aparece retardo={0.7} className="nota" style={{ marginTop: 14 }}>Con CVE-2020-1472, una vulnerabilidad asignada para el escenario.</Aparece>}
          </Caja>
        )}
        <Equipos />
        {p === 3 && <Ancla en={medioArco("SCRANTON", "NEWYORK")} dy={-28}><div><Aparece retardo={0.9}><b className="naranja">posible</b></Aparece></div></Ancla>}
        <Caja x={96} y={948} w={760}><p className="nota" style={{ fontSize: 21 }}>Línea continua: observado. Discontinua: posible.</p></Caja>
      </>
    ),
  },
  {
    id: "cortar", titulo: "Lo mínimo para pararlo", capitulo: III, rotulo: "Pilar B: ¿hasta dónde puede llegar?", pasos: 1, plano: (p) => RUTAS[4 + p],
    contenido: (p) => (
      <>
        <Caja x={96} y={130} w={1500}><Titular key={p} texto={p ? "Aislar dos equipos *lo deja sin salida*" : "¿Qué es *lo mínimo* para pararlo?"} /></Caja>
        <Caja x={96} y={270} w={580}>
          <Relevo clave={p}>
            {p ? <>
              <p className="texto">Con SCRANTON y NASHUA aislados, el modelo no encuentra ningún paso más.</p>
              <p className="cifra media azul" style={{ marginTop: 40 }}><Contador texto="2.118" retardo={0.4} /></p>
              <p className="nota">casos comparados entre Datalog y el portal. Coinciden todos.</p>
              <p className="nota" style={{ marginTop: 30 }}>Propone. No ejecuta nada.</p>
            </> : <p className="texto">Con lo que se sabe en ese instante, el portal busca el conjunto más pequeño de medidas que corta todas las rutas.</p>}
          </Relevo>
        </Caja>
        <Equipos />
      </>
    ),
  },
  {
    id: "prioridad", titulo: "Pilar C: la prioridad", capitulo: III, rotulo: "Pilar C: ¿puedo fiarme de la prioridad?", pasos: 1, plano: (p) => PRIO[p],
    contenido: (p) => (
      <>
        <Caja x={96} y={130} w={p ? 640 : 1700}><Titular key={p} texto={p ? "Noventa, y *se ve por qué*" : "Una prioridad *que se puede discutir*"} /></Caja>
        {p === 0 ? <>
          <Caja x={96} y={330} w={540}><Aparece retardo={0.3} className="texto">Los diez incidentes de APT29. La altura es la prioridad, y cada tramo, un factor.</Aparece></Caja>
          <Caja x={96} y={560} w={540}><Aparece retardo={0.5} className="nota"><b className="azul">Azul intenso</b>: observado en los datos.<br /><b style={{ color: "#5f76e0" }}>Azul claro</b>: deducido por el razonador.<br /><b>Gris</b>: sintético, asignado al escenario.</Aparece></Caja>
          {DATOS.incidentes.map((x, i) => { const [a, b] = corto(x.titulo), cx = COLUMNAS.x0 + i * COLUMNAS.paso + COLUMNAS.ancho / 2; return (
            <Aparece key={i} retardo={0.7 + i * 0.05}>
              <Caja x={cx - 60} y={COLUMNAS.base - x.total * COLUMNAS.escala - 48} w={120} style={{ textAlign: "center", fontFamily: "var(--titulos)", fontSize: 34 }}>{num(x.total * 100)}</Caja>
              <Caja x={cx - 56} y={COLUMNAS.base + 12} w={112} style={{ textAlign: "center", fontSize: 17, lineHeight: 1.3, color: "var(--pizarra)" }}>{a}<br /><b style={{ fontWeight: 600 }}>{b}</b><br />día {x.dia}</Caja>
            </Aparece>
          ); })}
        </> : <>
          <Caja x={96} y={380} w={600}>
            <Aparece retardo={0.3} className="texto">Robo de credenciales en NEWYORK, el controlador de dominio. Segundo día.</Aparece>
            <Aparece retardo={0.45} className="nota" style={{ marginTop: 34 }}>Un dato que falta no cuenta como cero: se dice que falta y su peso se reparte.</Aparece>
          </Caja>
          <Tramos />
        </>}
      </>
    ),
  },
];
