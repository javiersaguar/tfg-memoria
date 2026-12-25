// Guion hablado de las dos versiones. Un párrafo por paso, para leerlo en la ventana del presentador (P)
// o en pantalla (N). El tiempo va en segundos; scripts/guion.mjs comprueba que suman y a qué ritmo se habla.
export const VERSION: 20 | 15 = (new URLSearchParams(location.search).get("v") ?? document.documentElement.dataset.version) === "15" ? 15 : 20;

interface Parte { t: number; notas: string[] }
const VEINTE: Record<string, Parte> = {
  portada: { t: 20, notas: [
    "Buenos días. Soy Javier Saguar y presento mi Trabajo Fin de Grado, dirigido por Carmen Sánchez-Zas. Hoy vamos a seguir un ataque real de principio a fin. Cada punto de esta pantalla es uno de los registros que dejó.",
  ] },
  volumen: { t: 48, notas: [
    "Este es el primer día de un ejercicio en el que MITRE imita al grupo APT29. Son cuatro equipos Windows y media hora de ataque, y dejan 196.081 registros. A lo ancho está el tiempo, y cada fila es un equipo.",
    "Si les aplicamos las reglas públicas de Sigma, casi todo se apaga y quedan 742 alertas. Es una cada dos segundos y medio. Nadie las puede leer así.",
    "Y además engañan. 286 de ellas son la misma regla, repetida en nueve segundos. El problema no es que falten avisos. Es que nadie nos dice cuáles cuentan la historia.",
  ] },
  preguntas: { t: 42, notas: [
    "Porque una alerta no es un ataque. Un analista necesita responder a tres preguntas. La primera: si lo que ve es una secuencia coherente o son avisos sueltos. La segunda: hasta dónde puede llegar el atacante desde donde está. Y la tercera: si puede fiarse de la prioridad que le da la herramienta y entenderla. Estas tres preguntas son los tres pilares del trabajo, y el hilo de esta presentación.",
  ] },
  arte: { t: 57, notas: [
    "¿Quién responde hoy a esto? HOLMES, RapSheet y Kairos reconstruyen la campaña, es decir, lo que ya ha pasado. MulVAL hace lo contrario: calcula por dónde podría avanzar un atacante, pero sin mirar si está ocurriendo. Y NoDoze o el trabajo de Sánchez-Zas ordenan por rareza o por nivel de riesgo. Cada uno resuelve muy bien una parte.",
    "El hueco está en la unión. Este trabajo enlaza la secuencia que se observa con las rutas que quedan abiertas, y con las dos cosas ordena los incidentes con factores a la vista. Un aviso: la tabla compara alcance, no acierto, porque cada sistema se evaluó con datos distintos.",
  ] },
  objetivos: { t: 45, notas: [
    "El objetivo general es diseñar, implementar y validar una plataforma que detecte ataques de varias etapas y ordene los incidentes de forma explicable. Se divide en seis objetivos: ingerir y normalizar la telemetría, detectar las secuencias, construir un grafo de ataque, razonar sobre él para obtener rutas, priorizar explicando el porqué, y validar todo con números y que se pueda repetir. Quédense con este dibujo, porque volverá al final con el resultado de cada uno.",
  ] },
  metodo: { t: 48, notas: [
    "He trabajado por fases, y cada una termina en algo que funciona y se ha probado con datos reales antes de empezar la siguiente. Lo más importante del método es la separación de los datos. Con 110 capturas y los dos días de APT29 diseñé y ajusté, así que esas cifras son retrospectivas. Con una red real, un laboratorio propio y un conjunto de Linux validé. Y dos capturas de APT3 quedaron en reserva: publiqué la respuesta correcta antes de ejecutar el detector.",
  ] },
  arquitectura: { t: 95, notas: [
    "Así se llama y así es: Zenit. Siete estaciones, sin coste de licencias. Vamos a seguir un solo registro por todas ellas.",
    "Este es real. A las 03:05:16, en SCRANTON, PowerShell abre la memoria de LSASS, el proceso donde Windows guarda las contraseñas. Llega en bruto a Redpanda, el bus de eventos.",
    "Se traduce a OCSF, un esquema común, para que lo demás no dependa de la marca del sensor. Lo que no se puede traducir no se pierde: va a una cola con su motivo.",
    "Después pasa por 2.093 reglas de Sigma. Una reconoce el acceso a LSASS y salta. Casi todos los registros se quedan aquí.",
    "Flink busca secuencias. Une esta alerta con dos anteriores del mismo equipo y sale una campaña: robo de credenciales.",
    "El grafo y Datalog responden qué permite eso: el atacante ya tiene las credenciales de esa cuenta.",
    "Cinco factores dan la prioridad: 66 sobre 100, y se puede ver de dónde sale cada punto.",
    "Y el analista lo ve en un portal de solo lectura. El sistema propone y la persona decide.",
  ] },
  pilarA: { t: 114, notas: [
    "Primer pilar: la secuencia. Estas son las 742 alertas, cada una a su hora y en su equipo. Buscamos constelaciones: pocas alertas que juntas significan algo.",
    "Este es el patrón de robo de credenciales. A las 03:00:29 PowerShell deja en el disco ProcDump, una herramienta legítima que sirve para volcar la memoria de un proceso. Cuatro minutos y 47 segundos después, abre LSASS. Por separado, avisos sueltos. Juntos, en el mismo equipo y en menos de diez minutos, una intención. La ventana no es un número redondo elegido a ojo: es el doble de lo que tarda el ataque observado.",
    "Con los tres patrones, 21 de las 742 alertas forman cuatro campañas. Una escalada y un robo de credenciales en SCRANTON. Después, el salto a NASHUA por administración remota. Y un segundo robo de credenciales en NASHUA, que es un falso positivo. Lo dejo a la vista a propósito, porque volveremos a él en la demostración.",
    "Son tres patrones: robo de credenciales, movimiento lateral y escalada. Cada uno está escrito dos veces. Primero en SQL, por lotes, como referencia, y luego en Flink. Los dos tienen que dar el mismo resultado. Con ese método aparecieron errores en los dos lados.",
  ] },
  grafo: { t: 45, notas: [
    "Segundo pilar: el alcance. Para razonar hace falta conocimiento. Esto es ATT&CK entero, tal como está en nuestro grafo: 4.823 nodos y 22.352 relaciones entre técnicas, grupos y programas. En naranja, los grupos y sus campañas.",
    "Y junto a él, la red de ese día: nueve equipos y direcciones, y 43 conexiones observadas. Las vulnerabilidades y los activos críticos son sintéticos, los he asignado yo, y el sistema lo marca siempre.",
  ] },
  ruta: { t: 78, notas: [
    "Sobre ese grafo razona Datalog, un lenguaje de lógica. Cada regla se lee: si el atacante es administrador de un equipo donde alguien ha iniciado sesión, puede robar sus credenciales. No hay una caja negra. Cada conclusión trae los hechos en que se apoya.",
    "Lo aplicamos. SCRANTON contacta con el equipo del atacante. Su usuario es administrador, así que pasa a administrador, y con eso roba las credenciales de pbeesly.",
    "Con ellas salta a NASHUA. Son cuatro pasos y los cuatro están confirmados por la telemetría. Por eso la línea es continua.",
    "¿Y ahora qué podría hacer? Llegar al controlador de dominio con una vulnerabilidad conocida. Esa línea es discontinua: es posible, no ha ocurrido, y se apoya en un dato sintético. Distinguir lo que ha pasado de lo que podría pasar es lo que buscaba este pilar.",
  ] },
  cortar: { t: 42, notas: [
    "Y si sé por dónde puede seguir, puedo preguntar qué es lo mínimo que hay que hacer para pararlo.",
    "En este caso, aislar SCRANTON y NASHUA. El modelo ya no encuentra ningún paso más. El portal lo calcula al momento, con reglas escritas dos veces y comparadas en 2.118 casos: coinciden en todos. Eso demuestra que las dos versiones son equivalentes, no que la recomendación sea siempre la correcta. Propone y no ejecuta nada.",
  ] },
  prioridad: { t: 75, notas: [
    "Tercer pilar: por dónde empezar. Son los diez incidentes de los dos días de APT29. La altura es la prioridad, y cada tramo es un factor. En azul, lo que sale de los datos o de razonar sobre ellos. En gris y menos denso, lo sintético.",
    "Este es el primero: robo de credenciales en NEWYORK, el controlador de dominio, con 90 sobre 100. Suma 20 por la importancia del equipo, 20 porque la ruta hasta él está completa, 20 por tener una vulnerabilidad muy explotable, 15 por la confianza de la detección y 15 por lo avanzado del ataque. Si el analista no está de acuerdo, sabe exactamente qué discutir. Y si falta un dato, no se inventa ni cuenta como cero: se dice que falta y se reparte su peso.",
  ] },
  demo: { t: 160, notas: [
    "Vamos a verlo funcionando. Es el mismo ataque que hemos seguido. (Abrir el portal. Si algo falla, avanzar con estas capturas y contar lo mismo.) El resumen dice lo importante en una frase: el atacante ha tomado NASHUA y SCRANTON, y qué hacer para que no avance.",
    "En el grafo se reproduce el ataque paso a paso. Arriba, lo de fuera de la red. Cada carril es un equipo. Aquí está el contacto inicial, ProcDump, el acceso a LSASS y, a las 03:09, el salto a NASHUA. Al final, en amarillo, lo que podría hacer después.",
    "Los incidentes salen ordenados. Abro el salto a NASHUA, con 71. En la pestaña de prioridad está cada factor con su valor y su prueba, y avisa de los datos que son asignados y no observados.",
    "Ahora, el falso positivo que hemos dejado antes. Este incidente dice robo de credenciales en NASHUA. Pero lo que hizo el atacante fue pedir a distancia la lista de procesos. Esa orden abre 120 en un segundo, y LSASS es uno más. Es parte del salto, no un robo. Lo reviso, digo que no lo es, y deja de contar. El sistema se equivoca, y el portal está hecho para notarlo.",
    "Por último, la red. Con lo mínimo, aislar estos dos equipos, todo lo demás queda a salvo. Y a la derecha, lo que cuesta: se corta la comunicación con NEWYORK. No se ejecuta nada.",
  ] },
  embudo: { t: 62, notas: [
    "Hasta aquí, lo que hace. Ahora, cuánto acierta. MITRE describe el ejercicio en 140 acciones pequeñas.",
    "51 dejaron un rastro que he podido localizar en los registros originales, sin mirar las alertas. Ese es el punto de partida justo.",
    "49 llegan normalizadas, así que la ingesta casi no pierde nada. Pero solo 13 hacen saltar una regla, una de cada cuatro. Las 36 en naranja pasan por delante sin que nadie avise.",
    "Y cinco llegan a una campaña. Con APT3, que no se usó en el diseño, se avisa de 10 de 23 y de 15 de 45, y ninguna llega a campaña. La conclusión es clara: la capa más débil es la primera, las reglas.",
  ] },
  correlacion: { t: 54, notas: [
    "¿Y cuando el sistema dice que hay una campaña? Con todos los datos dice 69, y 53 tienen el patrón correcto: el 77 %. De las 16 restantes, 11 son ataques reales leídos con el patrón equivocado, y cinco son ruido. En el otro lado, detecta 38 de los 70 casos que debía.",
    "Y con gente trabajando de verdad, sin ataque: 15 equipos de una red real durante 50,6 horas. Cada línea es un equipo y cada marca, una alerta. Menos de una por equipo y hora, y ninguna campaña. Cuando habla, suele tener razón. Le falta hablar más.",
  ] },
  auc: { t: 48, notas: [
    "También probé con aprendizaje automático. Un detector de anomalías dio un AUC de 0,995. Casi perfecto. Podría haber acabado aquí.",
    "Pero sus etiquetas salían de las propias alertas de Sigma: medía cuánto se parecía a las reglas. Con etiquetas independientes, y dejando revisar lo mismo, no encuentra ningún ataque más. Y en actividad normal pasa de marcar 3 ventanas de 65 a marcar 58. Queda fuera de la prioridad. Un buen número puede medir otra cosa.",
  ] },
  v3: { t: 42, notas: [
    "Los fallos de APT3 me llevaron a una versión 3. Recoge más acciones, y eso anima a quedársela. Estas son las 41 campañas de robo de credenciales, 32 correctas y nueve falsas.",
    "Al pedir dos reglas distintas desaparecen ocho falsas, pero también 13 correctas. Y el patrón nuevo abre 105 campañas en casi seis horas de actividad legítima. Así que no se adopta. Lo que enseña el portal es la versión 2, la que está validada.",
  ] },
  cumplimiento: { t: 50, notas: [
    "Volvemos a los seis objetivos. Cuatro están cumplidos: la ingesta, el grafo, el razonamiento y la validación reproducible, a la que le falta que otra persona revise mis etiquetas. Y dos, con matices. La detección funciona, pero con cobertura parcial. Y la prioridad se explica, pero no he demostrado que ordene mejor que la severidad: la ventaja no es concluyente con 69 campañas. Otro matiz general: las alertas salen en segundos, pero las campañas se calculan por lotes.",
  ] },
  impacto: { t: 30, notas: [
    "¿Para quién sirve? Para organizaciones que no pueden pagar un centro de operaciones: no hay coste de licencias y todo se ejecuta en un solo equipo. Y la decisión es siempre de una persona, que puede ver el porqué. No sustituye al experto: le ordena el trabajo.",
  ] },
  futuro: { t: 35, notas: [
    "Lo siguiente está claro porque lo dicen los datos. Primero, más y mejores reglas: estos 36 puntos son las acciones que hoy no ve nadie. Después, un patrón de descubrimiento que distinga la intención, campañas en flujo, y Linux y red. Y sobre todo, probarlo con analistas, para saber cuánto tiempo ahorra.",
  ] },
  gracias: { t: 10, notas: ["De 196.081 registros a cuatro incidentes que se pueden explicar. Muchas gracias. Quedo a su disposición para sus preguntas."] },
};

const QUINCE: Record<string, Parte> = {
  portada: { t: 15, notas: ["Buenos días. Soy Javier Saguar y presento mi Trabajo Fin de Grado, dirigido por Carmen Sánchez-Zas. Vamos a seguir un ataque real de principio a fin. Cada punto es un registro que dejó."] },
  volumen: { t: 40, notas: [
    "Es el primer día de un ejercicio en el que MITRE imita al grupo APT29. Cuatro equipos, media hora y 196.081 registros.",
    "Con las reglas públicas de Sigma quedan 742 alertas, una cada dos segundos y medio. Nadie las puede leer así.",
    "Y además engañan: 286 son la misma regla, repetida en nueve segundos. No faltan avisos. Falta saber cuáles cuentan la historia.",
  ] },
  preguntas: { t: 35, notas: ["Una alerta no es un ataque. El analista necesita responder a tres preguntas: si lo que ve es una secuencia coherente, hasta dónde puede llegar el atacante, y si puede fiarse de la prioridad que le dan y entenderla. Son los tres pilares del trabajo y el hilo de esta presentación."] },
  arte: { t: 45, notas: [
    "HOLMES, RapSheet y Kairos reconstruyen lo que ya ha pasado. MulVAL calcula por dónde podría avanzar un atacante, pero sin mirar si está ocurriendo. Otros ordenan por rareza o por riesgo. Cada uno resuelve una parte.",
    "El hueco está en la unión: enlazar la secuencia observada con las rutas que quedan abiertas y ordenar con factores a la vista. La tabla compara alcance, no acierto, porque cada uno se evaluó con datos distintos.",
  ] },
  objetivos: { t: 32, notas: ["El objetivo es una plataforma que detecte ataques de varias etapas y ordene los incidentes de forma explicable. Son seis objetivos: normalizar, detectar secuencias, construir el grafo, razonar sobre él, priorizar explicando el porqué, y validar. Este dibujo volverá al final con el resultado de cada uno."] },
  metodo: { t: 33, notas: ["Cada fase termina en algo que funciona, probado con datos reales. Lo más importante es separar los datos: con unos diseñé y ajusté, con otros validé, y dos capturas de APT3 quedaron en reserva, con la respuesta correcta publicada antes de ejecutar el detector."] },
  arquitectura: { t: 75, notas: [
    "Esto es Zenit: siete estaciones, sin coste de licencias. Sigamos un solo registro.",
    "Es real. A las 03:05:16, PowerShell abre la memoria de LSASS, donde Windows guarda las contraseñas.",
    "Se traduce a OCSF, un esquema común. Lo que no se puede traducir va a una cola con su motivo.",
    "Pasa por 2.093 reglas de Sigma y una salta. Casi todos los registros se quedan aquí.",
    "Flink la une con dos alertas anteriores: es una campaña de robo de credenciales.",
    "Datalog deduce qué permite: el atacante tiene esas credenciales.",
    "Cinco factores dan la prioridad, 66 sobre 100.",
    "Y el analista lo ve en el portal. El sistema propone y la persona decide.",
  ] },
  pilarA: { t: 90, notas: [
    "Primer pilar: la secuencia. Estas son las 742 alertas, a su hora y en su equipo. Buscamos las pocas que juntas significan algo.",
    "Este es el robo de credenciales. A las 03:00:29 PowerShell deja en el disco ProcDump, que sirve para volcar la memoria de un proceso. Cuatro minutos y 47 segundos después, abre LSASS. Por separado, avisos sueltos. Juntos, en el mismo equipo y en menos de diez minutos, una intención.",
    "Con tres patrones, 21 alertas forman cuatro campañas: escalada y robo de credenciales en SCRANTON, el salto a NASHUA, y un segundo robo que es un falso positivo. Lo dejo a la vista, porque volveremos a él en la demostración.",
    "Cada patrón está escrito dos veces, en SQL como referencia y en Flink, y los dos tienen que dar lo mismo. Así aparecieron errores en ambos lados.",
  ] },
  grafo: { t: 35, notas: [
    "Segundo pilar: el alcance. Esto es ATT&CK entero dentro de nuestro grafo: 4.823 nodos y 22.352 relaciones.",
    "Y esta, la red de ese día, con 43 conexiones observadas. Las vulnerabilidades y los activos críticos son sintéticos, y el sistema lo marca siempre.",
  ] },
  ruta: { t: 70, notas: [
    "Encima razona Datalog. Cada regla se lee: si el atacante es administrador de un equipo donde alguien ha iniciado sesión, puede robar sus credenciales. Cada conclusión trae los hechos en que se apoya.",
    "SCRANTON contacta con el atacante, que pasa a administrador y roba las credenciales de pbeesly.",
    "Con ellas salta a NASHUA. Cuatro pasos confirmados: línea continua.",
    "Lo que podría hacer ahora es llegar al controlador de dominio. Línea discontinua: posible, no ocurrido, y apoyado en un dato sintético. Con esto el portal también calcula lo mínimo que habría que aislar para pararlo.",
  ] },
  prioridad: { t: 60, notas: [
    "Tercer pilar: por dónde empezar. Son los diez incidentes de APT29. La altura es la prioridad y cada tramo, un factor. En gris, lo sintético.",
    "El primero es el robo de credenciales en NEWYORK, el controlador de dominio: 90 sobre 100. Suma por la importancia del equipo, por la ruta, por una vulnerabilidad muy explotable, por la confianza y por lo avanzado del ataque. Si el analista no está de acuerdo, sabe qué discutir. Y si falta un dato, se dice que falta.",
  ] },
  demo: { t: 150, notas: [
    "Vamos a verlo, con el mismo ataque. (Abrir el portal. Si algo falla, avanzar con estas capturas.) El resumen lo dice en una frase: el atacante ha tomado NASHUA y SCRANTON, y qué hacer para que no avance.",
    "En el grafo se reproduce paso a paso. Cada carril es un equipo. El contacto inicial, ProcDump, LSASS y, a las 03:09, el salto a NASHUA. En amarillo, lo que podría hacer después.",
    "Los incidentes salen ordenados. En el salto a NASHUA, la pestaña de prioridad enseña cada factor con su valor y su prueba, y avisa de los datos asignados.",
    "Ahora, el falso positivo. Dice robo de credenciales en NASHUA, pero el atacante solo pidió a distancia la lista de procesos: esa orden abre 120 en un segundo, y LSASS es uno más. Digo que no lo es, y deja de contar.",
    "Y la red. Aislando estos dos equipos, el resto queda a salvo. A la derecha, lo que cuesta. No se ejecuta nada.",
  ] },
  embudo: { t: 50, notas: [
    "¿Cuánto acierta? MITRE describe el ejercicio en 140 acciones.",
    "51 dejaron un rastro que he localizado en los registros originales.",
    "49 llegan normalizadas, pero solo 13 hacen saltar una regla. Las 36 en naranja pasan sin que nadie avise.",
    "Y cinco llegan a una campaña. Con APT3, la reserva, se avisa de 10 de 23 y de 15 de 45, y ninguna llega. La capa más débil es la primera: las reglas.",
  ] },
  correlacion: { t: 42, notas: [
    "Cuando el sistema dice que hay una campaña, acierta el patrón en 53 de 69: el 77 %. Once de los fallos son ataques reales mal leídos y cinco son ruido. En total detecta 38 de los 70 casos que debía.",
    "Y en 50,6 horas de 15 equipos de una red real, sin ataque, ninguna campaña. Cuando habla, suele tener razón. Le falta hablar más.",
  ] },
  auc: { t: 40, notas: [
    "También probé con aprendizaje automático. El detector de anomalías dio un AUC de 0,995, casi perfecto.",
    "Pero medía cuánto se parecía a las reglas. Con etiquetas independientes no encuentra ningún ataque más, y en actividad normal pasa de 3 a 58 avisos en 65 ventanas. Queda fuera. Un buen número puede medir otra cosa.",
  ] },
  cumplimiento: { t: 45, notas: ["Volvemos a los objetivos. Cuatro están cumplidos: la ingesta, el grafo, el razonamiento y la validación, a falta de que otra persona revise mis etiquetas. Y dos, con matices. La detección funciona con cobertura parcial. Y la prioridad se explica, pero no he demostrado que ordene mejor que la severidad. Las alertas salen en segundos, y las campañas, por lotes."] },
  futuro: { t: 33, notas: ["Lo siguiente lo dicen los datos: más y mejores reglas. Estos 36 puntos son las acciones que hoy no ve nadie. Después, un patrón de descubrimiento, campañas en flujo, Linux y red, y probarlo con analistas. Todo va sin coste de licencias y cabe en un solo equipo, pensando en quien no puede pagar un centro de operaciones."] },
  gracias: { t: 10, notas: ["De 196.081 registros a cuatro incidentes que se pueden explicar. Muchas gracias. Quedo a su disposición."] },
};

export const GUION = VERSION === 15 ? QUINCE : VEINTE;
export const tiempoDe = (l: { id: string }) => GUION[l.id]?.t ?? 0;
export const segundosHasta = (laminas: { id: string }[], i: number) => laminas.slice(0, i).reduce((s, l) => s + tiempoDe(l), 0);
export const minutos = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
