import { Aparece, Item, Revela, Titular } from "../animacion";
import { calma, cierre, cumplidos, futuro, portatil } from "../motor/formaciones";
import type { Plano } from "../motor/particulas";
import type { Lamina } from "../tipos";
import { Caja } from "./piezas";
import { Nodos } from "./problema";

const VI = "Conclusiones";
export const APOYO = "Apoyo";
const CUMPLE: Plano = { forma: cumplidos, oscura: false, duracion: 2.2, arco: 0.25, deriva: 0.8 };
const PORTATIL: Plano = { forma: portatil, oscura: false, duracion: 2.2, arco: 0.2, deriva: 0.5, vaiven: 0.1 };
const FUTURO: Plano = { forma: futuro, oscura: true, duracion: 2.6, arco: 0.3, dispersion: 160, deriva: 1.5, vaiven: 0.08 };
const CIERRE: Plano = { forma: cierre, oscura: true, duracion: 3.2, reparto: 0.5, arco: 0.5, dispersion: 260, deriva: 3, vaiven: 0.16 };
const CALMA: Plano = { forma: calma, oscura: false, duracion: 1.6, deriva: 1 };

const ESTADOS = [
  ["Ingerir y normalizar", "Cumplido. De red, una sola fuente."],
  ["Detectar secuencias", "Cobertura parcial: 38 de 70 casos."],
  ["Construir el grafo", "Cumplido. Inventario en parte sintético."],
  ["Razonar las rutas", "Cumplido. Cada paso, con su prueba."],
  ["Priorizar explicando", "Se explica. Que ordene mejor no está demostrado."],
  ["Validar", "Cumplido. Falta una segunda persona."],
];

export const CONCLUSIONES: Lamina[] = [
  {
    id: "cumplimiento", titulo: "Seis objetivos, con su resultado", capitulo: VI, plano: () => CUMPLE,
    contenido: () => (
      <>
        <Caja x={96} y={130} w={1700}><Titular texto="Cuatro cumplidos y dos *con matices*" /></Caja>
        <Caja x={96} y={256} w={1300}><Aparece retardo={0.2} className="texto">Nodo lleno, cumplido. A medias, con un límite que se conoce y se ha medido.</Aparece></Caja>
        <Nodos textos={ESTADOS} clases={["", "medio", "", "", "medio", ""]} />
        <Caja x={96} y={896} w={1700}><Aparece retardo={1.4} className="nota">Las alertas salen en segundos. Las campañas de la versión en uso se calculan por lotes.</Aparece></Caja>
      </>
    ),
  },
  {
    id: "impacto", titulo: "Impacto", capitulo: VI, plano: () => PORTATIL,
    contenido: () => (
      <>
        <Caja x={96} y={130} w={1000}><Titular texto="Cabe en *un solo equipo*" /></Caja>
        <Caja x={96} y={300} w={800}>
          <Revela retardo={0.35} paso={0.14} className="lista">
            <Item><div className="fila"><b>Social y económico</b>Pensado para quien no puede pagar un centro de operaciones. Sin coste de licencias.</div></Item>
            <Item><div className="fila"><b>Ético</b>Uso defensivo y datos públicos. La persona ve el porqué y decide.</div></Item>
            <Item><div className="fila"><b>Ambiental</b>Una estación de trabajo y modelos pequeños, sin centro de datos.</div></Item>
          </Revela>
        </Caja>
      </>
    ),
  },
  {
    id: "futuro", titulo: "Lo siguiente", capitulo: VI, plano: () => FUTURO,
    contenido: () => (
      <>
        <Caja x={860} y={130} w={960}><Titular texto="Lo siguiente es *ver esos 36*" /></Caja>
        <Caja x={860} y={290} w={940}>
          <Revela retardo={0.4} paso={0.13} className="lista">
            <Item><div className="fila"><b>Más y mejores reglas</b>36 acciones llegan y hoy ninguna regla salta.</div></Item>
            <Item><div className="fila"><b>Descubrimiento con intención</b>Distinguir un inventario de un ataque.</div></Item>
            <Item><div className="fila"><b>Campañas en flujo, Linux y red</b>Para medir la latencia completa y ver si generaliza.</div></Item>
            <Item><div className="fila"><b>Analistas de verdad</b>Cuánto tiempo ahorra es lo que aún no se sabe.</div></Item>
          </Revela>
        </Caja>
        <Caja x={170} y={880} w={600} style={{ textAlign: "center" }}><Aparece retardo={1.2} className="nota">En naranja, las 36 acciones que hoy no ve nadie.</Aparece></Caja>
      </>
    ),
  },
  {
    id: "gracias", titulo: "Gracias", capitulo: VI, portada: true, plano: () => CIERRE,
    contenido: () => (
      <>
        <Caja x={96} y={330} w={900}><Titular tamano={190} texto="*Gracias*" /></Caja>
        <Caja x={96} y={600} w={760}><Aparece retardo={0.5} className="texto" style={{ fontSize: 34 }}>De 196 081 registros a cuatro incidentes que se pueden explicar.</Aparece></Caja>
        <Caja x={96} y={860} w={900}><Aparece retardo={0.8} className="nota"><b>Javier Saguar Antona</b><br />Tutora: Carmen Sánchez-Zas. ETSI de Telecomunicación, UPM, 2027</Aparece></Caja>
      </>
    ),
  },
];

// ---------------------------------------------------------------- apoyo: solo para el turno de preguntas
const Tabla = ({ filas, columnas, cabecera }: { filas: string[][]; columnas: string; cabecera: string[] }) => (
  <Aparece retardo={0.2}>
    <div className="tabla" style={{ gridTemplateColumns: columnas }}>
      {cabecera.map((c, i) => <span key={i} className="cab">{c}</span>)}
      {filas.flatMap((f, i) => f.map((c, j) => <span key={`${i}-${j}`} className={j ? "" : "uno"}>{c}</span>))}
    </div>
  </Aparece>
);
const apoyo = (id: string, titulo: string, titular: string, cuerpo: Lamina["contenido"]): Lamina => ({
  id, titulo, capitulo: APOYO, plano: () => CALMA,
  contenido: (p) => <><Caja x={96} y={130} w={1700}><Titular tamano={70} texto={titular} /></Caja><Caja x={96} y={290} w={1728}>{cuerpo(p)}</Caja></>,
});
const Lista = ({ puntos }: { puntos: [string, string][] }) => <Revela className="lista" retardo={0.2}>{puntos.map(([a, b]) => <Item key={a}><div className="fila"><b>{a}</b>{b}</div></Item>)}</Revela>;

export const RESPALDO: Lamina[] = [
  apoyo("a-datalog", "¿Por qué Datalog?", "¿Por qué *Datalog*?", () => <Lista puntos={[
    ["Devuelve la prueba, no solo el resultado", "Cada conclusión trae su árbol: regla, hechos, procedencia y evidencia."],
    ["Las reglas son datos que se leen", "Son doce. Se revisan sin leer el resto del programa."],
    ["Siempre termina", "Sobre un conjunto finito de hechos no hay bucles, aunque la red tenga ciclos."],
    ["Tiene precedente", "Es el planteamiento de MulVAL. Aquí los hechos salen de lo observado, no de un escáner."],
  ]} />),
  apoyo("a-etiquetas", "¿Quién puso las etiquetas?", "¿Quién puso *las etiquetas*?", () => <Lista puntos={[
    ["Una sola persona, el autor", "Es la limitación principal de la evaluación. Los ejercicios sí son externos, de MITRE."],
    ["El peor caso está calculado", "Con las tres etiquetas dudosas en contra, la precisión baja de 53 a 52 de 69."],
    ["La revisión a ciegas está preparada", "Son 117 casos para una segunda persona, y aún no se ha hecho."],
    ["En la reserva, la referencia fue por delante", "La de APT3 se publicó en el repositorio antes de ejecutar el detector."],
  ]} />),
  apoyo("a-rendimiento", "Rendimiento", "El límite está en *evaluar las reglas*", () => <>
    <Tabla columnas="1.5fr 1fr 1.7fr 1fr 1fr 1fr" cabecera={["Capacidad", "Registros por segundo", "Del evento a la alerta, en segundos", "p50", "p95", "p99"]} filas={[
      ["Publicar en el bus", "150 147", "Día 1, publicada", "0,17", "1,19", "9,20"],
      ["Normalizar", "25 706", "Día 1, consultable", "1,90", "7,69", "10,62"],
      ["Sigma, un proceso", "178", "Día 2, publicada", "0,41", "11,00", "14,69"],
      ["Sigma, seis procesos", "836", "Día 2, consultable", "1,94", "12,02", "15,71"],
      ["Escribir eventos", "25 526", "", "", "", ""],
    ]} />
    <Aparece retardo={0.5} className="nota" style={{ marginTop: 34 }}>Un portátil con 24 hilos y 43 GB para Linux. En los picos se forma cola, 18 863 registros como máximo, y siempre se vacía sin pérdidas.</Aparece>
  </>),
  apoyo("a-lineas", "Líneas base", "Cada pregunta, contra *una alternativa simple*", () => <Tabla columnas="1.3fr 1.2fr 1.4fr" cabecera={["Pregunta", "Se compara con", "Respuesta"]} filas={[
    ["¿Qué pasos dejan alerta?", "El plan del ejercicio", "Entre la cuarta parte y el 44 % de los confirmados"],
    ["¿Qué aporta agrupar?", "Alertas de Sigma sueltas", "Resume nueve alertas en una campaña, y reconoce pocas"],
    ["¿Qué añaden las anomalías?", "Solo reglas", "Nada al mismo coste"],
    ["¿Ordena mejor?", "Severidad de la regla", "Sí en Linux. En APT29, no con pocas filas"],
    ["¿Aporta aprender del grafo?", "Técnicas más populares", "Los vecinos sí. Los modelos aprendidos, no"],
    ["¿Sigue el ritmo real?", "Las capturas a su velocidad", "Sí, con seis detectores"],
  ]} />),
  apoyo("a-orden", "¿Ordena mejor la prioridad?", "¿Ordena mejor que *la severidad*?", () => <Lista puntos={[
    ["En campañas, no está demostrado", "AUC de 0,65 frente a 0,58, con un intervalo de la diferencia que incluye el cero."],
    ["En alertas, depende del entorno", "La variedad gana con claridad en Linux. En APT29, la severidad gana en seis de ocho comparaciones."],
    ["Lo que sí aporta es el porqué", "Cada punto se puede comprobar y discutir. Con solo la severidad, no."],
  ]} />),
  apoyo("a-aprendizaje", "¿Y el aprendizaje automático?", "¿Dónde aporta *el aprendizaje automático*?", () => <Tabla columnas="1.3fr 1fr 1fr 1.5fr" cabecera={["Tarea", "Modelo", "Alternativa simple", "Qué se hizo"]} filas={[
    ["Extraer técnicas, por frase", "F1 de 0,52", "0,25, diccionario", "Se usa"],
    ["Extraer técnicas, por informe", "F1 de 0,70", "0,48, diccionario", "Se usa"],
    ["Predecir técnicas", "No supera a los vecinos", "MRR de 0,69, vecinos", "Se usan los vecinos, solo como sugerencia"],
    ["Detectar anomalías", "58 de 65 avisos en normal", "3 de 65, solo reglas", "Fuera de la prioridad"],
  ]} />),
  apoyo("a-comercial", "¿Y frente a un producto comercial?", "¿Y frente a *un producto comercial*?", () => <Lista puntos={[
    ["No se ha comparado", "Ni con uno comercial ni con otro SIEM abierto. Tampoco se ha medido el tiempo que ahorra."],
    ["El motivo del enfoque es otro", "Los comerciales suelen cobrarse por volumen o por equipo. Aquí el coste de licencias es nulo."],
    ["Qué haría falta para compararlo", "La misma telemetría en los dos, con analistas y con una referencia fijada antes."],
  ]} />),
];
