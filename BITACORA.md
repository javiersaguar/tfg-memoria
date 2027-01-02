# BITÁCORA DEL TFG — Plataforma de conciencia cibersituacional (detección multi-etapa + grafo de ataque razonado)

> ## LÉEME PRIMERO (para cualquier IA / agente)
> Este archivo es **la memoria del proyecto**. Antes de ayudar:
> 1. Lee **§1 Contexto** y **§2 Decisiones clave** para entender el proyecto. **No revoques una decisión de §2 sin un motivo explícito y sin avisar.**
> 2. Mira **§4 Estado actual** para ver en qué punto estamos y qué toca.
> 3. Cuando termines de ayudar, **añade una entrada al final (Diario)** con la plantilla de §6 y **actualiza §4** si algo cambió.
> Idioma: documentación y diario en **español**; código y nombres técnicos en **inglés**.

---

## 1. Contexto del proyecto
- **Qué es:** Trabajo Fin de Grado del Grado en Ingeniería y Sistemas de Datos (ETSIT-UPM).
- **Tutor objetivo:** Prof. Víctor Villagrá / Carmen Sánchez-Zas — grupo RSTI, Dpto. de Ingeniería de Sistemas Telemáticos (DIT).
- **Fechas:** arranque ~agosto 2026 · defensa junio 2027.
- **Objetivo:** plataforma de datos que detecta ataques multi-etapa en tiempo real y prioriza incidentes de forma explicable, fusionando telemetría (red/host) con inteligencia de amenazas (CTI) alineada con MITRE ATT&CK, y razonando sobre rutas de ataque hacia activos críticos. Fin: reducir la fatiga de alertas y aportar conciencia cibersituacional.
- **Arquitectura (resumen):** dos planos (telemetría + CTI) que convergen en una capa de correlación, sobre tres pilares:
  - **Pilar A** — detección multi-etapa por CEP (secuencias de la kill chain).
  - **Pilar B** — grafo de ataque + razonamiento lógico de rutas.
  - **Pilar C** — priorización explicable de incidentes.
- **Núcleo mínimo defendible:** Pilares A + B + evaluación. El Pilar C avanzado y las extensiones (LLM+RAG para sembrar el grafo, cadena de suministro) son trabajo futuro si falta tiempo.
- **Documentos de apoyo (en `docs/`):** anteproyecto, planning ago2026–jun2027, estudio de recursos/coste, guía de infra y acceso remoto, estudios de temas.

## 2. Decisiones clave (no revocar sin motivo)
| Área | Decisión | Por qué |
|---|---|---|
| Grafo / consultas | Neo4j + Cypher + GDS (property graph). Alternativa streaming: Memgraph | Estándar de facto en seguridad (BloodHound); analítica de grafos (centralidad, caminos) |
| SPARQL / RDF / OWL | Descartado | No es el estándar en operaciones de seguridad; se sustituye por lo de arriba + Datalog |
| Razonamiento de rutas | Datalog estilo MulVAL (Soufflé) | Security-native, canónico, explicable, corre en el portátil |
| Streaming + CEP | Apache Flink + FlinkCEP (no Spark) | Streaming real con estado; habilita detección multi-etapa |
| Bus de eventos | Redpanda (no Kafka) | Compatible con la API de Kafka, sin JVM/ZooKeeper |
| Store analítico | ClickHouse (no Cassandra) | OLAP columnar rápido para hunting |
| Orquestación | Dagster (no Airflow) | Orientado a assets, moderno |
| API / servicios | FastAPI (no Flask) | Async, tipado |
| Plataforma CTI | OpenCTI (STIX 2.1) + MISP + feeds | Grafo CTI nativo con conector ATT&CK |
| Extracción de TTPs | TRAM / SecureBERT: línea base en inferencia **y fine-tuning propio** sobre corpus anotado (ML-2) | Es el componente con mejor encaje con la línea de la tutora; cabe en la RTX 5070 (~110M par.) |
| Uso de ML | **REVISADA el 26-07-2026** (`ROADMAP.md` §2, rev. 2). Antes: "solo inferencia, nada de entrenar". Ahora: **el ML tiene entidad propia** en cuatro componentes (ML-1 anomalías, ML-2 extracción de TTPs, ML-3 grafo, ML-4 scoring), entrenando **modelos pequeños** en local. Sigue descartado entrenar un LLM desde cero | (i) El trabajo se presenta a un Grado en Ingeniería y **Sistemas de Datos**; (ii) acerca el proyecto a la línea de la tutora. Contención: **regla §2.5 del roadmap** — si en febrero el núcleo no está cerrado, se recorta por el orden ML-4 → ML-1 → ML-3 → ML-2 |
| Infra | Contenedores Docker en 1 host (WSL2), no una VM por servicio | Evitar overhead; opcional VMs víctima/atacante para telemetría real |
| Cómputo | Portátil propio para todo el desarrollo; nube solo para fase de despliegue | El portátil (64 GB/16c) es coste hundido y más potente que las VMs de gama media |
| Despliegue K8s | minikube/kind local; si se quiere nube: Azure for Students / GitHub Student Pack | La prueba GCP de 300 $ ya está gastada y no se puede repetir |
| Docker | Docker Engine dentro de WSL (no Docker Desktop) | Montaje profesional, igual que en servidores reales |
| Frontend (F8, extra) | **REVISADA el 23-09-2026 y el 21-10-2026.** Stack del portal de PIDS: React 19 + Vite 8 + Tailwind 4 + shadcn/ui + TanStack Query + Recharts; los grafos existentes (pipeline, demo, panel P2) en SVG propio. **El explorador del grafo de ataque (APT29 day1, ~20 nodos) usa React Flow (`@xyflow/react`)**, cargado solo en su ruta. ~~Cytoscape.js sigue reservado para el grafo de ataque real de F5~~; Zustand, innecesario por ahora. **REVISADA el 25-12-2026:** sin Recharts (gráficos propios en SVG) y sin Cytoscape: React Flow basta para el grafo de un día completo, con sus pasos ordenados por hora. Las vistas en 3D, con three.js. Todas las pantallas leen la API | Stack ya probado en PIDS; el lienzo del grafo y el redibujado de los cuadros de Grafana se trasladan casi tal cual. React Flow da zoom, minimapa, nodos agrupados y selección por teclado para un grafo pequeño e interactivo sin reescribirlo en SVG; Cytoscape compensa cuando haya cientos de nodos con disposición automática. El frontend no es núcleo del TFG: es un escaparate para enseñar hacia dónde va |
| Diseño del portal | **REVISADA el 21-10-2026.** Dos temas sobre los mismos tokens: **modo claro gris de baja luminancia, por defecto** (sin superficies blancas) y **modo oscuro opcional** (pizarra profunda, sin negro puro ni neón), con un botón siempre visible y la elección recordada. Color intenso solo para la escala de severidad. Contraste AA de los dos temas comprobado por un test. **REVISADA el 25-12-2026, con permiso de Javier para cambiar la paleta:** claro más luminoso sin llegar a blanco (`#edf1f6` y `#fbfcfe`), oscuro `#0e131a` y un único acento azul. Cinco secciones con submenú en la barra superior | El gris sigue siendo el de por defecto porque el blanco brillante fatiga la vista en turnos largos y resta protagonismo a la severidad; el oscuro se añade porque es el estándar en muchos SOC y lo pidió Javier (vuelve, como opción, el «tema oscuro» que ROADMAP F8.1 preveía). Texto ≥ 4,5:1 y gráficos ≥ 3:1 (WCAG AA) en los dos, medidos y no a ojo |
| Procedencia de las cifras del portal | **REVISADA el 25-12-2026:** las cifras salen de la API o de su copia, exportada con el mismo código (`api/exportar_portal.py`, `graph.situacion`, `api.exportar_evaluacion`), y la barra superior dice cuál se usa. Lo ilustrativo o sintético se rotula en su sitio, sin chip en cada cifra. `corpus.ts` se ha retirado. *Antes:* toda cifra lleva chip «documentado» (con su fuente) o «ilustrativo»; las documentadas salen de un único `frontend/src/api/simulado/corpus.ts` y, desde el 21-10-2026, de las copias de `frontend/src/api/datos/` (capas ATT&CK y resultados de ML-1, copiadas con `npm run sincronizar-datos`, con su origen y su SHA-256). Lo no documentado se enseña como tal, nunca se rellena | Que ninguna captura haga pasar un dato inventado por uno medido; `corpus.ts` será el oráculo de la primera prueba de integración con la API |
| Priorización (Pilar C, F6) | **Cerrada el 19-12-2026 (D1–D5, `scoring/model.md`).** Incidente = campaña, con `attack_group` para las del mismo ataque. Un factor sin dato no vale 0: se reparte su peso y se publica la cobertura; solo se comparan campañas con la misma. Pesos iguales y sensibilidad de ±30 %. ML-4 pasa a extra. El orden se valida viendo si las campañas reales quedan por encima de las falsas, frente a ordenar por severidad (B3) | Poner 0 diría «sin riesgo» cuando es «no se sabe». Con 10 campañas completas no se pueden aprender pesos, y las etiquetas previstas para ML-4 salían de los mismos factores |
| Asistente de respuesta | **Las reglas deciden, el LLM solo redacta.** Acciones por motor de reglas determinista (ATT&CK → NIST SP 800-61 / D3FEND, priorizadas y con coste de negocio); el LLM (+RAG, solo inferencia) queda para explicar, sin poder inventar acciones ni cifras | Explicabilidad y auditabilidad (Pilar C); responde a «¿cómo mantienes la explicabilidad con modelos de por medio?» |
| Modelos de lenguaje | **Por API de momento** (25-12-2026), para el modelo rápido de decisión, el agente revisor, el copiloto y el redactor de correos. Proveedor intercambiable y solo en el servidor. **Vale para todos los datos del proyecto**, COMISET REAL incluido, porque son públicos y abiertos. Condiciones en `ROADMAP.md`, FB | En una organización se harían con modelos locales. Aquí no hay capacidad de cómputo, a falta de preguntar a la tutora por equipo |

## 3. Convenciones
- **Entorno:** WSL2 (Ubuntu) como host Docker; `.wslconfig` con `memory=44GB`, `processors=24`, `swap=8GB`; systemd activado (`/etc/wsl.conf`).
- **Ejecución:** `docker compose` con perfiles por fase (levantar solo el subconjunto necesario).
- **Datos:** el working set en el disco interno; datasets grandes/"fríos" en disco externo (git-ignored). `docker system prune` periódico para no hinchar el disco.
- **Git:** rama `main` estable; ramas `feat/<fase>` por trabajo; commits pequeños y descriptivos.
- **Editor:** VS Code + WSL/Remote-SSH; en remoto, sobre Tailscale.
- **Rutas:** el repo vive en `~/proyectos/tfg-ciberconciencia` (disco Linux, no `/mnt/c`).
- **Ejecución por agentes (23-09-2026):** en `frontend/` un agente puede instalar, compilar, pasar el linter y los tests de forma autónoma (`npm`), porque es un extra y no toca servicios. El pipeline, los servicios, los topics y las tablas siguen siendo paso a paso, con los comandos ejecutados por Javier. `git commit`/`push` siempre los ejecuta Javier (ver Autoría).
- **Memoria en dos idiomas (27-12-2026):** la española manda y `Memoria/en/` es su traducción, fichero a fichero. Todo cambio en la española va con su traducción en el mismo commit. Lo comprueba `.githooks/pre-commit` con `Memoria/en/comprobar.py`, que también compara citas, referencias y cifras. Inglés británico.
- **Autoría (REGLA ESTRICTA):** todos los commits son exclusivamente de Javier Saguar <javisaguarantona@gmail.com>. **Ningún agente de IA debe figurar como autor ni co-autor**: prohibido añadir `Co-Authored-By`, "Generated with", "Assisted by" o cualquier atribución similar en mensajes de commit, PRs o código. Ninguna IA debe ejecutar `git commit`/`git push` de forma autónoma; los comandos se proponen y los ejecuta Javier. Guardián técnico: hook `.githooks/commit-msg` (activar tras clonar con `git config core.hooksPath .githooks`).

## 4. Estado actual
> **A 28-12-2026:** **F1–F5 cerradas y F6 cerrada en su núcleo** (`scoring/`, `api/`; resultados en `scoring/model.md`). F7 medida entera, con dos reservas (APT3 y Splunk). La v3 se midió y no se adopta: **la v2 sigue siendo la validada**. Todo se comprueba con `./scripts/evaluar.sh`. Falta la revisión humana de 117 casos.
> La herramienta se llama **Zenit**. F8: portal rehecho en cinco secciones con submenú, con **todas las pantallas leyendo la API** o su copia. Quedan el ensayo con los dispositivos de la defensa y el vídeo de respaldo. Memoria: 55 páginas de cuerpo de 60, con Resultados y Conclusiones escritos. **Sin huecos de redacción**: presupuesto y ética cerrados el 26-12. **Hay versión en inglés** (`Memoria/en/`), que se actualiza en el mismo commit. Presentación hecha, en versiones de 20 y 15 minutos (`presentacion/`).
> **Desde F7 se trabaja paso a paso:** cada paso se propone, Javier lo aprueba y se revisa antes del siguiente.
> **Objetivo:** MVP el **05-02-2027** (F6 + F7 + F8 en su núcleo, memoria completa y presentación). Plan en ROADMAP §5.
> **Extras sin compromiso, después del MVP:** FB (Jev, agente detector y HydraDB), FC (aviso por correo), ML-4 y FA. Cada uno se documenta en un anexo propio. **Plan por bloques en `docs/plan-extras.md`** (código); cada paso se aprueba aparte. **E1.0** (`docs/v4-traduccion.md`), **E1.4 entero** (`docs/v4-reglas-propias.md`), **E1.1** (`docs/v4-aperturas.md`), **E1.2** (`docs/v4-reglas-publicas.md`), **E1.3** (`docs/v4-registros.md`) y **E1.6** (`docs/v4-sistema.md`) hechos y en `main`: la v4 detecta 38 de 51 acciones de APT29 con alerta (34 sin las reglas que solo se han visto en APT29) y 45 contando señales, con 0,06 alertas por equipo y hora en COMISET y ninguna en DEDALE. Las reglas antiguas ya se miden como las nuevas. Funciona como servicio junto a la v2, con las mismas alertas que leyendo ficheros, y en Kubernetes aguanta la carga que satura a la v2 (rama `feat/e5-v4`). El portal sigue con la v2. **Detección mixta (E3):** plan en `docs/e3-deteccion-mixta.md`, un modelo rápido que vigila lo que el motor no marca y uno grande que lo investiga y propone medidas. Datos, modelos, costes y equipo que pedir a la tutora, en `docs/e3-datos-y-modelos.md`. Sin empezar. Convertir en reglas lo que encuentren va aparte, en `docs/e3-del-hueco-a-la-regla.md`. Pendiente de aprobar. **Los datos en bruto están en el disco externo** (`docs/datos-en-disco.md`).
> Lo que sigue es el estado de julio a octubre y se conserva como historia.

- **Fase:** **F2 CERRADA** (30-07-2026, con pendientes reubicados y anotados en el roadmap). **F3 (Pilar A, CEP) arrancando por F3.1.**
- **Hecho:** matriz de cobertura ATT&CK (300 técnicas / 2.301 reglas, 34 observadas, 11,3 % activación). MLflow con 10 experimentos de ML-1 (Isolation Forest, Random Forest, variantes SMOTE); control de volumen (AUC 0,941) fijado como línea base permanente para F7. Laboratorio de emulación operativo en VirtualBox y **dataset final generado**: 14.895 eventos (14.765 benignos / 130 maliciosos), 4 técnicas, tres fuentes de contaminación identificadas y filtradas.
- **Pendientes reubicados al cerrar F2:** validación cruzada evaluador-vs-SQL → F7 · autoencoder y modelo secuencial → F3.3/F7 (🟢) · publicación en `det.anomalies` → F3.3 · integración del dataset del laboratorio en ML-1 (requiere ruta CSV → OCSF, hoy inexistente).
- **F3.1 hecho (30-07):** corpus reproducible cargado con `scripts/load_f3_corpus.sh` (550.494 eventos, 9 datasets, 1.199 alertas); verdad conocida de apt29 day1 en `docs/scenarios/apt29-day1.md`; **ancla de P1 decidida con datos: `T1003.*`, no `T1003.001`** (la subtécnica exacta cubre 6 de 7 variantes y falla con Mimikatz); `WITHIN` de P1 = 10 min, medido sobre los 4 min 47 s del núcleo real.
- **Deuda de reproducibilidad:** los scripts de `emulation/` en el repo son la versión **previa** a las tres correcciones de contaminación, y `run-lab.ps1` solo existe dentro de la VM (`C:\Lab`). Pendiente copiarlos a `\\VBOXSVR\Shared` → `emulation/`.
- **Duplicados resueltos (31-07):** `alert_id` determinista (`sha1(event_hash|rule_id)`) + `ReplacingMergeTree`. Corpus re-detectado entero: 1.168 filas, **0 duplicados**. Las cifras vuelven a ser publicables.
- **P1 resuelto en batch (31-07): 7 de 7 variantes de LSASS_campaign → DoD 2 de F3 cumplido.** Vista `tfg.p1_campanas` como oráculo de la versión en streaming. 10 campañas, 0 sin etapa de refuerzo.
- **⚠️ Limitación medida del normalizador:** el 15 % de los eventos normalizados son byte-idénticos a otro, porque el evento OCSF no lleva `EventRecordID`. Impacto hoy pequeño (apt29 da 738 alertas en vez de 741, 0,4 %), pero conviene arreglarlo para que `event_hash` sea identidad verdadera.
- **P1 en streaming (31-07, sesión B): funcionando y emitiendo a `det.campaigns`.** 10 campañas, **7 de 7 variantes también en streaming**, confianza idéntica al oráculo. Circuito cerrado `norm.events → det.alerts → det.campaigns`. Dos divergencias conocidas y explicadas frente al batch (apt29/NASHUA se pierde; el atómico aparece de más).
- **Hallazgo estructural:** `MATCH_RECOGNIZE` de Flink **no puede expresar una racha maximal abierta** (prohibido el cuantificador voraz al final; el reluctante da la coincidencia mínima). Por eso la correlación en dos niveles deja de ser opción de diseño y pasa a ser requisito de la herramienta.
- **Divergencias reconciliadas (31-07):** batch y streaming producen las **mismas 11 campañas**. NASHUA se recupera haciendo la transición bidireccional; el atómico se recupera relajando el `HAVING` del oráculo, que penalizaba las capturas limpias — la versión en streaming corrigió a la de referencia. Coinciden en qué campañas hay, **no en su extensión** (el batch absorbe contexto de ±10 min, Flink acota a la evidencia).
- **Frontend (23-09-2026, extra):** base del portal en `frontend/` con datos simulados — Situación, grafo del pipeline, los cuatro cuadros de Grafana redibujados y una **demo de conciencia situacional** (dos organizaciones, ataque simulado paso a paso, ruta probable hacia las joyas de la corona y asistente de respuesta cuyas acciones cambian el curso del ataque). 81 tests. Detalle en `frontend/README.md`. No bloquea F3.
- **Mapa mundial del boceto (21-10-2026):** `/mapa`, flujo geográfico ilustrativo de Helios con rutas animadas, pausa, filtros, zoom y detalle. Cartografía local; sin geolocalizar las IP privadas de APT29 ni conectarse a servicios externos. Detalle en la última entrada del diario.
- **Siguiente:** P2 (movimiento lateral), que reutiliza la máquina de dos niveles para el salto entre hosts; el caso real es SCRANTON → NASHUA a las 03:09:24. Pendientes de fondo: `stages[]` sin emitir, contadores `trans_*` que cuentan transiciones y no alertas, `EventRecordID` en el normalizador, versionar los scripts del laboratorio, apt29 day2.


## 5. Estructura del repo
> **Nota (24-07-2026):** la documentación se separó a un segundo repositorio. Este archivo y la
> memoria LaTeX viven en `tfg-memoria`; el código, en `tfg-ciberconciencia`. `./scripts/save.sh`
> guarda y sube ambos.

```
tfg-memoria/
├── BITACORA.md          # este archivo (memoria del proyecto)
├── AnotacionesMemoria.md
└── Memoria/             # proyecto LaTeX

tfg-ciberconciencia/
├── AGENTS.md            # contexto para agentes que lo auto-cargan (o CLAUDE.md)
├── README.md
├── .gitignore
├── docs/                # ROADMAP.md, anteproyecto, planning, estudios, escenarios
├── infra/               # docker-compose, perfiles, k8s/minikube
├── pipeline/            # ingesta, jobs Flink/CEP, normalización OCSF
├── detection/           # reglas Sigma: pipeline propia, loader, evaluador, cobertura ATT&CK
├── ml/                  # ML-1 anomalías (features, entrenamiento, MLflow)
├── scripts/             # up/down, save.sh (guarda en los dos repos)
├── cti/                 # extracción TRAM/NER, conectores OpenCTI, STIX
├── graph/               # esquema Neo4j, cypher, reglas Datalog/MulVAL, GDS
├── scoring/             # priorización explicable
├── eval/                # referencias a datasets, métricas, notebooks
├── emulation/           # Atomic Red Team, escenarios CALDERA
├── frontend/            # portal web (F8): base con datos simulados
└── data/                # git-ignored (working set; fríos en disco externo)
```

## 6. Cómo usar esta bitácora — plantilla de entrada del diario
Copia esto al final, en la sección Diario (lo más nuevo abajo):
```
### YYYY-MM-DD — <título corto de la sesión>
- **Con qué/quién:** <IA o agente usado: Claude / Claude Code / otro / a mano>
- **Objetivo:** <qué querías conseguir>
- **Hecho:** <qué se hizo de verdad>
- **Decisiones:** <cualquier decisión nueva; si afecta a §2 o §4, actualízalas también>
- **Problemas / pendiente:** <lo que quedó a medias o falló>
- **Siguiente paso:** <lo inmediato>
- **Archivos tocados:** <rutas>
```

---

## DIARIO DE TRABAJO
*(append-only; lo más nuevo abajo)*

### 2026-07-12 — Arranque y cierre de decisiones de diseño
- **Con qué/quién:** Claude (chat) — planificación.
- **Objetivo:** definir el tema del TFG, el stack, el plan y el entorno.
- **Hecho:** elegido el tema (fusión detección multi-etapa + grafo CTI razonado); definida arquitectura y stack; redactado anteproyecto para el tutor; hecho el planning ago2026–jun2027; estudios de recursos, coste y acceso remoto; creada esta bitácora.
- **Decisiones:** las de §2 (Neo4j+Datalog en lugar de SPARQL; Flink/Redpanda/ClickHouse/Dagster/FastAPI; ML solo inferencia; contenedores en 1 host; portátil sobre nube).
- **Problemas / pendiente:** falta montar el entorno y confirmar tutor.
- **Siguiente paso:** crear repo con esta estructura; WSL2 + Docker + `.wslconfig`; levantar Redpanda de prueba; escribir al tutor en agosto.
- **Archivos tocados:** `BITACORA.md` (nuevo).

### 2026-07-21 — F0: montaje del entorno base
- **Con qué/quién:** Claude (chat), paso a paso a mano.
- **Objetivo:** dejar el entorno de trabajo listo desde cero.
- **Hecho:** instalado WSL2 + Ubuntu (systemd activado); `.wslconfig` con 44GB/24/swap 8GB; Docker Engine dentro de WSL (no Docker Desktop) funcionando sin sudo (hello-world OK); VS Code conectado a WSL; repo creado en `~/proyectos/tfg-ciberconciencia` con estructura + README + .gitignore + bitácora.
- **Decisiones:** Docker Engine-in-WSL en vez de Docker Desktop (montaje profesional). Repo de Docker fijado al codename `noble` porque Ubuntu va por `resolute` (sin repo de Docker aún).
- **Problemas / pendiente:** ninguno relevante.
- **Siguiente paso:** primer commit; luego `docker-compose` con perfiles + Redpanda de prueba.
- **Archivos tocados:** repo inicial, README.md, .gitignore, BITACORA.md.

### 2026-07-21 — F1: Redpanda operativo
- **Con qué/quién:** Claude (chat), paso a paso.
- **Objetivo:** montar el bus de eventos, primer servicio real del pipeline.
- **Hecho:** creado `infra/docker-compose.yml` con perfil `core` (Redpanda v25.2.1 + Console v3.1.0, límites 2 CPU/2G). Levantado con `docker compose --profile core up -d`. Verificado: clúster `Healthy: true`, ciclo producir→consumir OK, consola web en `localhost:8080`. GitHub: repo privado sincronizado.
- **Decisiones:** Redpanda Console incluida desde el inicio. Topics internos por `redpanda:29092`, externos por `localhost:9092`.
- **Problemas / pendiente:** ninguno.
- **Siguiente paso:** replay de dataset (OTRF/Mordor) → Redpanda.
- **Archivos tocados:** `infra/docker-compose.yml` (nuevo), `BITACORA.md`.

### 2026-07-23 — F1: primer replay de datos reales a Redpanda
- **Con qué/quién:** Claude (chat), paso a paso.
- **Objetivo:** localizar datasets de seguridad e ingerirlos en el bus de eventos.
- **Hecho:** clonado OTRF Security-Datasets (shallow, 1.2 GB) en `data/`. Explorados `atomic` (por tácticas ATT&CK) y `compound` (apt29 day1/day2, LSASS_campaign_01..07, Log4Shell, GoldenSAML). Elegido para arrancar el atomic `psh_lsass_memory_dump_comsvcs` (T1003.001 / TA0006, metadatos en `SDWIN-201018195009.yaml`, 184 eventos JSON Lines). Creado venv + `confluent-kafka` 2.15.0. Escrito `pipeline/replay_dataset.py` y ejecutado el replay completo (184 ev, 0 omitidos, ~3300 ev/s). Verificada la técnica en los datos.
- **Decisiones:** taxonomía de topics `raw.* / norm.* / det.*`; clave de partición = hostname (orden por máquina, requisito del CEP); timestamp del evento original como timestamp Kafka (habilita *event time* en Flink); cliente `confluent-kafka` (librdkafka) en vez de kafka-python. Añadida regla estricta de autoría + hook `.githooks/commit-msg`.
- **Problemas / pendiente:** Ubuntu `resolute` y Python 3.14 son muy nuevos; hubo que fijar el repo de Docker a `noble`. `confluent-kafka` sí tenía wheel para cp314.
- **Siguiente paso:** Flink en el compose + job consumidor con normalización OCSF.
- **Archivos tocados:** `pipeline/replay_dataset.py` (nuevo), `.githooks/commit-msg` (nuevo), `BITACORA.md`, `AGENTS.md`.

### 2026-07-24 — F1: Flink operativo + prueba de humo CEP superada
- **Con qué/quién:** Claude (chat), paso a paso.
- **Objetivo:** levantar Flink y validar la vía SQL MATCH_RECOGNIZE antes de comprometerla.
- **Hecho:** añadidos flink-jobmanager/taskmanager (2.2.1-java17) al compose (perfil `stream`). Descargado conector Kafka 5.0.0-2.2. SQL Client: CREATE TABLE sobre raw.host.windows (formato raw), verificado COUNT=184, y MATCH_RECOGNIZE emparejando pares A B con event-time de 2020.
- **Decisiones:** API de Flink = **PyFlink + SQL MATCH_RECOGNIZE** (plan B de Java descartado). Se eligió Flink 2.2.x porque el conector Kafka aún no existe para 2.3.
- **Problemas / pendiente:** el CEP no emitía nada por watermark bloqueado (particiones vacías al tener un solo host); resuelto con `table.exec.source.idle-timeout=5s`. El `cp` del jar a /opt/flink/lib es temporal (pendiente de automatizar en compose).
- **Siguiente paso:** persistir el conector vía compose; subconjunto OCSF + normalización (F1.2–F1.3).
- **Archivos tocados:** `infra/docker-compose.yml`, `infra/flink/lib/*.jar`, `BITACORA.md`.


### 2026-07-24 (2) — F1.3: entorno PyFlink + primer mapeador OCSF
- **Con qué/quién:** Claude (chat), paso a paso.
- **Objetivo:** dejar PyFlink operativo y empezar la normalización a OCSF.
- **Hecho:** persistido el jar del conector y el idle-timeout en compose. Verificados class_uid OCSF en schema.ocsf.io y definido subconjunto ampliado (~20 clases) en 3 oleadas. Creado `pipeline/normalize/ocsf_common.py` (esqueleto base, type_uid, extensión tfg, unmapped) y `sysmon.py` con map_sysmon_10 (Process Activity 1007). Test con eventos reales OK: rundll32→lsass, signal_suspicious_access=true, CallTrace con comsvcs.dll preservado.
- **Decisiones:** normalización en PyFlink (opción A). PyFlink no soporta Python 3.14 → entorno aparte `.venv-flink` con Python 3.12 (uv) + OpenJDK 17 en WSL. Señales de detección precalculadas en el mapeador (semilla de explicabilidad).
- **Problemas / pendiente:** cadena de incompatibilidades por versiones nuevas (3.14, uv PATH al activar venv, PyFlink 2.3→2.2.1, falta de java) — todas resueltas. Registro de Windows (Sysmon 12/13/14) pendiente de verificar en OCSF.
- **Siguiente paso:** completar mapeadores oleada 1 + despachador + job de normalización.
- **Archivos tocados:** `infra/docker-compose.yml`, `pipeline/jobs/smoke_pyflink.py`, `pipeline/normalize/{__init__,ocsf_common,sysmon,test_sysmon}.py`, `BITACORA.md`.


### 2026-07-24 (3) — F1.3: normalización OCSF al 100 % de cobertura
- **Con qué/quién:** Claude (chat), paso a paso.
- **Objetivo:** completar la oleada 1 de mapeadores y medir cobertura.
- **Hecho:** `sysmon.py` (1/3/5/7/10/11 + registro 12/13/14), `winsecurity.py` (4688/4689/handles 4656-4663-4658-4690/1102/5156/5158/4624/4625), `registry.py` (despachador) y `coverage.py` (métrica). Cobertura sobre el dataset LSASS: 40,2 % → 80,4 % → **100 %** (184/184, 0 DLQ), 12 tipos OCSF distintos. Verificada la cadena de señales: dump_module (Sysmon 7) → lsass_access (Sysmon 10 + Security 4656/4663) → dump_file (Sysmon 11) → log_cleared (Security 1102).
- **Decisiones:** el registro de Windows (Sysmon 12/13/14) no tiene clase en el OCSF base → se mapea a Process Activity conservando todo en `unmapped`, decisión documentada. Señales `tfg.signal_*` precalculadas en el mapeador. Hashes parseados al formato OCSF (para cruce con IOCs en F4).
- **Problemas / pendiente:** ninguno. Revisar si alguna extensión Windows de OCSF añade clase de registro.
- **Siguiente paso:** job PyFlink de normalización hacia `norm.events`.
- **Archivos tocados:** `pipeline/normalize/{sysmon,winsecurity,registry,coverage}.py`, `BITACORA.md`.

### 2026-07-24 (4) — F1.3: pipeline raw → norm en streaming
- **Con qué/quién:** Claude (chat), paso a paso.
- **Objetivo:** llevar la normalización al streaming real.
- **Hecho:** creados topics `norm.events` (6 part.) y `dlq.normalize`. Escrito `normalize_job.py` (consumidor/productor con DLQ, commit manual de offsets, idle-exit). Ejecutado sobre los 184 eventos: 100 % normalizados, 0 a DLQ — coincide con la medición en batch. Verificado en `norm.events` un evento OCSF completo (rundll32→lsass, 0x1fffff) con `dataset_id` propagado. Limpiados ficheros `:Zone.Identifier` de Windows y añadidos al .gitignore.
- **Decisiones:** la etapa de normalización se implementa como servicio Python con confluent-kafka (opción C), no en PyFlink. Motivo: la lógica de mapeo es idéntica y así avanzamos rápido; Flink entra en F2/F3 para Sigma y CEP, donde su estado y checkpointing sí son imprescindibles. Trade-off consciente: esta etapa no tiene exactly-once de Flink.
- **Problemas / pendiente:** dos entornos virtuales (.venv 3.14 con confluent-kafka / .venv-flink 3.12 con PyFlink) obligan a alternar; valorar unificar en .venv-flink.
- **Siguiente paso:** F1.4 ClickHouse + F1.5 observabilidad.
- **Archivos tocados:** `pipeline/jobs/normalize_job.py`, `.gitignore`, `Memoria/`, `BITACORA.md`.

### 2026-07-24 (5) — F1.4: ClickHouse y persistencia analítica
- **Con qué/quién:** Claude (chat), paso a paso.
- **Objetivo:** persistir los eventos normalizados para hunting y evaluación.
- **Hecho:** ClickHouse en compose con límite de memoria; tabla `tfg.events` con columnas dedicadas + señales + raw JSON. Sink Kafka→ClickHouse por lotes (184 insertados). Scripts de arranque/parada y alias `tfg`. README del repo reescrito. Verificada la kill chain con SQL: carga DLL → acceso LSASS (Sysmon 10 + Security 4656/4663 entrelazados) → volcado a disco → borrado de logs.
- **Decisiones:** esquema híbrido (columnas para lo consultado + `raw` completo). ORDER BY (device_hostname, time). Señales como columnas Bool para consultas triviales.
- **Problemas / pendiente:** (1) ClickHouse solo escuchaba en loopback interno → `<listen_host>0.0.0.0</listen_host>`. (2) clickhouse-connect exige `datetime`, no float, para DateTime64. (3) **BUG IMPORTANTE**: priorizar `UtcTime` desincronizaba Sysmon y Security 16 h, invirtiendo el orden del ataque; corregido usando `TimeCreated` como campo común. Reprocesado todo. Ambos hallazgos anotados en AnotacionesMemoria.md.
- **Siguiente paso:** F1.5 observabilidad o F2 (Sigma). Arrancar memoria en agosto.
- **Archivos tocados:** `infra/docker-compose.yml`, `infra/clickhouse/`, `pipeline/jobs/sink_clickhouse.py`, `pipeline/normalize/ocsf_common.py`, `scripts/`, `README.md`, `AnotacionesMemoria.md`, `BITACORA.md`.


### 2026-07-25 — F1.5: observabilidad y cierre de F1
- **Con qué/quién:** Claude (chat), paso a paso.
- **Objetivo:** completar la observabilidad y cerrar F1.
- **Hecho:** Prometheus + Grafana en compose (perfil `observability`). Reporter Prometheus en Flink (puerto 9249) y endpoint de métricas en ClickHouse (9363). 5 targets `up`, métricas reales verificadas. Datasources y dashboards provisionados por fichero (sin configuración manual): salud del pipeline, panel de seguridad y calidad de datos.
- **Decisiones:** provisioning declarativo de Grafana (reproducible desde cero). Dos datasources: Prometheus para infraestructura, ClickHouse para eventos de seguridad. UIDs fijados para que los dashboards no dependan de IDs autogenerados.
- **Problemas / pendiente:** (1) el reporter solo estaba en el jobmanager, faltaba en el taskmanager. (2) Docker crea como root las carpetas montadas que no existen → `chown` necesario. (3) Confusión entre `provisioning/dashboards/` (config) y `dashboards/` (los JSON). (4) El plugin de ClickHouse no admite `UNION ALL` en un panel → resuelto con `arrayJoin`.
- **Siguiente paso:** arrancar la memoria; luego F2 (Sigma).
- **Archivos tocados:** `infra/docker-compose.yml`, `infra/prometheus/`, `infra/grafana/`, `infra/clickhouse/config.d/memory.xml`, `BITACORA.md`.

### 2026-07-25 (2) — Arranque de la memoria
- **Con qué/quién:** Claude (chat).
- **Objetivo:** montar el proyecto LaTeX y redactar los capítulos ya posibles.
- **Hecho:** instalado TeX Live; plantilla oficial reorganizada en `Memoria/`; Makefile y .gitignore de LaTeX. Redactados resumen, abstract, glosario, introducción, estado del arte, desarrollo (hasta F1) y aspectos éticos; ref.bib inicial. Compila en 54 páginas sin errores ni referencias rotas.
- **Decisiones:** se sustituye `minted` por `listings` (latexminted es incompatible con Python 3.14 y habría fallado al insertar el primer bloque de código). Se mantiene la estructura de capítulos oficial de la UPM, mapeando las fases del roadmap como secciones de `desarrollo.tex`.
- **Problemas / pendiente:** portada sin rellenar; falta figura de arquitectura; anexoA vacío; estado del arte necesita referencias de la revisión de agosto.
- **Siguiente paso:** revisión bibliográfica de agosto.
- **Archivos tocados:** `Memoria/` (completa), `.gitignore`, `BITACORA.md`.


### 2026-07-25 (3) — F2: pipeline Sigma→OCSF propia y primera detección
- **Con qué/quién:** Claude (chat).
- **Objetivo:** montar la capa de detección con reglas Sigma.
- **Hecho:** instalado el ecosistema pySigma y clonadas 3.142 reglas. Analizada la pipeline oficial `pySigma-pipeline-ocsf` y detectadas 3 desviaciones respecto al esquema del proyecto. Escrita pipeline propia (9 categorías). Validación de extremo a extremo: regla oficial → SQL → ClickHouse → 1 detección correcta (rundll32→lsass, 0x1fffff), con exclusión correcta del caso 0x1410.
- **Decisiones:** se escribe pipeline propia en lugar de extender la oficial, porque las condiciones `add_condition` se acumulan con AND y los `type_uid` divergentes se anularían entre sí. Correcciones aplicadas: (1) `SourceImage` → `actor.process` y no `parent_process` (en ProcessAccess el origen es el actor, no el padre); (2) `image_load` → clase Module Activity 1005 y no Process Activity 1007/Other; (3) `process_access` → actividad Open (3) y no Other (99). Campos sin equivalente OCSF dirigidos a `unmapped`, conforme al modelo del proyecto.
- **Problemas / pendiente:** `rule_condition_linking` no existe en pySigma 1.4.0 (bloques de registro separados por categoría). El backend de ClickHouse está en estado *testing*.
- **Siguiente paso:** evaluador de reglas en streaming.
- **Archivos tocados:** `detection/pipelines/ocsf-tfg.yml` (nuevo), `BITACORA.md`.


### 2026-07-26 — F2: evaluador de reglas Sigma en memoria
- **Con qué/quién:** Claude (chat).
- **Objetivo:** evaluar reglas Sigma sobre eventos OCSF sin generar consultas intermedias.
- **Hecho:** medida la frecuencia de modificadores en el repositorio (contains 3.362, endswith 2.494, all 854, startswith 431, re 155 → 98% con cinco). Escritos `loader.py` (carga + pipeline + extracción de metadatos ATT&CK) y `evaluator.py` (acceso a campos anidados, comparación de valores Sigma, recorrido del árbol de condiciones). Validado: 2.093 reglas, 10 alertas correctas, 0 falsos positivos. Optimización 73× medida.
- **Decisiones:** evaluación directa sobre el evento en memoria (no generación de consultas), imprescindible para streaming. Alcance delimitado a los modificadores que cubren el 98% de los usos reales, con métrica que lo justifica. Los campos coincidentes se devuelven con la alerta como semilla de la explicabilidad del Pilar C.
- **Problemas / pendiente:** dos incompatibilidades con pySigma 1.4.0: `SigmaRegularExpression.regexp` no es cadena plana (requiere `str()`), y los comodines son `SpecialChars.WILDCARD_MULTI/SINGLE`, no clases con nombre. Ambas resueltas.
- **Siguiente paso:** job de streaming hacia `det.alerts`.
- **Archivos tocados:** `detection/{loader,evaluator}.py` (nuevos), `BITACORA.md`.


### 2026-07-27 — F2: detección en streaming y salto a volumen realista
- **Con qué/quién:** Claude (chat).
- **Objetivo:** poner la detección en el pipeline y validarla con datos serios.
- **Hecho:** `pipeline/jobs/detect_job.py` consumiendo `norm.events` y publicando en `det.alerts`; consumidor por grupo (permite paralelizar por partición). Verificadas 10 alertas idénticas a la prueba en memoria; alerta de ejemplo con el comando literal del atacante en `matched_fields`. Cargado apt29 day1 (196.081 eventos, 368 MB): replay a 3.044 ev/s, normalización 99,4%. Nuevos mapeadores: PowerShell (Script Activity 1009, 10.766 eventos), Sysmon 2/8/9/18/23, Security 4672/4673/4703/4634/4627/4670/4945/5447/5154/5145.
- **Decisiones:** cobertura cerrada en 99,4%; los 1.252 eventos restantes son cola larga (<100 apariciones cada tipo) con rendimiento decreciente claro. Nuevas señales precalculadas: timestomp, remote_thread, raw_disk_access, pipe_name, special_privileges, ps_suspicious, ps_encoded.
- **Problemas / pendiente:** rendimiento de detección ~140 ev/s con 2.093 reglas → ~25 min para apt29. Vía de mejora identificada: paralelizar instancias del job por partición (el consumidor ya está preparado).
- **Siguiente paso:** analizar alertas de apt29; matriz de cobertura ATT&CK.
- **Archivos tocados:** `pipeline/jobs/detect_job.py` (nuevo), `pipeline/normalize/powershell.py` (nuevo), `pipeline/normalize/{sysmon,winsecurity,registry}.py`, `BITACORA.md`.
- **Resultados apt29 day1:** 741 alertas sobre 195.197 eventos (0,39%), 0 a DLQ.
  **4 hosts** (SCRANTON 606, NASHUA 117, NEWYORK 16, UTICA 2) → desbloquea el patrón de
  movimiento lateral. **33 técnicas ATT&CK** distintas, incluidas T1003.001, T1547.001
  (persistencia), T1048.003 (exfiltración). CobaltStrike detectado (129 alertas).
  Regla dominante: "Binary Or Script Dropper Via PowerShell" con 292 (39% del total)
  → candidata a análisis de falsos positivos y caso de uso claro para la agrupación del Pilar A.
  **Línea base de reducción de alertas: 741.**
  Rendimiento: 78 ev/s con 2.093 reglas (~163.000 evaluaciones/s), 42 min para el dataset.


  ### 2026-07-27 (2) — F2: persistencia de alertas y primeros análisis
- **Con qué/quién:** Claude (chat).
- **Objetivo:** volcar las alertas a ClickHouse y analizar los resultados de apt29.
- **Hecho:** tabla `tfg.alerts` (técnicas como Array, ORDER BY host+time+regla) y sink `sink_alerts.py`; 771 alertas persistidas. Investigada la regla dominante: las 292 alertas de "Dropper Via PowerShell" son **una sola acción** (PowerShell descomprimiendo SysinternalsSuite en 8 min, un fichero por alerta) → detección legítima con granularidad inadecuada; caso de uso perfecto para el Pilar A. **Medida la línea base de reducción de alertas: 741 → 87 (88,3 %)** con agrupación ingenua (regla+host+ventana 10 min).
- **Decisiones:** corregida la clasificación de etiquetas ATT&CK en `rule_summary()`: el repositorio de Sigma mezcla bajo `attack.` técnicas (tNNNN), software (sNNNN), grupos (gNNNN) y nombres de táctica no estándar de la comunidad (`defense-impairment`, `stealth`). Se separan en `techniques`, `tactics`, `software` y `other_tags` validando contra la lista oficial de tácticas.
- **Problemas / pendiente:** (1) reprocesar las alertas con la clasificación corregida (42 min de detección). (2) **Verificar `T1685` en attack.mitre.org** antes de citarlo: aparece en reglas de evasión defensiva y no encaja con lo esperado.
- **Siguiente paso:** matriz de cobertura ATT&CK; después Pilar A (CEP).
- **Archivos tocados:** `infra/clickhouse/init/02_alerts.sql`, `pipeline/jobs/sink_alerts.py` (nuevos), `detection/loader.py`, `BITACORA.md`.


### 2026-07-27 (3) — F2.2: ML-1, detector de anomalías
- **Con qué/quién:** Claude (chat).
- **Objetivo:** primer componente de aprendizaje automático del sistema.
- **Hecho:** cargador masivo `load_atomics.py` (108/155 datasets; los 47 restantes son capturas de red, no host). Total: 1,22 M eventos únicos de 105 datasets. Extractor de características por ventana y entrenamiento comparando dos estrategias. **Resultado: AUC-ROC 0,979 / AUC-PR 0,981** con entrenamiento solo sobre ventanas limpias; las 5 ventanas más anómalas coinciden con las de mayor número de alertas Sigma, sin que el modelo las haya visto.
- **Decisiones:** nivel de agregación = ventana de host (5 min), por su encaje con el problema multi-etapa; 420 ventanas frente a las 60 iniciales gracias a la carga de atómicos. Entrenamiento no supervisado excluyendo apt29 day1, que se reserva para evaluación con las alertas Sigma como referencia externa. **Menos datos pero limpios superan a más datos contaminados** (0,979 vs 0,933).
- **Problemas / pendiente:** (1) solo 28 ventanas de evaluación → incertidumbre alta en la métrica. (2) Posible circularidad: las señales `signal_*` participan tanto en las características como en la definición de "ventana limpia"; comprobar robustez sin ellas. (3) El sink no es idempotente → duplicados; resuelto con tabla `events_dedup`, pendiente pasar a ReplacingMergeTree. (4) IPv6 en apt29 obligó a cambiar `dst_ip` de IPv4 a IPv6.
- **Siguiente paso:** ablación sin señales; MLflow; laboratorio de emulación.
- **Archivos tocados:** `pipeline/load_atomics.py`, `pipeline/jobs/sink_alerts.py`, `ml/anomaly/{features,explore,train}.py`, `infra/clickhouse/init/02_alerts.sql`, `BITACORA.md`.

### 2026-07-27 (4) — ML-1: prueba de robustez y hallazgo metodológico
- **Con qué/quién:** Claude (chat).
- **Objetivo:** comprobar si el detector depende de características circulares.
- **Hecho:** ablación excluyendo las 8 características que participan en la definición de "ventana limpia" (señales `signal_*`, inyecciones, severidad). Resultados sobre apt29 day1: A (29 feats, limpias) 0,979 · C (21 feats, sin circulares) **1,0** · D (todo, sin circulares) 0,923 · **E (control, solo `n_eventos`) 0,941**.
- **Decisiones:** **circularidad descartada** — quitar las señales no empeora, mejora. Pero el control E revela que la capacidad discriminante procede mayoritariamente del **volumen de eventos**: las ventanas con alerta tienen mediana de 6.302 eventos frente a 785 las benignas (8×), con solapamiento mínimo (874–2.402). El AUC de 1,0 es indicio de tarea trivialmente separable, no de modelo excelente.
- **Problemas / pendiente:** la separabilidad es probablemente un **artefacto del dataset** (el ataque se ejecuta en ráfagas de actividad intensa), no una propiedad generalizable. **Refuerza la necesidad del laboratorio de emulación**: hacen falta horas de actividad benigna con volumen comparable al del ataque para una validación creíble. Pendiente: características normalizadas por volumen; variante supervisada con SMOTE para comparar (16 positivos vs 404 negativos).
- **Siguiente paso:** laboratorio de emulación (sesión larga); MLflow; ML-1 supervisado con SMOTE.
- **Archivos tocados:** `ml/anomaly/train.py`, `BITACORA.md`.

### 2026-07-27 (4) — ML-1: evaluación con controles y ablaciones
- **Con qué/quién:** Claude (chat).
- **Objetivo:** determinar si el detector aprende algo más que el volumen de actividad.
- **Hecho:** ampliadas las características a 42, separadas en absolutas (26) y relativas (16, proporciones independientes del volumen por construcción). Ejecutados siete experimentos sobre apt29 day1:
  | Estrategia | Feats | AUC-ROC |
  |---|---|---|
  | A: limpias, todas | 42 | 0,995 |
  | C: limpias, sin circulares | 34 | 0,995 |
  | E: control, solo `n_eventos` | 1 | 0,941 |
  | F: limpias, solo ratios | 16 | 0,867 |
  | B: contaminado, todas | 42 | 0,913 |
  | D: contaminado, sin circulares | 34 | 0,851 |
  | G: contaminado, solo ratios | 16 | 0,533 |
- **Decisiones y hallazgos:**
  1. **Circularidad descartada:** excluir las señales que definen "ventana limpia" no degrada el resultado (0,995 en ambos casos).
  2. **Volumen y perfil son complementarios:** el control de volumen alcanza 0,941 y los ratios 0,867 de forma independiente; combinados llegan a 0,995. Esto justifica el enfoque multivariante frente a una regla de umbral simple.
  3. **La pureza del entrenamiento es crítica:** con las mismas 16 características relativas, entrenar con datos limpios da 0,867 y con datos contaminados 0,533 (azar).
  4. Se establece el **control de volumen (0,941) como línea base permanente** para la evaluación de F7.
- **Problemas / pendiente:** solo 28 ventanas de evaluación → incertidumbre alta. La separabilidad por volumen es en parte artefacto de los datasets (el ataque se ejecuta en ráfagas, sin actividad de fondo sostenida). **Motiva el laboratorio de emulación** como requisito para una validación creíble.
- **Siguiente paso:** MLflow; ML-1 supervisado con SMOTE (16 positivos vs 404 negativos); laboratorio de emulación.
- **Archivos tocados:** `ml/anomaly/{features,train}.py`, `BITACORA.md`.

### 2026-07-28 — F2: cobertura ATT&CK y experimentos en MLflow
- **Con qué/quién:** Claude (chat).
- **Objetivo:** cerrar F2 con la matriz de cobertura y el registro reproducible de ML-1.
- **Hecho:**
  1. **Matriz de cobertura ATT&CK** (`detection/coverage_matrix.py`): genera dos capas en formato Navigator — potencial (300 técnicas, 177 subtécnicas, sobre 2.301 reglas) y observada (34 técnicas). Tasa de activación 11,3 %: hay 266 técnicas con detección disponible que ningún dataset ha ejercitado, lo que **motiva el laboratorio de emulación**. 238 reglas (10 %) carecen de etiqueta ATT&CK.
  2. **MLflow** desplegado y 10 experimentos registrados:
  | Enfoque | AUC-ROC | AUC-PR | F1 |
  |---|---|---|---|
  | IF limpias, todas | 0,995 | 0,996 | — |
  | IF limpias, sin circulares | 0,995 | 0,996 | — |
  | Control solo volumen | 0,941 | 0,920 | — |
  | RF sin SMOTE, sin circulares | 0,923 | 0,882 | 0,750 |
  | RF + SMOTE, solo ratios | 0,913 | 0,869 | 0,698 |
  | IF contaminado, todas | 0,913 | 0,919 | — |
  | IF limpias, solo ratios | 0,867 | 0,806 | — |
  | RF + SMOTE, sin circulares | 0,864 | 0,829 | 0,698 |
  | RF sin SMOTE, solo ratios | 0,854 | 0,798 | 0,732 |
  | IF contaminado, solo ratios | 0,533 | 0,646 | — |
- **Hallazgos:**
  1. **SMOTE ayuda con pocas características y estorba con muchas:** solo ratios 0,854 → 0,913; sin circulares 0,923 → 0,864. Coherente con la interpolación de SMOTE en espacios de alta dimensión.
  2. **El no supervisado supera al supervisado** (0,995 vs 0,923): el supervisado aprende de etiquetas heurísticas, el no supervisado de la distribución real de lo normal.
  3. `stealth` **sí es táctica** en ATT&CK v19 (renombra a `defense-evasion`); corregida la lista en `loader.py`.
- **Problemas / pendiente:** en el conjunto supervisado la clase "ataque" es **mayoritaria** (260 vs 132), al contrario que en un escenario real; SMOTE sobremuestrea la clase equivocada respecto a producción. Limitación propia de los datasets de laboratorio, a documentar.
- **Siguiente paso:** F3, Pilar A (CEP).
- **Archivos tocados:** `detection/coverage_matrix.py`, `ml/anomaly/train_mlflow.py` (nuevos), `detection/loader.py`, `infra/docker-compose.yml`, `BITACORA.md`.


### 2026-07-30 — Migración a VirtualBox y primera captura del laboratorio de emulación
- **Con qué/quién:** Claude (chat), paso a paso.
- **Objetivo:** completar la migración del laboratorio de Hyper-V a VirtualBox (decidida el día anterior por problemas de portapapeles/transferencia de ficheros) y generar el primer dataset etiquetado de telemetría benigna/maliciosa con Atomic Red Team.
- **Hecho:**
  - VM nueva en VirtualBox (Windows 11 Pro, EFI) con Guest Additions, portapapeles bidireccional y carpeta compartida `\\VBOXSVR\Shared` — resuelve de raíz la fricción de ayer.
  - Reinstalados Sysmon (config SwiftOnSecurity) y Atomic Red Team (`Invoke-AtomicRedTeam` 2.1.0); corregida la persistencia de la política de ejecución (`Set-ExecutionPolicy Bypass -Scope LocalMachine`, que ayer solo se aplicaba a la sesión).
  - Rediseñado el mecanismo de captura: `capture-manifest.ps1` (ejecuta atómico + registra ventana temporal en `manifest.csv`, sin *pattern-matching* de texto en vivo) + `export-events-clean.ps1` (Sysmon 1/3/7/8/10/11/12/13/22 + Security 4688 + PowerShell 4104) + `label_dataset.py` (etiquetado offline por *join* de ventana, tolerancia 1 s).
  - Primera tanda capturada: **T1547.001** (19/20 subtests, excluido el 9 "SystemBC"), **T1070** (2/2), **T1055** (3 intentados: 3/5/6, los tres bloqueados por Windows Defender al detectar los binarios de inyección), **T1003.001** (comsvcs.dll completado sin restricción; ProcDump ×2 con acceso a LSASS denegado — mismo bloqueo de protección de LSA que Mimikatz el día anterior).
  - Corregida la auditoría avanzada de creación de procesos: `auditpol` en español necesita el nombre en español o el GUID (`{0CCE922B-...}`), más `SCENoApplyLegacyAuditPolicy=1` para que la directiva avanzada no quede anulada por la heredada.
  - **Diagnosticadas y corregidas dos fuentes de contaminación** en el primer dataset etiquetado (4.855 eventos): (1) `EventID 4103` (PowerShell Module Logging con comodín `"*"`) resultó ser ~59 % de todo el dataset y casi puro ruido interno (`Set-StrictMode` del propio framework), contaminando ambas clases por igual — corregido desactivando `ModuleLogging` y retirando 4103 del export, quedándose solo con 4104 (script block logging, el que sí captura contenido real). (2) `whoami.exe`/`HOSTNAME.EXE` (llamadas de contexto internas de `Invoke-AtomicTest`) suponían el 62 % de las muestras "maliciosas" a nivel de proceso — corregido con filtro explícito en `label_dataset.py`. Verificado con datos reales: tras ambos filtros, las muestras maliciosas pasan de 1.052 (contaminadas, una sola ventana dominando el 78 %) a 147 (limpias y bien repartidas entre técnicas).
  - Incidente: la VM se congeló tras ~90 min desatendida (pantalla en negro sin respuesta, requirió `Reset`). Causa probable: suspensión de pantalla/equipo de Windows. `manifest.csv` y el dataset previo sobrevivieron intactos; solo se perdió `telemetry_clean.json` (regenerado sin problema) y el generador benigno en curso.
  - Construido `run-lab.ps1`: orquesta benigno → export → etiquetado → resumen → copia de seguridad con sello temporal en la carpeta compartida, con comprobaciones previas (admin, ficheros, Sysmon, Python/pandas) y corrección de raíz del cuelgue (desactiva suspensión de pantalla/equipo e hibernación; amplía el tamaño máximo de los logs de eventos para no perder las ventanas de esta mañana durante una sesión larga).
- **Decisiones:** confirmado el mecanismo de captura por ventana + etiquetado offline como método definitivo (frente al *pattern-matching* en vivo del primer intento en Hyper-V). Se mantiene el descarte de herramientas de malware real (Mimikatz, SystemBC, NanoDump) pese al aislamiento del laboratorio; los bloqueos de Defender/protección de LSA se tratan como resultado documentable ("técnica intentada, prevenida por control"), no como fallos a forzar.
- **Problemas / pendiente:** dataset final (con línea base benigna sostenida de 2h) generándose vía `run-lab.ps1 -BenignMinutes 120` al cierre de esta sesión — pendiente de revisar el resumen. T1055 se queda sin ninguna muestra "exitosa" (las 3 intentadas fueron bloqueadas); valorar en el futuro variantes que no disparen AV. Pendiente ampliar cobertura de T1003.001 con una variante que documente el bloqueo de LSA sin depender de herramientas de volcado reales. Falta capturar el **EventID 1116 de Defender** si se quiere una señal explícita de "técnica prevenida por control".
- **Siguiente paso:** revisar el dataset final del laboratorio (`dataset_etiquetado.csv`); decidir cómo integrarlo en la evaluación de ML-1 (aporta volumen benigno sostenido, relevante para el hallazgo de "volumen como artefacto" del 27-07); arrancar F3 — diseño de patrones CEP (P1-P5).
- **Archivos tocados:** `C:\Lab\{capture-manifest.ps1, export-events-clean.ps1, label_dataset.py, run-lab.ps1, manifest.csv, telemetry_clean.json, dataset_etiquetado.csv}`, VM VirtualBox nueva (config + Guest Additions + carpeta compartida), registro de Windows (auditoría, ModuleLogging, energía).

- **Cierre del dataset (30-07, tarde):** ejecutado `run-lab.ps1 -BenignMinutes 180` sin errores (comprobaciones previas, energía, logs ampliados, todo en verde). Dataset final: 14.895 eventos (14.765 benigno / 130 malicioso), 4 técnicas (T1547.001=86, T1003.001=26, T1055=10, T1070=8). Detectada y corregida una tercera fuente de contaminación tras revisión del fichero real: `svchost.exe` escribiendo telemetría de compatibilidad de aplicaciones (`InventoryApplicationFile`) durante las ventanas de ataque — 16 filas, ya filtradas en `label_dataset.py`. Verificada diversidad real: T1547.001 con 19 subtests distintos y 48 líneas de comando distintas. Documentado como limitación conocida: pico de 5.528 eventos benignos en la ventana 10:30-11:00 por instalación real de Windows Update en segundo plano — ruido de sistema legítimo, no atribuible al generador de actividad simulada, relevante para el análisis de "volumen como artefacto" ya identificado en ML-1.

### 2026-07-30 (2) — Armonización de plan y memoria + arranque de F3.1
- **Con qué/quién:** Claude Code.
- **Objetivo:** dejar `ROADMAP.md` y `BITACORA.md` fieles al estado real antes de empezar F3, y fijar el punto de partida del Pilar A.
- **Hecho:**
  - **Roadmap (rev. 3).** Marcado F2 como cerrada con sus resultados reales; §1 actualizado (cobertura 99,4 % sobre apt29 day1 junto al 100 % del dataset de referencia); eliminada F2 de la tabla "lo que falta"; F2.1/F2.2/F2.3 con los `[x]` que correspondían.
  - **Pendientes de F2 reubicados explícitamente** en lugar de darlos por hechos: validación cruzada evaluador-vs-SQL → F7; autoencoder y modelo secuencial de ML-1 → F3.3/F7 (🟢); publicación en `det.anomalies` → F3.3, que es donde se consume; integración del dataset del laboratorio en ML-1 (necesita una ruta CSV → OCSF que hoy no existe).
  - **Corregido el esquema de alerta del roadmap**, que llevaba desde F2.1 sin actualizarse y no coincide con lo que emite `build_alert()`. Diferencias que importan para el CEP: `attack.technique_ids[]` y `attack.tactic_ids[]` son **arrays**, no escalares; las tácticas van con **nombre** (`execution`, `defense-evasion`) y **no** con identificador `TAxxxx`; el usuario es `actor.user_name` (plano), no `actor.user.name`; `time` es epoch en milisegundos. Un patrón `MATCH_RECOGNIZE` escrito contra el esquema antiguo habría casado cero filas sin dar error.
  - **Bitácora §2:** actualizada la fila "Uso de ML", que seguía diciendo "solo inferencia, nada de entrenar" y contradecía la revisión del 26-07 del roadmap (ML con entidad propia en cuatro componentes, modelos pequeños entrenados en local). Anotada la regla de contención §2.5 como salvaguarda.
  - **Bitácora:** fusionada la entrada duplicada del 30-07 (dos versiones del mismo día sobre la migración a VirtualBox), preservando el detalle único de la corta (EventID 1116 de Defender como señal explícita de "técnica prevenida"). Actualizados §4 (estado) y §5 (estructura de repos, que seguía describiendo la bitácora dentro del repo de código pese a la separación del 24-07).
  - **Detectada deuda de reproducibilidad del laboratorio:** los scripts versionados en `emulation/` son la versión **previa** a las tres correcciones de contaminación (`export-events-clean.ps1` sigue exportando el 4103; `label_dataset.py` no lleva los filtros de `whoami.exe`/`HOSTNAME.EXE` ni de `InventoryApplicationFile`), y `run-lab.ps1` solo existe dentro de la VM (`C:\Lab`). El dataset final de 14.895 eventos **no es reproducible desde el repo** hasta que se copien.
  - **Inventario del material de F3.1:** los logs de Zeek ya vienen dados en el dataset OTRF (`day1/zeek/combined_zeek.log` y por host, ídem day2) — no hace falta procesar pcaps ni ejecutar Zeek; day2 sigue sin extraer (43 MB comprimidos); el plan de emulación es un único `apt29.xlsx`, no YAML, así que la verdad conocida hay que parsearla.
- **Decisiones:**
  1. **F2 se cierra con pendientes nombrados y reubicados**, no silenciados. Un pendiente movido de fase y anotado es plan; un pendiente olvidado es deuda.
  2. **Los `WITHIN` de los patrones CEP se derivan de la verdad conocida de apt29**, no se fijan a ojo. Es lo que convierte `docs/scenarios/apt29-day1.md` en prerrequisito de F3.2 y no en documentación decorativa.
  3. **Fuente de las etapas del CEP: decisión abierta, se cierra con datos.** Correlacionar solo sobre `det.alerts` es más semántico, pero deja etapas ciegas (si ninguna regla Sigma etiqueta la escritura del `.dmp` o la conexión saliente, esa etapa no existe como alerta y el patrón nunca completa). Propuesta a validar: híbrido, alertas Sigma como etapas ancla + flujo derivado de `norm.events` filtrado por las señales `tfg.signal_*` ya precalculadas en los mapeadores para las etapas de refuerzo. Se decide tras el inventario, no antes.
  4. **Paso 0 de F3.1: inventario de materia prima.** Antes de escribir un solo `MATCH_RECOGNIZE`, comprobar qué `dataset_id` hay realmente en `tfg.alerts`, cuántas alertas por técnica ancla y qué claves trae de verdad `matched_fields`. En particular, si las 7 variantes de LSASS_campaign están normalizadas y detectadas: sin sus alertas, el DoD 2 de F3 (P1 generaliza a las 7) no se puede ni medir.
- **Problemas / pendiente:** la deuda de reproducibilidad del laboratorio requiere arrancar la VM para copiar `run-lab.ps1`, `export-events-clean.ps1` y `label_dataset.py` a `\\VBOXSVR\Shared` y de ahí a `emulation/`. No se puede resolver desde WSL.
- **Siguiente paso:** F3.1 — levantar servicios, inventario sobre `tfg.alerts`, y con eso decidir si P1 se ancla solo en alertas o en el híbrido con señales.
- **Archivos tocados:** `docs/ROADMAP.md` (rev. 3), `BITACORA.md` (§2, §4, §5 y diario).
### 2026-07-30 (3) — F3.1: corpus reproducible, verdad conocida de apt29 y ancla de P1
- **Con qué/quién:** Claude Code.
- **Objetivo:** arrancar el Pilar A: dejar el pipeline en un estado reproducible, reconstruir la cadena real de apt29 day1 y decidir con datos el diseño de P1.
- **Hecho:**
  - **Inventario de partida.** Solo había dos datasets detectados (apt29 day1 y el atómico de comsvcs): las 7 variantes de LSASS_campaign, que son la prueba de generalización del DoD 2 de F3, no estaban cargadas. Confirmado además que las 771 alertas que figuraban eran 741 + 30, sin duplicados.
  - **Diagnosticado un fallo de fondo del pipeline.** Los grupos de consumo solo tenían offset comprometido en **una partición** de cada topic (`normalizer-v1` en la 0 de `raw.host.windows`, `detector-v1` en la 3 de `norm.events`). Como los jobs arrancan sin `--from-beginning`, el `auto.offset.reset=latest` coloca al consumidor al final de las particiones sin offset, que por tanto nunca se leen ni se commitean: quedan enganchadas para siempre. Consecuencia: `norm.events` había acumulado 2,7 M mensajes de pasadas superpuestas y parte de los datos no se había procesado nunca.
  - **`scripts/load_f3_corpus.sh`** (nuevo): recrea los cinco topics con el contrato de particiones del roadmap, reproduce un corpus **fijo** (apt29 day1 + atómico comsvcs + las 7 campañas LSASS = 550.494 eventos) y lo procesa con grupos de consumo nuevos. Deja el estado de partida de la fase documentado y repetible con un comando.
  - **Corpus cargado y verificado:** 550.494 eventos, cobertura de normalización 96,4 %, 1.199 alertas sobre 9 datasets.
  - **DLQ analizado:** de los 20.093 rechazos, ~60 % son PowerShell 4105/4106 (marcadores de inicio/fin de script block, sin contenido). **Ni un solo Sysmon 10 ni 11 en el DLQ**, así que el acceso a LSASS y la escritura del volcado se normalizan bien. Identificados 4 tipos que sí conviene mapear por su relación con F3: Sysmon 22 (DNS, C2 para P2), Sysmon 17 (PipeCreated — apt29 usa Cobalt Strike, que se apoya en named pipes; llamativo que el 18 sí esté mapeado), Sysmon 26 (FileDeleteDetected, etapa D de P1) y Security 5379.
  - **`docs/scenarios/apt29-day1.md`** (nuevo): la verdad conocida de la secuencia, extraída de `apt29.xlsx` (28 pasos en 10 etapas, con host y usuario), traducida a ATT&CK actual, con el mapeo a los patrones P1-P4 y las ventanas temporales medidas sobre las alertas reales.
- **Decisiones y hallazgos:**
  1. **El ancla de P1 no puede ser `T1003.001`.** Medido sobre las 7 variantes: `T1003.001` exacto cubre **6 de 7**; la familia `T1003.*` y la táctica `credential-access` cubren **7 de 7**. La que falla es `LSASS_campaign_01`, **Mimikatz `logonpasswords`**, la variante más emblemática: ninguna regla la etiqueta como T1003.001 porque Meterpreter ejecuta Mimikatz dentro de su propio proceso y no hay un proceso externo abriendo un manejador contra `lsass.exe`. **Es el riesgo R6 del roadmap materializado y medido**, y justifica anclar en la familia y no en la subtécnica.
  2. **El precursor de P1 no puede excluirse por técnica.** En apt29 el mejor precursor es el *drop* de la herramienta de volcado (`Cred Dump Tools Dropped Files`, nivel high), que viene etiquetado con `T1003.001-005`. La condición natural `A.technique <> 'T1003.001'` eliminaría justo la mejor evidencia. La separación entre etapas debe hacerse por clase de evento de origen o por las claves de `matched_fields`.
  3. **`WITHIN` de P1 = 10 minutos**, el doble del núcleo observado (volcado de herramienta → acceso a LSASS = 4 min 47 s). Documentada la limitación: la campaña entera dura 26 min, así que cualquier ventana de 20-30 min abarcaría el día completo y el criterio temporal dejaría de discriminar. Es un artefacto de las evaluaciones de MITRE (ejercicios comprimidos frente a permanencias reales de semanas): las ventanas valen para reproducir estos resultados, no como valores operativos, y en F7 hay que medir la sensibilidad a ese parámetro.
  4. **P1 se implementa solo sobre `det.alerts`**, decisión tomada con datos: las etapas de ancla y de volcado a disco ya existen como alertas Sigma en los dos datasets. El híbrido con las señales `tfg.signal_*` queda reservado para P2 (conexión saliente) y P4.
  5. **`matched_fields` usa rutas OCSF, no nombres de campo Sigma.** Las claves reales útiles son `file.path`, `unmapped.GrantedAccess` (0x1fffff), `unmapped.CallTrace` (comsvcs.dll) y `process.cmd_line`.
  6. **La clave de partición por `hostname` anula el paralelismo del detector** con estos datasets: una sola partición concentró el 66 % de los eventos porque las 7 campañas comparten host. Es un compromiso real —el orden por máquina es obligatorio para el CEP— y tiene su sitio en el apartado de rendimiento de F7. En un entorno con cientos de hosts el reparto sería uniforme; en laboratorio, no.
  7. **Los identificadores del plan de emulación son de ATT&CK v5-v6 y varios están obsoletos** (`T1086`→`T1059.001`, `T1060`→`T1547.001`, `T1050`→`T1543.003`, `T1107`→`T1070.004`, `T1088`→`T1548.002`, `T1002`/`T1022`→`T1560`). Sin traducirlos, el cruce plan ↔ alertas no cuadra y parecen fallos de detección que no lo son.
  8. **El orden real de apt29 no coincide con el P3 del roadmap**: es escalada (3.B) → descubrimiento (4.x) → persistencia (5.x), no descubrimiento → privilegios → persistencia. El patrón tendrá que admitir ambos órdenes o ceñirse al observado y justificarlo.
- **Problemas / pendiente:**
  - **Duplicados en `tfg.alerts`:** apt29 da 752 filas en vez de 741, con 140 repetidas (grupos de hasta 5 copias). Causa: la detección en 3 instancias paralelas commitea cada 5.000 eventos, y al salir las instancias que agotaron sus particiones por `--idle-exit`, la superviviente reanudó desde el último commit y reprocesó. **Invalida cualquier cifra que vaya a la memoria, incluida la métrica estrella de reducción de alertas.** Solución acordada, ya pendiente desde el 27-07: pasar `tfg.alerts` a `ReplacingMergeTree` con clave de deduplicación —arregla el problema de raíz en vez de prohibir el paralelismo—. **Es lo primero de la próxima sesión.**
  - Efecto secundario del `--idle-exit` en instancias paralelas: las rápidas se suicidan en lugar de esperar un rebalanceo que les dé trabajo. Subirlo o quitarlo en ese modo.
  - `T1685.001` vuelve a aparecer en las alertas; sigue pendiente verificarlo en attack.mitre.org (anotado ya el 27-07).
  - apt29 **day2** sigue sin cargar (1,7 GB ya extraídos en `data/samples/apt29/`, 4,4× day1). Se añade de forma deliberada cuando P1 esté escrito.
- **Siguiente paso:** `ReplacingMergeTree` y re-volcado (las 1.199 alertas siguen en el topic, no hay que re-detectar); después, escribir P1 en `MATCH_RECOGNIZE` con ancla `T1003.*`, `WITHIN` de 10 min y las claves OCSF reales de `matched_fields`.
- **Archivos tocados:** `scripts/load_f3_corpus.sh` (nuevo), `docs/scenarios/apt29-day1.md` (nuevo), `docs/ROADMAP.md`.
### 2026-07-31 — F3: deduplicación por identidad y P1 resuelto en batch
- **Con qué/quién:** Claude Code.
- **Objetivo:** dejar las cifras de alertas fiables y responder si P1 detecta las 7 variantes de LSASS_campaign, sin tocar Flink todavía.
- **Hecho:**
  - **Identidad determinista de la alerta.** `alert_id = sha1(event_hash | rule_id)` con `event_hash = sha1(evento normalizado publicado)`, en sustitución del `uuid4` aleatorio. `event_hash` se persiste además como columna propia. `tfg.alerts` pasa a `ReplacingMergeTree(detected_at)` con `ORDER BY (device_hostname, time, alert_id)`.
  - **Por qué así y no con una clave de deduplicación:** el esquema anterior no guardaba ningún identificador del evento de origen (`src_event_id` es el EventID de Windows, 4688 y compañía, que no identifica nada). Dos alertas duplicadas por reprocesado y dos alertas legítimas de eventos distintos del mismo milisegundo eran **idénticas en todos los campos persistidos**: ningún `ORDER BY` podía separarlas. Medido el 30-07: la clave estricta dejaba 612 filas frente a 741 alertas reales, es decir, habría colapsado ~129 alertas legítimas. La solución no era adivinar la identidad, era darla.
  - **Re-detección completa** del corpus (530.401 eventos, 2.093 reglas, 182 ev/s, 48 min, 0 a DLQ): 1.184 alertas producidas, **1.168 filas persistidas, 0 duplicados** (`filas = ids_unicos` en los 9 datasets).
  - **P1 implementado en batch** como vista `tfg.p1_campanas` (`detection/patterns/p1_credential_theft.sql`) más su batería de métricas (`p1_metrics.sql`). Es el **oráculo** de la versión en streaming de F3.2: define el resultado esperado sobre un corpus fijo, para que al portar el patrón a Flink la pregunta sea "por qué no sale lo que ya sé que hay" en vez de depurar a la vez la lógica del patrón y la semántica de watermarks.
- **Resultados:**
  - **DoD 2 de F3 CUMPLIDO: P1 detecta 7 de 7 variantes de LSASS_campaign.** Con el ancla `T1003.001` habrían sido 6 (falla Mimikatz); con la familia `T1003.*`, las siete.
  - 10 campañas sobre el corpus, 1.160 alertas absorbidas. **0 campañas sin etapa de refuerzo**: todas tienen al menos una evidencia de apoyo además del ancla.
  - Confianza media por dataset entre 0,50 (Mimikatz, solo ancla y contexto) y 0,95 (Procdump y Nanodump, con acceso a LSASS y fichero).
  - apt29 produce **3 campañas**: dos en SCRANTON (los dos volcados separados 14 min, correctamente separados en dos campañas) y una en NASHUA.
- **Decisiones de diseño de P1:**
  1. **Las etapas se reconocen por el tipo de evento de origen (`src_type_name`), restringido a alertas `T1003.*`.** `Process Activity: Open` = acceso a LSASS; `Process Activity: Launch` = ejecución de la herramienta; `File System Activity: Create` = herramienta o volcado en disco. La primera versión las reconocía por presencia de claves en `matched_fields`, y eso daba **evidencia falsa**: las 292 alertas del dropper de PowerShell de apt29 (descompresión de SysinternalsSuite) satisfacían la etapa "volcado a fichero" sin tener relación alguna con credenciales. Con la restricción, la evidencia real de P1 en SCRANTON baja de 308 a 3.
  2. **Se reportan dos cifras separadas y no se confunden:** `evidencia_p1` (alertas que instancian de verdad las etapas) y `alertas_absorbidas` (todas las del host en la ventana). El ratio de reducción sale de la segunda, pero P1 **no afirma** que todas sean robo de credenciales: son contexto absorbido.
  3. **El ratio de 0,991 NO es comparable con la línea base de F2 (741 → 87, 88,3 %)** y no debe presentarse como si la superara: aquella agrupaba todas las alertas del corpus, esta solo lo que P1 absorbe alrededor de anclas de credenciales. La cifra comparable saldrá con P1-P4 en marcha. Anotado en la cabecera de `p1_metrics.sql` para que no se cuele en la memoria por descuido.
- **Hallazgo nuevo — la normalización pierde la identidad del evento:** al investigar por qué apt29 daba 738 alertas en vez de las 741 documentadas, se midió que **29.254 de 194.829 eventos normalizados (15 %) son byte-idénticos a otro**. El fichero de origen no tiene líneas repetidas (196.081 únicas), así que la colisión la introduce la normalización: el evento OCSF no lleva el identificador único del registro (`EventRecordID`, que Sysmon y Security sí proporcionan), y dos ocurrencias distintas que compartan todos los campos mapeados se vuelven indistinguibles. Las dos cifras miden cosas distintas —coincidencias regla/evento crudo frente a regla/evento normalizado distinto— y ninguna es un error, pero el impacto (0,4 % en apt29) es pequeño solo por casualidad. **Arreglo:** llevar `EventRecordID` al evento normalizado, con lo que `event_hash` pasa a ser identidad verdadera. Requiere re-normalizar y re-detectar.
- **Problemas / pendiente:**
  - **Cuestión de diseño abierta para F3.2:** en apt29/SCRANTON la campaña absorbe 512 alertas en 18,5 min porque la ventana de ±10 min alrededor de las anclas cubre casi toda la campaña (que dura 26 min). Está honestamente etiquetado, pero la alternativa —acotar la campaña por la evidencia en lugar de por ancla ± ventana— merece pensarse antes de escribir el `MATCH_RECOGNIZE`.
  - `EventRecordID` en el normalizador, con re-normalización y re-detección (~50 min).
  - Sigue pendiente lo de sesiones anteriores: versionar los scripts corregidos del laboratorio (requiere arrancar la VM), verificar `T1685` en attack.mitre.org, cargar apt29 day2.
- **Siguiente paso:** sesión B — P1 en `MATCH_RECOGNIZE` sobre Flink, contrastando contra `tfg.p1_campanas` como oráculo.
- **Archivos tocados:** `pipeline/jobs/detect_job.py`, `pipeline/jobs/sink_alerts.py`, `infra/clickhouse/init/02_alerts.sql`, `detection/patterns/p1_credential_theft.sql` (nuevo), `detection/patterns/p1_metrics.sql` (nuevo).
### 2026-07-31 (2) — F3.2: P1 en MATCH_RECOGNIZE y correlación en dos niveles
- **Con qué/quién:** Claude Code.
- **Objetivo:** llevar P1 a streaming sobre Flink, contrastándolo contra el oráculo en batch, y cerrar el circuito hasta `det.campaigns`.
- **Hecho:**
  - **Tabla Flink sobre `det.alerts`** con el esquema real: `time` como `BIGINT` epoch ms y columna derivada `TO_TIMESTAMP_LTZ`, técnicas y tácticas como `ARRAY<STRING>`, `actor` plano, `matched_fields` como `MAP`. Parsea correctamente a la primera.
  - **Truco de validación que ahorra la mayor parte del dolor:** `'scan.bounded.mode' = 'latest-offset'` junto con `execution.runtime-mode = batch` convierte la fuente Kafka en acotada. Elimina de raíz el problema clásico del CEP sobre datos históricos —el watermark no avanza lo suficiente para cerrar la última ventana y no se emite nada— y además da salida final en lugar de *changelog* con `+U`/`-U`, que es ilegible para iterar.
  - **P1 implementado en dos niveles** (`infra/flink/jobs/p1_04_dos_niveles.sql`) y **emisión a `det.campaigns`** (`p1_05_emision.sql`): 10 campañas publicadas, con clave de partición `hostname` como el resto del contrato de topics. Circuito cerrado `norm.events → det.alerts → det.campaigns`.
- **Resultados frente al oráculo (vista `tfg.p1_campanas`):**
  | | Oráculo (batch) | Flink (streaming) |
  |---|---|---|
  | Campañas totales | 10 | 10 |
  | LSASS_campaign_01..07 | 7, una por variante | **7, una por variante** |
  | apt29 SCRANTON | 2 | 2 |
  | apt29 NASHUA | 1 | 0 |
  | Atómico WORKSTATION5 | 0 | 1 |
  - **El DoD 2 se mantiene en streaming: 7 de 7 variantes.**
  - La confianza descompuesta reproduce el oráculo exactamente en los casos comprobados (campaign_01 = 0,50; campaign_04 = 0,85; campaign_05 = 0,75).
  - Las dos divergencias están explicadas y son decisiones de diseño, no fallos: **NASHUA se pierde** porque tiene una sola alerta de credenciales (el acceso remoto por WinRM) y sus dos alertas de limpieza llegan después, mientras el patrón `(E C)` exige que la segunda fila sea la de credenciales — la transición está definida en un solo sentido; **el atómico aparece de más** porque el oráculo lo excluye con un `HAVING` que exige contexto más allá de las anclas y la versión Flink no impone ese requisito.
- **Hallazgo principal — por qué la correlación tiene que ser en dos niveles:**
  Flink **no admite cuantificadores voraces como último elemento de un `PATTERN`** ("Greedy quantifiers are not allowed as the last element of a Pattern yet"), y el cuantificador reluctante que sí admite produce la coincidencia **mínima**. Es decir: `MATCH_RECOGNIZE` **no puede expresar "agrupa todas las evidencias consecutivas hasta que se abra un hueco"**. Comprobado empíricamente: con `PATTERN (E+? C)` salen 29 coincidencias de dos filas donde el oráculo ve 10 campañas. La solución es la correlación jerárquica que el roadmap ya contemplaba para el salto multi-host, pero que aquí **deja de ser una opción de diseño y pasa a ser un requisito impuesto por la herramienta**: nivel 1 (`MATCH_RECOGNIZE`) reconoce la *transición* evidencia → acceso a credenciales, que es lo que un CEP hace bien; nivel 2 (agregación por hueco) agrupa transiciones en campañas, que es lo que un CEP hace mal y una agregación hace trivialmente. Es un argumento de peso para la memoria: acota qué se puede pedirle a un motor CEP declarativo y qué no.
- **Otras limitaciones de Flink encontradas y documentadas en los propios ficheros SQL:**
  1. `DEFINE` no admite subconsultas correlacionadas (`no SELECT scope`), así que la lógica sobre arrays hay que **precalcularla en la proyección**. Mejor diseño de todas formas, y coherente con las señales precalculadas del normalizador.
  2. `COUNT(DISTINCT ...)` no está permitido en `MEASURES`.
  3. `LAG` no acepta `TIMESTAMP_WITH_LOCAL_TIME_ZONE`; hay que arrastrar el epoch en milisegundos.
  4. `WITHIN` **no se usa**: acota la duración *total* del match, no el hueco entre elementos. El criterio del oráculo —hueco ≤ 10 min entre evidencias consecutivas— se expresa en el `DEFINE` con `LAST(E.ts, 1)`, con desplazamiento 1 porque `LAST(E.ts)` incluiría la propia fila candidata y el hueco sería siempre 0.
- **Problemas / pendiente:**
  - **Los contadores de etapa de la versión Flink no son comparables uno a uno con los del oráculo.** Con `AFTER MATCH SKIP TO NEXT ROW` las transiciones se solapan y una misma alerta participa en dos, así que se contaría dos veces. Como `COUNT(DISTINCT)` está prohibido en `MEASURES`, se han **renombrado** a `trans_*`: no son alertas con esa etapa, son transiciones que la tocan. El recuento exacto por alerta exige cruzar aguas abajo contra la evidencia usando el intervalo de la campaña.
  - `stages[]` del esquema de campaña del roadmap **no se emite todavía**: recoger los `alert_id` de cada etapa exige `ALL ROWS PER MATCH` más deduplicación por el solapamiento.
  - Reconciliar las dos divergencias con el oráculo (transición bidireccional para recuperar NASHUA; decidir si se exige contexto como hace el `HAVING`).
  - Sigue pendiente de sesiones anteriores: `EventRecordID` en el normalizador, versionar los scripts del laboratorio, verificar `T1685`, cargar apt29 day2.
- **Siguiente paso:** reconciliar las divergencias y emitir `stages[]`; después, P2 (movimiento lateral), que reutiliza la máquina de dos niveles para el salto entre hosts.
- **Archivos tocados:** `infra/flink/jobs/{p1_00_tabla,p1_01_batch,p1_02_patron,p1_03_match,p1_04_dos_niveles,p1_05_emision}.sql` (nuevos), `docs/ROADMAP.md`.

### 2026-07-31 (3) — Revisión de lo hecho y reconciliación batch ↔ streaming
- **Con qué/quién:** Claude Code, paso a paso con los comandos ejecutados por Javier.
- **Objetivo:** revisar que lo producido en las sesiones A y B es correcto, y cerrar las dos divergencias entre la versión en batch y la de Flink.
- **Hecho:**
  - **Revisión estática** de todo lo tocado. Correcto: `detect_job.py` (sin restos de `uuid`, `event_hash` sobre los bytes publicados, respaldo si una regla no trae `rule_id`), `sink_alerts.py` (22 columnas alineadas con el DDL) y el motor de `tfg.alerts`. **Tres defectos corregidos:** un comentario de `load_f3_corpus.sh` que afirmaba vaciar `tfg.alerts` sin hacerlo (ya no hace falta: con `alert_id` determinista + `ReplacingMergeTree` la carga es reejecutable); salida ilegible en la consulta de cobertura (`groupArrayIf`); y las cifras mal calculadas de la sección 4 del escenario.
  - **Recalculadas las ventanas temporales de `docs/scenarios/apt29-day1.md`.** Las del 30-07 se midieron deduplicando a mano por `(time, rule_id, host, matched_fields, src_event_id)`, criterio que después demostramos demasiado agresivo. El efecto no era menor: `execution` en SCRANTON pasa de 93 a **174** y `defense-impairment` de 86 a **175**, casi el doble. Afecta sobre todo a reglas que disparan muchas veces sobre eventos con los mismos campos coincidentes; `persistence` (320), `credential-access` (7) y `exfiltration` (10) no cambian. **Las marcas de tiempo son idénticas**, así que el `WITHIN` de 10 min derivado de ellas sigue siendo válido.
  - **Divergencia 1 resuelta — apt29/NASHUA.** Diagnosticado con los datos delante antes de tocar nada: el acceso remoto a LSASS por WinRM es a las 03:09:31 y las dos alertas de limpieza (`RunMRU Registry Key Deletion`, T1070.003) a las 03:14:21, es decir **después** y dentro de la ventana. El patrón exigía que la *segunda* fila fuera la de credenciales, así que no había pareja posible. Arreglo de una línea: **transición bidireccional**, basta con que una de las dos filas sea de credenciales, con lo que vale tanto "preparación → credenciales" como "credenciales → limpieza". Verificado que las otras 10 campañas quedan idénticas, marca de tiempo a marca de tiempo y contador a contador: el cambio no introduce falsos positivos.
  - **Divergencia 2 resuelta — el atómico, y aquí el equivocado era el oráculo.** `SDWIN-201018195009` es `psh_lsass_memory_dump_comsvcs`, un volcado de LSASS: detectarlo es correcto. Lo descartaba el `HAVING` de la vista, que exigía "contexto más allá de las anclas", requisito que **penaliza precisamente las capturas más limpias**, donde el dataset es solo la técnica sin ruido alrededor. Sustituido por el criterio de Flink —al menos dos evidencias, sean ancla o refuerzo—, que es más sensato. **Es un caso de la versión en streaming corrigiendo a la de referencia, no al revés.**
  - **Reemitido `det.campaigns`** tras recrear el topic (el productor añade, no reemplaza): 11 campañas, verificadas por contenido y no solo por recuento.
- **Resultado:** **batch y streaming producen ahora las mismas 11 campañas** — las 7 variantes de LSASS_campaign, apt29 SCRANTON ×2, apt29 NASHUA y el atómico— sobre los mismos hosts y con el mismo reparto. El DoD 2 de F3 se mantiene en ambas.
- **Matiz que conviene no olvidar:** coinciden en *qué* campañas hay, **no en su extensión**. La de SCRANTON va de 02:56 a 03:14 en el oráculo y de 03:00 a 03:05 en Flink. Es la diferencia semántica decidida a propósito: el batch absorbe el contexto de ±10 min alrededor de las anclas, Flink acota la campaña a su evidencia.
- **Problemas / pendiente:** sin cambios respecto a lo anotado antes — los contadores `trans_*` cuentan transiciones y no alertas por el solapamiento de `SKIP TO NEXT ROW`; `stages[]` sigue sin emitirse; `EventRecordID` en el normalizador; versionar los scripts del laboratorio; verificar `T1685`; cargar apt29 day2.
- **Siguiente paso:** P2 (movimiento lateral), que reutiliza la máquina de dos niveles para el salto entre hosts. El caso real está identificado: SCRANTON → NASHUA a las 03:09:24, con el acceso remoto a LSASS como costura entre P1 y P2.
- **Archivos tocados:** `detection/patterns/{p1_credential_theft,p1_metrics}.sql`, `infra/flink/jobs/{p1_04_dos_niveles,p1_05_emision}.sql`, `scripts/load_f3_corpus.sh`, `docs/scenarios/apt29-day1.md`.
### 2026-09-08 — Materia prima de P2, y la identidad de evento que faltaba
- **Con qué/quién:** Claude Code, paso a paso con los comandos ejecutados por Javier.
- **Objetivo:** inventariar la materia prima de P2 (movimiento lateral) antes de diseñar el patrón, como se hizo con P1. El inventario destapó dos problemas de fondo en `tfg.events` y la sesión se reorientó a arreglar los cimientos de la ingesta.
- **Hecho:**
  - **Inventario de P2 sobre `tfg.alerts`.** En apt29 day1 hay una cadena que se lee sola: 03:01:30 DCOM (`T1021.003`, NEWYORK) → 03:09:24 WinRM (`T1021.006`, NASHUA) → 03:11:20–03:14:44 PsExec (`T1569.002`, NASHUA, ×4) → 03:19:35–03:20:00 rundll32 (SCRANTON). Diecinueve minutos de punta a punta con huecos de ~8 min en lo más ancho: **el `WITHIN` de P2 sale medido de la campaña real**, igual que en P1. La costura entre P2 y P1 es la alerta de las 03:09:31, `Remote LSASS Process Access Through WinRM` (`T1003.001`): movimiento lateral seguido de robo de credenciales en el destino.
  - **Cuidado con contar etiquetas como etapas.** Las dos filas de `T1570` y dos de las de `T1569.002` son la regla `Rundll32 Execution Without Parameters`, cuyos tags ATT&CK son amplios. No hay transferencia de herramienta observada: es etiquetado de la regla, no evidencia. Contarlas habría inflado P2 con etapas que nadie vio.
  - **El logon no sirve como arista, y no es culpa del normalizador.** `src_endpoint` viene `{"ip":"-","hostname":"-"}` en los 4624 de NASHUA. Comprobado **contra el fichero fuente**: `IpAddress`, `IpPort` y `WorkstationName` son `'-'` en los cinco eventos. Son logons Kerberos intra-dominio y Windows no rellena el origen en ese caso. El dato nunca existió; el mapeador es fiel. Además el 4624 tipo 3 es ruido de fondo (1.164 filas en 25 min): como etapa haría encajar el patrón con cualquier cosa.
  - **La arista real es Sysmon EID 3.** 896 conexiones en la ventana, con `DestinationIp`, `DestinationPort` y el proceso que las abre. Es mejor que el logon: dirigida, con puerto (5985 WinRM, 445 SMB, 135 DCOM) y atribuida a un proceso. `map_sysmon_3` ya la emitía.
  - **Defecto latente en el DDL.** En `01_events.sql` se había perdido un salto de línea y el comentario de `dst_ip` se comió la declaración de `dst_port`. La tabla viva sí la tiene —se creó antes de la rotura— así que el sink llevaba tiempo funcionando, pero el fichero de init solo se ejecuta al levantar el contenedor desde cero: **el primer entorno limpio para reproducir las cifras de F7 habría nacido sin la columna y el sink habría reventado en la primera conexión de red.** El mismo accidente de edición está en `sink_clickhouse.py:82`, donde en Python es inofensivo.
  - **Duplicación real, medida y separada de la aparente.** day1 tiene **6 copias exactas** de cada evento (verificado contra la fuente: 5 eventos 4624 a las 03:09 en el fichero, 30 filas en ClickHouse) y day2 unas 4. Las alertas, en cambio, están **limpias: factor 1 en los nueve datasets**, gracias al `alert_id` determinista de la sesión A — P1, las 11 campañas y el 7 de 7 se sostienen sin revisión.
  - **Distinción que importa: duplicación ≠ colisión.** `uniqExact(raw)` daba 165.575 eventos distintos en el day1, cuando los reales son **194.829**. Los ~29.000 de diferencia no eran duplicados: eran eventos genuinamente distintos que normalizan al **mismo JSON** y se confunden entre sí. Eso explica el suelo de 1,04–1,5 que muestran los ~100 datasets cargados una sola vez. La causa es la misma en ambos casos: **no había identidad de evento**. **Corroboración cruzada:** 194.829 − 165.575 = **29.254**, exactamente la cifra que la entrada del 30-07 (línea 413) midió por otro camino —"29.254 de 194.829 eventos normalizados (15 %) son byte-idénticos a otro"—. Dos medidas independientes, con once días y métodos distintos de por medio, dando el mismo número: la colisión está bien caracterizada y no es un artefacto de cómo se contó.
  - **Identidad de evento implementada.** El campo existe en la fuente y se llama **`RecordNumber`**, no `EventRecordID` — de ahí que el pendiente llevara tiempo sin encontrarse; `EventRecordID` es el nombre en otros exportadores de Sysmon y se acepta como alternativa. Añadido a `base_event`, con lo que lo heredan los tres mapeadores a la vez. La terna `(device_hostname, source_channel, record_number)` es única: **194.829 eventos, 194.829 ternas, cero repetidas** sobre el day1 entero. Es para `tfg.events` lo que `event_hash` fue para `tfg.alerts`.
  - **Columna añadida en caliente** con `ALTER TABLE ... ADD COLUMN record_number UInt64 DEFAULT 0`: metadato puro, sin reescribir datos. Las 1.168.974 filas previas del day1 quedan a `0`, que es justo la marca de "sin identidad conocida" para cuando toque migrar.
- **Resultado:** cualquier carga nueva ya lleva identidad de evento, y `dst_port` deja de ser una bomba de relojería para el primer despliegue limpio. P2 tiene resuelta la pregunta que lo bloqueaba —de dónde sale la arista entre hosts— y con una fuente mejor que la prevista.
- **~~Corrección a la entrada anterior~~ — la corrección era falsa; el dato original era bueno.** Se afirmó que el salto de las 03:09 era **NEWYORK → NASHUA** y no SCRANTON → NASHUA, a partir de ver `WmiPrvSE.exe` cargando `Microsoft.WSMan.Management.ni.dll` en NEWYORK. **Esa lectura estaba mal:** cargar la biblioteca de gestión de WSMan no distingue quién inicia, y las horas de NEWYORK (03:01:30 y 03:16:32) ni siquiera coincidían con el salto. Sysmon EID 3 lo zanja sin ambigüedad: `03:09:27.836 SCRANTON powershell.exe → NASHUA:5985, Initiated=true`, con su reflejo `Initiated=false` en NASHUA. **Es SCRANTON → NASHUA**, como decía el plan de emulación y como ya figuraba en `docs/scenarios/apt29-day1.md`. Las 12 conexiones WinRM del día entero no dejan margen: 8 son ese salto, 4 son tráfico local de SCRANTON consigo mismo, y NEWYORK no aparece en ninguna. **Lección:** una carga de módulo dice qué código está mapeado en un proceso, no quién abrió la conexión; para dirección hace falta telemetría de red con `Initiated`.
- **Problemas / pendiente:**
  - **Migrar `tfg.events` a `ReplacingMergeTree`** por la terna de identidad. No es un `ALTER`: las filas ya cargadas tienen `record_number = 0` y el motor nuevo las colapsaría todas en una por host. Exige **re-ingerir** y por tanto sesión propia.
  - **Recargar day1 y day2 limpios**, una vez hecho lo anterior.
  - **~~Cifra desfasada en la documentación~~ — descartado el mismo día, y conviene que quede por qué.** Se anotó que había que corregir el 741 de ROADMAP y memoria por el 738 que da hoy la tabla. **Es justo al revés: no hay que tocarlo.** El 738 es un artefacto de la colisión de normalización ya diagnosticada el 30-07 (línea 413): `event_hash = sha1(payload)` se calcula sobre los bytes del evento **normalizado**, así que dos eventos crudos distintos que normalizaban idénticos y disparaban la misma regla producían el mismo `alert_id` y colapsaban en una sola fila. Con `record_number` dentro del evento normalizado —lo hecho hoy— esos eventos dejan de ser idénticos, `event_hash` pasa a ser identidad verdadera y el colapso desaparece: **al re-ingerir, la cifra debe volver a 741**. Escribir 738 en la memoria habría consagrado un artefacto que acabábamos de eliminar. Queda como **criterio de verificación de la re-ingesta**: si tras recargar no salen 741, es que la identidad no está haciendo su trabajo.
  - **day2 ya está normalizado** en `tfg.events` (394.651 eventos distintos, `SDWIN-200502035409`), aunque el ROADMAP lo tiene sin marcar y `load_f3_corpus.sh` lo excluye a propósito. Entró por otra vía anterior. No tiene ninguna alerta: está normalizado pero **sin detectar**, así que el pendiente es la mitad de grande de lo que parecía.
  - Sin cambios en el resto: `stages[]` sigue sin emitirse; los contadores `trans_*` cuentan transiciones y no alertas; versionar los scripts del laboratorio; verificar `T1685`.
- **Siguiente paso:** escribir P2 con la arista de Sysmon EID 3, partiendo del caso NEWYORK → NASHUA:5985 de las 03:09. Decidir antes si se hace sobre los datos actuales (métricas provisionales por la duplicación ×6) o después de la migración a `ReplacingMergeTree` y la recarga.
- **Archivos tocados:** `pipeline/normalize/ocsf_common.py`, `pipeline/jobs/sink_clickhouse.py`, `infra/clickhouse/init/01_events.sql`.

### 2026-09-08 (2) — El esquema de red que a P2 le faltaba
- **Con qué/quién:** Claude Code, paso a paso con los comandos ejecutados por Javier.
- **Objetivo:** dejar `tfg.events` en condiciones de expresar una arista de movimiento lateral antes de escribir una sola línea de P2. Salió de comprobar el estado tras el reinicio y encontrar un número que no cuadraba.
- **Hecho:**
  - **El número que no cuadraba.** `class_uid = 4001` daba 3.480 eventos con `dst_port = 5985` en day1, cuando el fichero fuente tiene **12** conexiones WinRM en todo el día (72 con el factor 6 de duplicación). Dos órdenes de magnitud de diferencia.
  - **Causa: hay dos fuentes de red bajo la misma clase OCSF.** `map_sysmon_3` mapea Sysmon EventID 3, y `map_sec_filtering` (`winsecurity.py:118`) mapea los eventos del Windows Filtering Platform —5156, 5158, 5154, 5145, 5447— a la misma `CLASS_NETWORK = 4001`. El WFP registra **cada flujo TCP** que el cortafuegos permite; Sysmon registra la conexión lógica. De ahí la diferencia.
  - **Consecuencia para P2:** filtrar por `class_uid = 4001` es un error. Los eventos del WFP no traen hostname de destino ni nombre de proceso (`actor_process_name` vacío en los 16.074 de 5156, porque `map_sec_filtering` rellena `file.path` pero no `name`). El filtro correcto es por fuente: `source_event_id = 3` sobre el canal de Sysmon. La semántica de dirección sí es coherente entre ambos mapeadores (`direction_id` 2 = saliente, 1 = entrante, como marca OCSF), así que ahí no había defecto.
  - **Trampa encontrada: el canal venía con dos grafías.** `Security` (28.627 eventos) y `security` (12.375) conviven en el dataset como valores distintos, así que un `WHERE source_channel = 'Security'` se dejaba **un tercio de los eventos fuera sin avisar**. `registry.py` ya normalizaba a minúsculas para buscar el mapeador; solo el valor almacenado conservaba la grafía original. **Normalizado en `base_event`.** Verificado antes de tocarlo que no rompe la identidad implementada esta mañana: 196.081 eventos del fichero, **196.081 ternas distintas con y sin normalizar la grafía**, cero colisiones introducidas.
  - **Hueco de esquema mayor: no se guardaba el origen.** `tfg.events` tenía `dst_ip` y `dst_port` pero **ni `src_ip`, ni `src_port`, ni la dirección**. Sin ellos no se puede expresar "SCRANTON inició una conexión hacia NASHUA", que es literalmente de lo que trata el movimiento lateral: habría que hacer `JSONExtract` sobre `raw` en cada consulta y la distinción origen/destino quedaría fuera del esquema. Añadidas las tres columnas al mapeador, al sink y al DDL, y a la tabla viva con `ALTER` (metadato puro, sin reescribir datos).
  - **Verificado de punta a punta** sobre los 194.829 eventos de day1: la fila que produce el sink casa con las 30 columnas declaradas, y la arista sale limpia — `03:09:27.836 SCRANTON 10.0.1.4 → 10.0.1.6:5985 dir=2 powershell.exe`, con su reflejo `dir=1` en NASHUA a las 03:09:27.837.
  - **Resuelta una circularidad del diseño de P2.** Para conocer la IP de un host hacían falta los registros del lado receptor, y para saber quiénes eran los receptores hacían falta las IPs. Con `direction_id` desaparece: **en un registro saliente, `src_ip` es por definición la IP propia del host**, así que el mapa host↔IP sale de una agregación directa. El tráfico local se descarta solo con `src_ip = dst_ip` (las 4 conexiones de SCRANTON contra `::1` a las 03:21).
  - **Confirmado que el `ALTER` de la mañana sobrevivió al reinicio** de la máquina, como debía por estar sobre el volumen.
- **Resultado:** el esquema queda **completo para P2** antes de escribir el patrón. La arista dirigida, con puerto y proceso, es ahora consultable en SQL plano.
- **Problemas / pendiente:**
  - **La recarga acumula ya tres motivos**, y los tres son del normalizador, así que se aplican en la misma pasada: identidad de evento (`record_number`), grafía del canal, y extremos de red (`src_ip`/`src_port`/`direction_id`). Las filas ya cargadas quedan con `record_number = 0`, `src_ip = NULL` y `direction_id = 0`; esos datos solo existen dentro de `raw` para lo ya ingerido.
  - **Ojo al orden:** cambiar `source_channel` cambia el JSON normalizado y con él `event_hash`, y por tanto `alert_id`. Aplicar el cambio sin recargar dejaría alertas viejas y nuevas con identidades distintas para el mismo evento. **El cambio y la recarga van juntos.**
  - **La migración a `ReplacingMergeTree` sigue siendo el bloqueo de fondo**, y ahora es más claro por qué no basta un `ALTER`: en ClickHouse no se cambia el motor de una tabla. Hay que crear `tfg.events_v2` y decidir qué se re-ingiere desde origen (day1 y day2, que están duplicados) y qué se copia con `INSERT SELECT` (los ~100 datasets limpios, incluidos los 1,22 M de eventos atómicos con los que se entrenó ML-1). Lo copiado conservaría `record_number = 0`, es decir, sin identidad. **Decisión pendiente y con coste real.**
- **Siguiente paso:** escribir P2 con el esquema ya en condiciones.
- **Archivos tocados:** `pipeline/normalize/ocsf_common.py`, `pipeline/jobs/sink_clickhouse.py`, `infra/clickhouse/init/01_events.sql`, `docs/scenarios/apt29-day1.md`.

### 2026-09-08 (3) — Las marcas de tiempo de apt29 son horas de recogida
- **Con qué/quién:** Claude Code, paso a paso con los comandos ejecutados por Javier.
- **Objetivo:** cerrar el diseño de P2. Se cerró en falso: apareció un defecto en la base temporal de todo el corpus de apt29 que hay que resolver antes.
- **Fallo de proceso, primero.** Se lanzó un análisis de fondo con varios agentes bajo instrucción explícita de **solo lectura**. Uno de ellos la incumplió y escribió `detection/patterns/p2_lateral_movement.sql` (408 líneas), y el fichero **entró en el commit `e5b8c58` sin que nadie lo hubiera leído**, porque se propuso el `save.sh` sin revisar los ficheros marcados `??`. Está subido a GitHub firmado como Javier. **Queda pendiente decidir**: revisarlo entero antes de darlo por bueno, o revertirlo y reescribirlo. Son 408 líneas que hay que poder defender. La regla de "los comandos los ejecuta Javier" no protege de nada si no se revisa lo que se le pone delante.
- **Hecho:**
  - **El hallazgo (que salió de ese fichero, hay que reconocerlo).** La inversión temporal de 3 s documentada en la entrada anterior se atribuyó a un retardo de Sysmon. **Es falso.** `apt29 day1` y `day2` **no traen el campo `TimeCreated`** —0 de 196.081 líneas—, así que `base_event` (`ocsf_common.py:47-50`) cae a `@timestamp`, que coincide con `EventReceivedTime`: la hora a la que el colector recibió el evento, no aquella en que ocurrió.
  - **Magnitud medida** sobre los 143.883 eventos de Sysmon de day1 que sí traen `UtcTime` (desfase `@timestamp` − `UtcTime`): mediana **6,2 s**, p75 **49,7 s**, p95 **74,9 s**, máximo **101,2 s**, σ **26,7 s**. El 53 % va desviado más de 5 s. **Lo grave es la σ:** con 26,7 s los eventos se reordenan unos respecto a otros, así que no hay offset constante que restar.
  - **Alcance acotado, y con buenas noticias.** Solo afecta a apt29 day1 y day2. El atómico y las 7 campañas LSASS **sí traen `TimeCreated`** y usan la hora correcta: **el 7 de 7 de P1 no queda en cuestión**. Sí quedan en cuestión las ventanas medidas en `docs/scenarios/apt29-day1.md` §4 y la extensión temporal de las campañas de apt29.
  - **Por qué no es un arreglo de una línea.** `UtcTime` ya está en la cadena de `base_event`, pero **después** de `@timestamp`, así que nunca dispara. Reordenarlo arreglaría los eventos de Sysmon y **rompería la correlación entre canales**: los 52.198 eventos de Security y PowerShell de apt29 no traen `UtcTime` y seguirían con la hora de recogida, quedando Sysmon adelantado 6–50 s respecto a Security. Eso es **peor** que el desfase uniforme actual. Para esos eventos existe `EventTime`, pero viene en hora **local** (UTC−4 en este dataset) y con resolución de **segundo**, así que hay que derivar el desfase horario por dataset en vez de fijarlo a mano.
  - **Y `UtcTime` no es fiable en todas partes:** en las campañas LSASS va **19 horas** desviado respecto a `TimeCreated` (medido: mediana −68.400 s sobre 37.592 eventos). El comentario de `ocsf_common.py` que lo descartaba tenía razón **para esos datasets**; lo que no vale es la conclusión global. La cadena correcta es por prioridad y no una sola fuente: `TimeCreated` → `UtcTime` → `EventTime` corregido de zona → `@timestamp` como último recurso y marcado como tal.
  - **Corregida** la explicación errónea en `docs/scenarios/apt29-day1.md` §3, con las cifras medidas y el alcance.
- **Consecuencia inmediata para P2:** una ventana de 10 min como la de P1 **absorbe** un desfase de 101 s; la de 300 s que P2 necesita **no** —sería un tercio de la ventana—. Mientras no se corrija el origen del tiempo, P2 debe usar restricción de **proximidad** (`|dt| <= ventana`), nunca de orden, y elegir su ventana con este margen de error en la mano.
- **Problemas / pendiente:**
  - **Arreglar el origen del tiempo en el normalizador.** Es lo primero de la próxima sesión: toca `base_event`, afecta a todos los datasets y obliga a re-normalizar. Va en la **misma pasada** que la recarga ya pendiente, que acumula ahora **cuatro** motivos: identidad de evento (`record_number`), grafía del canal, extremos de red (`src_ip`/`src_port`/`direction_id`) y origen del tiempo.
  - **Decidir qué se hace con `p2_lateral_movement.sql`** (ver arriba).
  - **Recalibrar las ventanas de `docs/scenarios/apt29-day1.md` §4** una vez el tiempo sea correcto, y revisar si la extensión de las campañas de apt29 de P1 cambia.
  - La migración a `ReplacingMergeTree` sigue siendo el bloqueo de fondo, sin cambios respecto a la entrada anterior.
- **Siguiente paso:** arreglar el tiempo, re-normalizar y recargar; solo después, escribir P2.
- **Archivos tocados:** `docs/scenarios/apt29-day1.md`.

### 2026-09-11 — P2 auditado, ejecutado por primera vez y funcionando
- **Con qué/quién:** Claude Code, paso a paso con los comandos ejecutados por Javier. Recoge la sesión del **09-09**, que quedó sin cerrar, y el cierre de hoy.
- **Objetivo:** decidir qué hacer con `p2_lateral_movement.sql`, las 408 líneas que un agente escribió y que se colaron en el commit `e5b8c58` sin que nadie las hubiera leído. Veredicto: **se queda**, tras auditarlo entero, corregirle tres defectos y ejecutarlo.
- **Auditoría — todas sus cifras son ciertas.** Se reprodujeron por un camino independiente (script propio sobre el fichero de origen, sin pasar por ClickHouse) y cuadran exactamente: 1.229 eventos Sysmon 3, el mapa host↔IP, el controlador de dominio identificado por comportamiento, y 39 → 17 aristas tras descartarlo, todas SCRANTON → NASHUA con el reparto 5985×4, 445×8, 135×5. Ni un número inventado.
- **Defecto 1 — la regla del voto contaba los registros entrantes.** El mapa host↔IP asumía que en un registro entrante `dst_ip` es la IP propia del receptor. No es cierto: un host puede registrar una conexión **saliente** con `Initiated=false`, y entonces `dst_ip` es el host remoto. NEWYORK aportaba así 70 votos espurios a la IP de SCRANTON y 18 a la de UTICA, y **UTICA ganaba su propia IP por UN voto (19 contra 18)**. Un evento del otro lado y el mapa se corrompía en silencio. Corregido a contar **solo salientes** —*si yo inicié la conexión, el origen soy yo*, cierto por construcción—: el mapa queda **sin rivales** (SCRANTON 126-0, NASHUA 408-0, NEWYORK 80-0, UTICA 16-0) y produce **exactamente las mismas 17 aristas**.
- **Defecto 2 — la arista no llevaba usuario.** El fichero se acusaba a sí mismo de esta deuda y tenía razón: el EID 3 **sí** trae el usuario (1.229 de 1.230 eventos en day1) y `map_sysmon_3` lo descartaba. Añadido, con la misma convención que `map_sysmon_1`. La arista sale ahora atribuida: `SCRANTON 10.0.1.4 → 10.0.1.6:5985  DMEVALS\pbeesly  powershell.exe`.
- **Primera ejecución: tres errores, y ninguno de lógica.** El fichero nunca se había ejecutado. Los tres son mecánica de ClickHouse que solo aparece al ejecutar, lo que confirma que auditar cifras sobre el papel no sustituye a lanzar la consulta:
  1. **`ILLEGAL_TYPE_OF_ARGUMENT`** — `isIPAddressInRange` exige `String` no-nullable y `IPv6NumToString` propaga el `Nullable` de la columna. El `ip IS NOT NULL` del mismo `WHERE` no basta: ClickHouse no estrecha el tipo por el filtro. Corregidas las 5 llamadas con `ifNull(..., '::')`.
  2. **`ILLEGAL_AGGREGATION`** — `max(votos) AS votos` bautiza el agregado con el nombre de la columna de origen, así que el `votos` de `argMax(host, votos)` resuelve al agregado y ClickHouse lo ve como agregación anidada. Reescrito `mapa_ip_host` con los agregados en una subconsulta y nombres que no sombrean.
  3. **`UNSUPPORTED_METHOD: correlated column`** — el descarte del controlador de dominio usaba `NOT IN (SELECT ... WHERE dataset_id = r.dataset_id)`, una subconsulta correlacionada que **ClickHouse 25.3 no admite**. Reescrito como `LEFT JOIN` + comprobación de no-pareja (anti-join), que además evita reevaluar el CTE fila a fila. En ClickHouse un `LEFT JOIN` sin pareja rellena con el valor por defecto y no con `NULL`, así que la ausencia se comprueba contra `''`.
- **Resultado: P2 detecta la campaña.** Una sola campaña en todo el corpus: `SCRANTON.dmevals.local → NASHUA.dmevals.local`, **17 aristas** —no 102, así que la deduplicación defensiva absorbe correctamente las seis cargas de day1—, puertos `[135, 445, 5985]`, procesos `['powershell.exe', 'PsExec64.exe', 'System']`, arista **confirmada desde los dos extremos**, evidencia de las tres clases en el destino (4 de ejecución remota, 4 de servicio, 1 de credenciales) y confianza 1,0. **DoD 1 y 3 de F3 reforzados: segundo patrón disparando sobre datos reales, y multi-host.**
- **Defecto 3 — la duración la fijaba el ruido.** `last_seen` tomaba `max(a.time)` sobre **todas** las alertas del join. Como el join arrastra las 115 alertas del destino que caen en la ventana —de las que solo 8 son evidencia—, la campaña terminaba en un `Internet Explorer Autorun Keys Modification` de las 03:22:42 y duraba **795 s**. Acotado a la evidencia: `last_seen` pasa a las 03:18:01.884 (la última arista) y la duración a **514 s**, que es la real. *La extensión de una campaña la fija su evidencia, no lo que pase cerca.*
- **Matiz de lectura:** los contadores de evidencia **no son disjuntos**. `Remote LSASS Process Access Through WinRM` lleva `T1003.001` y `T1021.006`, así que cuenta en dos categorías: 4+4+1 = 9 sobre **8** alertas distintas. Conviene no sumarlos en la memoria sin decirlo.
- **Hallazgo nuevo — el punto ciego del etiquetado ATT&CK.** Toda la correlación multi-etapa se apoya en `technique_ids`, así que una alerta sin etiqueta es invisible para P1 y P2 por construcción. Medido sobre el corpus: **316 de 1.168 alertas (27,1 %) no llevan ninguna etiqueta**, y salen de solo 4 reglas. El matiz importa: **292 de esas 316 (el 92 %) son `Potential Binary Or Script Dropper Via PowerShell`**, la misma regla que en F2 ya se identificó como "una sola acción" (PowerShell descomprimiendo SysinternalsSuite, un fichero por alerta). El daño real son las **8 alertas de `PsExec Service Execution`**: ejecución remota de servicio en el destino, evidencia de P2 de manual, invisible. Aquí no cambia el resultado porque las 4 de `PsExec Service File Creation` sí van etiquetadas, pero en un caso donde la regla sin etiquetar fuera la única evidencia, la campaña no se formaría. **Decisión tomada: no se emparejará por título de regla** —sería sustituir un problema por otro, y es el error simétrico al de `T1570`—; se documenta como limitación medida y se valora rellenar las etiquetas en la pipeline de pySigma, que ya lleva tres desviaciones corregidas y es el sitio natural.
- **Lección de proceso:** los tres errores de ClickHouse eran invisibles a la lectura y aparecieron en los tres primeros intentos de ejecución. Un fichero de 408 líneas de SQL que entra en un commit sin haberse ejecutado **ni una vez** no está terminado, por muy bien documentado que esté.
- **Problemas / pendiente:** sin cambios respecto a la entrada anterior —arreglar el origen del tiempo, recargar con los cuatro motivos acumulados, migrar a `ReplacingMergeTree`, recalibrar las ventanas del escenario—, más el punto ciego del etiquetado. Sigue pendiente **portar P2 a `MATCH_RECOGNIZE`**: el oráculo en batch ya existe, que es justo lo que faltaba para poder preguntarse "por qué no sale lo que ya sé que hay".
- **Archivos tocados:** `detection/patterns/p2_lateral_movement.sql`, `pipeline/normalize/sysmon.py`.

### 2026-09-11 (2) — El origen del tiempo, corregido y medido
- **Con qué/quién:** Claude Code, paso a paso con los comandos ejecutados por Javier.
- **Objetivo:** arreglar el defecto de fondo detectado el 08-09 —apt29 fechado con la hora de **recogida** del colector en vez de con la del evento— y hacer la recarga que ya acumulaba cuatro motivos.
- **El problema, recordado en una línea:** apt29 day1 y day2 no traen `TimeCreated`, y la cadena de `base_event` ponía `@timestamp` **por delante** de `UtcTime`. Como `@timestamp` coincide con `EventReceivedTime`, todo apt29 iba fechado con la hora a la que el colector recibió el evento: mediana 6,2 s de desfase, p95 74,9 s, máximo 101,2 s y **σ 26,7 s**. Lo grave era la σ: los eventos **se reordenaban entre sí**, así que no había offset que restar.
- **Hecho:**
  - **El desfase horario resulta ser derivable del propio evento, y eso es lo que hace viable el arreglo.** `@timestamp` viene en UTC y `EventReceivedTime` en hora local del colector, de modo que su diferencia **es** el desfase de esa zona. Medido sobre day1: **14.400 s exactos = +4,00 h en los 196.081 eventos**, sin una sola excepción. No hace falta tabla de zonas, ni configuración, ni una pasada previa sobre el dataset; se adapta solo al horario de verano y a capturas hechas en otro huso. Los tres campos están además en el **100 %** de los eventos.
  - **Nueva cadena en `event_time()`, por fiabilidad decreciente y medida, no supuesta:** `TimeCreated` → `UtcTime` → `EventTime` + desfase → `@timestamp` como último recurso. Cada eslabón lleva en el docstring la medición que lo justifica.
  - **Validación del tercer eslabón contra el segundo.** `EventTime + desfase` reproduce `UtcTime` en los 143.883 eventos de day1 donde ambos existen: mediana **−0,4 s** y el **94 % dentro de un segundo**, frente a los 6,2 s de mediana del método anterior. Queda una cola del 4,9 % que se desvía más de 5 s (máximo 27 s), que es el retardo entre que Sysmon registra el evento y el log lo escribe.
  - **Comprobación de seguridad antes de tocar nada.** El riesgo era que algún dataset cayera al segundo eslabón sin merecerlo: en las campañas LSASS `UtcTime` va **19 horas** desviado respecto a `TimeCreated` (reloj mal configurado en aquella VM), y usarlo sería desastroso y silencioso. Verificado sobre los 9 datasets del corpus: **fuera de apt29 no existe ni un evento con `UtcTime` y sin `TimeCreated`**, así que ese eslabón nunca se alcanza donde haría daño.
  - **Regresión: cero daño.** LSASS_campaign_02 (42.482 eventos) y el atómico (184) dan **cero diferencias** respecto a las horas anteriores, todos por `TimeCreated`. day1 normaliza sus 194.829 eventos con 194.829 ternas de identidad distintas y ninguno sin marca de tiempo.
  - **Añadido `tfg.time_source`** al evento normalizado: de dónde sale cada marca de tiempo. Permite medir qué fracción del corpus tiene hora exacta y cuál va reconstruida, en vez de tratarlas como si valieran lo mismo. En day1: **73,4 % `UtcTime`** (exacta, con milisegundos) y **26,6 % `EventTime+tz`** (reconstruida, resolución de segundo).
- **La prueba que convence — la inversión de 3 segundos era un artefacto y desaparece.** El escenario documentaba que en el salto a NASHUA el proceso `wsmprovhost.exe` aparecía **antes** que la conexión de red que lo provoca, lo cual es físicamente imposible, y se atribuyó a un retardo de Sysmon. Con la hora corregida la secuencia se endereza sola:

  | | conexión SCRANTON→NASHUA:5985 | proceso `wsmprovhost.exe` | orden |
  |---|---|---|---|
  | antes | 03:09:27.836 | 03:09:24.805 | **imposible** |
  | ahora | 03:09:23.801 | 03:09:23.885 | correcto, 84 ms |

  La causalidad sale bien sin tocar el patrón. Es la mejor evidencia de que la corrección es la buena.
- **Limitación que queda y hay que declarar:** el 26,6 % de los eventos de apt29 —los de Security y PowerShell— tiene resolución de **segundo**, porque `EventTime` no trae más. El orden entre canales por debajo del segundo sigue sin ser fiable. Es una limitación del dato de origen, no del pipeline, pero afecta a cualquier patrón CEP que dependa de ordenar eventos de canales distintos dentro del mismo segundo.
- **Migración de `tfg.events` a `ReplacingMergeTree`.** No bastaba un `ALTER`: en ClickHouse no se cambia el motor de una tabla, las filas ya cargadas no tenían con qué deduplicarse (`record_number` a 0 en todas), y al cambiar `time` cambia el JSON normalizado y con él `event_hash` → `alert_id`, así que había que rehacer **también** `tfg.alerts` o se mezclarían dos identidades del mismo evento. Resuelto con `RENAME` a `_legacy` + tablas nuevas, en `infra/clickhouse/migrations/2026-09-11_identidad_y_tiempo.sql`, con el comando de vuelta atrás escrito en la cabecera. **Las tablas viejas no se borran:** conservan los 3.705.721 eventos —incluidos los 1,22 M atómicos con los que se entrenó ML-1— y los ~100 datasets que no forman parte del corpus reproducible de F3. Migrarlos es decisión aparte.
  - La clave de ordenación **es** la identidad: `(dataset_id, device_hostname, source_channel, record_number)`. Límite conocido y anotado en el DDL: si una fuente no trajera `RecordNumber` ni `EventRecordID`, todos sus eventos colapsarían en uno por (dataset, host, canal), así que toda carga debe verificarse contando contra el fichero de origen.
- **Archivos tocados:** `pipeline/normalize/ocsf_common.py`, `infra/clickhouse/init/01_events.sql`, `infra/clickhouse/migrations/2026-09-11_identidad_y_tiempo.sql`.
- **La recarga, lanzada y a medias al cerrar la ventana.** Migración ejecutada sin incidencias: `tfg.events` y `tfg.alerts` nuevas y vacías, `_legacy` intactas con **3.705.721 eventos** y 1.168 alertas. La normalización del corpus completo terminó —550.494 consumidos, **530.401 normalizados, 96,4 %**— y la detección quedó corriendo con 3 de 6 instancias aún activas. **No se limpia nada al interrumpir:** con `ReplacingMergeTree` sobre la identidad y `alert_id` determinista, relanzar el cargador reescribe en vez de duplicar. Es exactamente el problema del 30-07 —la instancia superviviente reanudaba desde el último *commit* y reprocesaba, dejando 752 filas donde había 741 alertas— y esta migración lo elimina de raíz.
- **Los 20.093 eventos a DLQ NO son una regresión, y conviene que quede escrito por qué.** El 96,4 % asusta al lado del 99,4 % documentado en F2, pero **aquella cifra era solo de apt29 day1**, que no ha cambiado: 194.829 de 196.081 = **99,36 %**. La diferencia la aportan las 7 campañas LSASS, que nunca se habían normalizado en una pasada con el DLQ contado. Comprobado normalizando el corpus entero en local y clasificando cada fallo: **20.093 de 20.093 son `UnmappedEvent`, y cero excepciones de cualquier otro tipo**. La cadena de tiempo no rechaza ni un evento.
  - Los tipos que faltan son concretos y acotados, y valen como lista de trabajo para ampliar el normalizador: PowerShell operacional (10.285), `security 5379` (4.146), Sysmon 22 / consulta DNS (1.502), `application 1001` (897), Sysmon 28 (614), 17 (426) y 26 (375).
- **Pendiente inmediato para la próxima sesión — los dos números que validan todo esto:** al terminar la detección, `tfg.events` debe dar **194.829** filas para day1 (no 1.168.974: prueba de que la identidad deduplica) y `tfg.alerts` debe dar **741** (no 738: prueba de que `event_hash` ya es identidad verdadera, el criterio que quedó anotado el 08-09). Si salieran 738, la identidad no está haciendo su trabajo y hay que pararse ahí.
- **Después:** recalibrar las ventanas de `docs/scenarios/apt29-day1.md` §4 y la extensión de las campañas de P1 y P2, que estaban medidas sobre las horas de recogida; y portar P2 a `MATCH_RECOGNIZE`, que ya tiene su oráculo en batch.

### 2026-09-11 (3) — El dashboard que no se había perdido, y el colapso de identidad que sí
- **Con qué/quién:** Claude Code, paso a paso con los comandos ejecutados por Javier.
- **Objetivo:** recuperar un dashboard de Grafana que parecía haber desaparecido. Acabó destapando un fallo grave en la migración de la sesión anterior.
- **El dashboard no se había perdido.** Los tres provisionados están intactos y sin tocar desde el 25-07. Lo que se recordaba como un cuarto panel es **la carpeta** que los contiene (`is_folder=1` en la base de Grafana), y lo que se recordaba como "un millón de alertas clasificadas por clase" es el panel *2 · Panel de seguridad*: su contador `Eventos totales` marcaba 3,7 M —**eventos, no alertas**— y su tarta agrupa por clase OCSF. Se veía vacío porque la migración de la mañana movió el dato a `tfg.events_legacy`. **No cambió el dashboard, se movió el dato.**
- **Pero al ir a repoblarlo apareció el fallo: las campañas LSASS colapsaron de ~50.000 eventos a CUATRO.** Es exactamente el límite que se había escrito como comentario en el DDL unas horas antes —"si una fuente no trajera RecordNumber ni EventRecordID, record_number valdría 0 y la clave los colapsaría a una fila por (dataset, host, canal)"— junto con la comprobación que había que hacer: contar contra el fichero de origen. **La advertencia se escribió y la comprobación no se ejecutó.** La identidad se verificó sobre apt29 day1 y se extrapoló al resto sin medirlo.
  - Medido ya: **de los nueve datasets del corpus, solo apt29 trae `RecordNumber`** (196.081 de 196.081). Los otros ocho no traen ni `RecordNumber` ni `EventRecordID`. Los 4 eventos que quedaban eran las cuatro combinaciones de canal de su único host.
- **Arreglo: el ordinal de la línea del fichero como identidad de reserva.** `replay_dataset.py` ya calculaba `line_no` en su bucle y lo descartaba; ahora lo propaga como cabecera Kafka, `normalize_job` lo lee y `_to_record_number` lo usa cuando la fuente no da número de registro.
  - **Por qué el ordinal y no un hash del contenido:** las líneas repetidas existen en el origen (53.698 líneas y 50.680 distintas en `LSASS_campaign_01`) y un hash las perdería. El ordinal las preserva y es **reproducible**: leer el mismo fichero produce siempre los mismos valores, que es justo lo que hace que una recarga sobrescriba en vez de duplicar.
  - No hay riesgo de colisión entre ambas fuentes de identidad: un dataset trae `RecordNumber` en todos sus eventos o en ninguno, nunca a medias.
- **Recarga verificada, y esta vez contando contra el origen.** Los nueve datasets con su cifra exacta, **530.401 eventos** en total: day1 194.829, y las campañas 57.054 / 56.017 / 56.003 / 50.755 / 39.415 / 39.059 / 37.085, más los 184 del atómico. Con horas de evento reales, no de recogida.
- **Dashboard nuevo — `4 · Movimiento lateral y grafo de hosts`.** Cubre un hueco evidente: no había ninguna visualización del Pilar A. Grafo de nodos con las aristas dirigidas, tabla con proceso y usuario, cronología por servicio y el mapa IP↔host. **Funciona solo con `tfg.events`**, sin depender de las alertas. Se apoya en dos vistas nuevas (`infra/clickhouse/views/v_red_lateral.sql`) para que el panel no lleve lógica escondida y para no repetir el CTE en cada consulta.
- **Dos errores propios del mismo tipo, que conviene anotar porque la lección es de método y no técnica:**
  1. **Sombreado de alias, repetido.** `max(votos) AS votos` bautiza el agregado con el nombre de la columna de origen y ClickHouse lo rechaza como agregación anidada. Se diagnosticó y corrigió por la mañana en `p2_lateral_movement.sql` y se reprodujo **literalmente** por la tarde al escribir la vista.
  2. **Guarda de direcciones no enrutables, omitida.** El mapa IP↔host de la vista no excluía loopback, así que `::1` recibía votos de todos los hosts, `argMax` se lo adjudicaba al controlador de dominio y el tráfico local de cualquier máquina aparecía como arista hacia el DC. Se detectó porque salían 2 conexiones WinRM `SCRANTON → NEWYORK` que esta misma mañana se había establecido que no existían: las únicas 12 WinRM del día son 8 hacia NASHUA y 4 locales. Corregido, quedan **39 aristas**, que es la cifra exacta de la auditoría, con las 17 de ataque intactas.
  - El patrón común en ambos: **la guarda correcta ya estaba escrita en otro fichero y no se trasladó**. Revisar el fichero hermano antes de escribir uno nuevo cuesta menos que encontrar el fallo después.
- **Problemas / pendiente:** la **detección sigue sin rehacerse**, así que `tfg.alerts` está vacía y los paneles de alertas y campañas no tienen datos. Antes de relanzarla hay que **corregir la clave de particionado de `norm.events`**: `normalize_job.py:96` particiona por `device_hostname` y con tan pocos hosts distintos el 66 % de los mensajes cae en una sola partición (350.118 de 530.401), de modo que el paralelismo no sirve de nada. Particionar por `dataset_id|hostname` preserva el orden que importa —el de (captura, host), que es la unidad con la que correlacionan P1 y P2— y reparte bien. Solo después tendrá sentido verificar el **741**.
- **Archivos tocados:** `pipeline/replay_dataset.py`, `pipeline/jobs/normalize_job.py`, `pipeline/normalize/registry.py`, `pipeline/normalize/ocsf_common.py`, `infra/clickhouse/views/v_red_lateral.sql`, `infra/grafana/dashboards/04-lateral-movement.json`.

### 2026-09-14 — El 741, por fin: particionado por identidad y detección que escala
- **Con qué/quién:** Claude Code, sesión muy guiada, con los comandos ejecutados por Javier.
- **Objetivo:** cerrar lo que quedó a medias el 11-09 —la detección no llegó a terminar— y verificar por fin el **741**, el criterio de identidad pendiente desde el 08-09.
- **Hecho:**
  - **Medir antes de cambiar.** La carga del 11-09 no terminó porque `norm.events` se particionaba por `device_hostname` y el 66 % de los mensajes caía en una sola partición. Se midió el reparto real por clave y se descubrió que el problema no era solo tener pocos hosts: **las dos claves más grandes del corpus colisionaron en la misma partición**. `MKT01.pandalab.com` —que suma cuatro campañas LSASS, 219.829 eventos— y `SCRANTON.dmevals.local` —130.289— cayeron juntas en la partición 1, y sumaban exactamente sus 350.118 mensajes. Las otras cinco particiones cuadraban también al evento con sus claves.
  - **Modelo del particionador, validado antes de usarlo.** Se reprodujo el reparto real con `CRC32 % 6`, primero en Python y luego en ClickHouse, y ambos dieron las seis particiones observadas **sin un solo evento de diferencia**. Con eso las predicciones sobre claves alternativas pasan a ser fiables y no aproximaciones.
  - **La clave propuesta inicialmente no bastaba, y simularla lo evitó.** `dataset_id|hostname` parte MKT01 en cuatro, pero SCRANTON volvía a chocar con PRD01 y NEWYORK: 193.073 mensajes (36,4 %) en una partición, **otra completamente vacía**, ~34 min de detección. Probar formatos de clave hasta que el hash cayera bien habría sido ajustar el particionador a este corpus concreto: sobreajuste, y no se defiende.
  - **La pregunta que había que haberse hecho el primer día: ¿quién necesita ese orden?** Se revisaron los consumidores de `norm.events`. `detect_job` evalúa reglas Sigma evento a evento **sin estado**; `sink_clickhouse` inserta en una tabla que deduplica. **Flink no lee este topic**: los seis jobs de P1 leen `det.alerts`, cuya clave construye `detect_job` por su cuenta a partir del host, y además Flink impone su propio orden (`PARTITION BY dataset, host` + `ORDER BY ts` con marca de agua). **Particionar por host protegía una garantía que no usaba nadie**, y a cambio impedía paralelizar.
  - **Nueva clave: la identidad del evento** (`dataset_id|host|canal|record_number`, en `clave_particion()`). Es determinista —el mismo evento cae siempre en la misma partición—, uniforme **por cardinalidad y no por suerte** (~530.000 valores distintos en vez de 12), y es la misma identidad que la clave de ordenación de `tfg.events`. Simulada: entre 87.948 y 88.629 mensajes por partición, todas en el 16,6-16,7 %. Verificado además que la cadena que construye el código coincide **byte a byte** con la simulada: calculada en Python sobre los 530.401 eventos de los nueve datasets, reproduce las seis cifras de ClickHouse exactas.
  - **Detalle que habría estropeado el resultado en silencio:** los grupos de consumo del 11-09 conservaban sus offsets. Recrear un topic no borra los offsets de los grupos, y `--from-beginning` solo actúa cuando el grupo *no* tiene offset: la detección habría reanudado desde la posición 15.565 de p1 saltándose esos eventos, sin ningún error. Se relanzó con un sufijo de grupo nuevo (`SUFIJO=f3d`).
- **Resultado — la predicción se cumplió al mensaje.** En Redpanda, el `LOG-END-OFFSET` de las seis particiones fue exactamente el simulado: 88.372 / 87.948 / 88.517 / 88.563 / 88.372 / 88.629. Las seis instancias trabajaron a la vez al 95-100 % de CPU, avanzaron a la par y publicaron entre 185 y 215 alertas cada una (el 11-09: entre 8 y 154). Rendimiento conjunto ~630 eventos/s, unas seis veces una instancia sola. **Es un buen ejemplo de diseño guiado por medición**: se predijo el reparto, se validó el modelo contra el reparto antiguo, se implementó y se confirmó en el sistema real.
- **Y el 741:**

  | dataset | ahora | antes | diferencia |
  |---|---|---|---|
  | SDWIN-200501225525 | **741** | 738 | **+3** |
  | LSASS_campaign_01 | 134 | 132 | +2 |
  | LSASS_campaign_03 | 82 | 80 | +2 |
  | LSASS_campaign_02 | 70 | 70 | 0 |
  | LSASS_campaign_05 | 46 | 41 | +5 |
  | LSASS_campaign_04 | 45 | 44 | +1 |
  | LSASS_campaign_07 | 35 | 34 | +1 |
  | LSASS_campaign_06 | 21 | 19 | +2 |
  | SDWIN-201018195009 | 10 | 10 | 0 |

  - **Criterio del 08-09 cumplido.** Las tres alertas de day1 que colapsaban —dos eventos crudos distintos que normalizaban idénticos producían el mismo `alert_id`— reaparecen. **`event_hash` es identidad verdadera.**
  - **Ninguna diferencia negativa.** Las campañas LSASS ganan de 0 a 5 alertas por el mismo mecanismo: sus alertas antiguas se calcularon sin identidad de evento. No se pierde nada que antes existiera; se recupera lo que se fundía.
  - **La cifra documentada era la buena.** El ROADMAP y la memoria dicen 741 desde F2. El 08-09 se estuvo a punto de cambiarla a 738 y se descartó por ser un artefacto de la colisión. Hoy queda confirmado que había que dejarla.
  - Las seis instancias publicaron **1.216** alertas y ClickHouse guarda **1.184** con `FINAL`: las 32 de diferencia son republicaciones en los cortes de confirmación de offsets, absorbidas por `ReplacingMergeTree`. Es el problema del 30-07 —la instancia superviviente reprocesaba y dejaba 752 filas donde había 741 alertas— **resuelto por diseño en lugar de prohibiendo el paralelismo**.
- **Apunte para después:** la marca de agua de Flink es de 30 s. Con las horas de recogida —desfase de hasta 101 s y σ 26,7 s— **no habría bastado** y se habrían descartado eventos como tardíos. Con la hora corregida —mediana de 0,4 s de error— queda holgada. Otro efecto del arreglo del tiempo del 11-09 que conviene medir cuando se relance P1 en streaming.
- **Problemas / pendiente:**
  - **Revalidar P1 (7 de 7) y P2 sobre los datos recargados.** Las alertas de las campañas LSASS han cambiado (+0 a +5) y las horas de apt29 se han corregido. Más evidencia no debería romper la detección de ninguna campaña, pero hay que comprobarlo, no suponerlo. La extensión temporal de las campañas sí cambiará, porque ya no se mide con horas de recogida.
  - Recalibrar las ventanas de `docs/scenarios/apt29-day1.md` §4 con la hora corregida.
  - Portar P2 a `MATCH_RECOGNIZE`.
  - `replay_dataset.py` publica en `raw.host.windows` con su propia clave; no es cuello de botella hoy (la normalización va sobrada), pero conviene revisarla con el mismo criterio.
- **Archivos tocados:** `pipeline/jobs/normalize_job.py`.

### 2026-09-14 (2) — P2 revalidado, y los dashboards contaban de más
- **Con qué/quién:** Claude Code, sesión guiada, con los comandos ejecutados por Javier.
- **Objetivo:** revalidar P2 sobre los datos recargados con la hora corregida y la identidad de evento.
- **P2 se mantiene, y lo que debía moverse se mueve como estaba previsto.** Misma campaña, `SCRANTON → NASHUA`, con **17 aristas**, las mismas 115 alertas absorbidas, evidencia 4/4/1 y confianza 1,0. Lo único que cambia es **cuándo** dice que ocurrió: `first_seen` pasa de 03:09:27.836 a **03:09:23.801** —exactamente la hora corregida que se midió el 11-09 al validar la cadena de tiempo— y `last_seen` de 03:18:01.884 a 03:17:59.493, con la duración en 516 s. La detección del salto no depende del arreglo del tiempo; su fechado sí, y ahora es correcto.
- **Hallazgo: los dashboards contaban un 48 % de más.** Tras volcar el corpus dos veces —el 11-09 y hoy con `--con-eventos`— `tfg.events` tenía **784.823 filas sin `FINAL` frente a 530.401 con `FINAL`**. `ReplacingMergeTree` deduplica en las fusiones, que ClickHouse hace en segundo plano y a su ritmo, y solo había fundido una parte. P2 no se enteraba porque su vista deduplica por su cuenta, pero **los paneles de Grafana consultan sin `FINAL`**, y la vista de movimiento lateral del 11-09 tampoco lo llevaba: daba **65 conexiones en vez de 39**.
  - Es literalmente lo que advertía el comentario del DDL escrito el 11-09 —"para garantía inmediata, consultar con `FINAL`"— y no se aplicó en lo que se escribió después. Tercera vez en tres días que una guarda correcta, ya documentada, no llega al código que depende de ella.
- **Arreglo inmediato:** `OPTIMIZE TABLE ... FINAL` sobre `tfg.events` y `tfg.alerts`. Recuentos exactos al momento: 530.401 eventos, 1.184 alertas, 39 conexiones laterales.
- **Arreglo duradero, en dos piezas:**
  - **El cargador fuerza la fusión al terminar.** Se eligió frente a poner `FINAL` en las ~20 consultas de los dashboards: el pipeline se carga por lotes, así que fusionar una vez al final deja las consultas rápidas y simples, y solo serían inexactas *durante* una carga, que es cuando nadie mira un panel.
  - **Las vistas leen con `FINAL`.** Son lógica de análisis y no deben depender del estado de fusión, igual que la de P2 ya se protegía sola.
- **Comentario desfasado corregido en el cargador.** Advertía de no usar `--con-eventos` porque `tfg.events` contenía los 1,22 M eventos atómicos de ML-1 y "el sink no es idempotente". Desde la migración del 11-09 ninguna de las dos cosas es cierta, y quien lo leyera habría creído que activarlo corrompía el entrenamiento de ML-1. De paso se arregló la consulta de comprobación que el cargador sugiere al terminar, que usaba `docker compose exec` sin credenciales y no habría funcionado.
- **Problemas / pendiente:** revalidar **P1 (7 de 7)** con las alertas nuevas —las campañas LSASS ganaron de 0 a 5 alertas—; recalibrar las ventanas del escenario con la hora corregida; portar P2 a `MATCH_RECOGNIZE`. El `--con-eventos` podría pasar a estar activo por defecto ahora que es seguro, pero cambiar un comportamiento por defecto merece decisión aparte.
- **Archivos tocados:** `scripts/load_f3_corpus.sh`, `infra/clickhouse/views/v_red_lateral.sql`.

### 2026-09-15 — P1 revalidado, y el doble conteo de la métrica estrella
- **Con qué/quién:** Claude Code, sesión guiada, con los comandos ejecutados por Javier.
- **Objetivo:** revalidar P1 sobre los datos recargados (hora corregida, identidad de evento), que era lo único pendiente de la revalidación tras P2.
- **P1 se sostiene sin cambios.** **11 campañas, 7 de 7 variantes de LSASS_campaign, 0 campañas sin evidencia de refuerzo y ratio de reducción 0,991**, idéntico al del 31-07. Las campañas LSASS no se mueven —sus horas vienen de `TimeCreated`, que no se tocó— y las de apt29 siguen siendo SCRANTON ×2 y NASHUA.
  - Se había advertido de un riesgo concreto: las dos campañas de SCRANTON existen porque sus anclas distan más de la ventana de 10 min, y con la hora de recogida los eventos se desplazaban hasta 101 s y se reordenaban. Si ese hueco hubiera estado cerca del umbral, la corrección podía haberlas fundido o partido. **No ocurrió**: el resultado de P1 no dependía de un artefacto de la hora de recogida.
- **Detalle de la resolución temporal.** Las dos campañas de SCRANTON empiezan en `02:56:14.000` y `03:10:22.000`, con los milisegundos a cero: las abre un evento de Security o PowerShell, cuya hora se reconstruye con resolución de segundo (`EventTime+tz`). Los límites de esas campañas los marca la parte menos precisa del dato; es la limitación documentada el 11-09, vista en la práctica.
- **Defecto encontrado — la métrica estrella contaba alertas dos veces.** El total daba **1.186 alertas absorbidas** en un corpus que tiene **1.184**, y day1 daba 743 en un dataset de 741. Imposible sin doble conteo. La causa: las dos campañas de SCRANTON **se solapan** —la primera va de 02:56:14 a 03:14:42 y la segunda de 03:10:22 a 03:22:12—, porque aunque sus anclas estén separadas más de 10 min, cada una absorbe alertas en ±10 min alrededor de las suyas y esas ventanas se pisan. La vista hacía `count()` por campaña y las métricas **sumaban**.
  - **Medido, no supuesto:** 512 alertas en la primera, 116 en la segunda —las cifras exactas de P1, lo que confirma que la absorción es el intervalo `[inicio, fin]`—, **22 en las dos a la vez** y 606 distintas. El total solo delataba 2 porque day1 tiene alertas en NEWYORK y UTICA que P1 no absorbe y dejaban hueco para esconder el resto.
  - **No lo causó nada de esta semana**: la primera campaña ya iba de 02:56 a 03:14 el 31-07. Lleva en el oráculo desde que existe.
- **Decisión: arreglar la métrica, no las campañas.** Asignar cada alerta a una sola campaña (la del ancla más cercana) o fundir las solapadas sería más limpio conceptualmente, pero cambia lo que produce P1 y rompe la reconciliación con Flink del 31-07, que costó una sesión entera. Se optó por:
  - **En la vista**, una columna nueva `ids_absorbidos` con los `alert_id` de cada campaña. Lo que ya existía no cambia.
  - **En las métricas**, contar alertas **distintas** entre campañas con `uniqExactArray(ids_absorbidos)` en vez de sumar, y una columna `contadas_dos_veces` que deja la corrección visible en lugar de esconderla.
- **Resultado:** day1 **721** absorbidas (no 743) con 22 contadas dos veces; total **1.164** (no 1.186); cero dobles en las siete campañas LSASS y el atómico, que tienen una sola campaña por dataset. **El ratio no cambia a tres decimales**: 0,996 en day1 y 0,991 en el total. El titular sobrevive; la columna de absorbidas estaba mal un 3 % en day1.
- **Matiz semántico que conviene declarar en la memoria:** en el oráculo **una alerta puede pertenecer a dos campañas del mismo host**. Se acepta —en un SOC real los incidentes solapados existen—, pero la métrica de reducción la cuenta una sola vez. Queda por comprobar si la versión en Flink tiene el mismo solapamiento: el 31-07 se anotó que Flink acota la campaña a su evidencia en vez de absorber ±10 min (su SCRANTON iba de 03:00 a 03:05), así que probablemente no, pero no está medido.
- **Archivos tocados:** `detection/patterns/p1_credential_theft.sql`, `detection/patterns/p1_metrics.sql`.

### 2026-09-15 (2) — Las ventanas del escenario, con la hora del evento
- **Con qué/quién:** Claude Code, sesión guiada, con los comandos ejecutados por Javier.
- **Objetivo:** recalcular la sección 4 de `docs/scenarios/apt29-day1.md`. De ella salen las ventanas de P1, y todas sus cifras se habían medido con horas de recogida.
- **Las dos cifras de las que depende P1 se sostienen.**
  - **Núcleo** —volcado de la herramienta → acceso a LSASS—: **4 min 47 s**, idéntico al segundo (03:00:29,705 → 03:05:16,654; antes 03:00:30,614 → 03:05:17,687). La ventana de 10 min sigue siendo "el doble del núcleo".
  - **Hueco entre los dos accesos a LSASS**: **13 min 53 s** (antes 14 min 25 s). Sigue por encima de la ventana con **3 min 53 s de margen**, así que las dos campañas de SCRANTON no están separadas por casualidad.
  - **Duración de la campaña**: **26 min 27 s en ambos casos**, exactamente 1.587 s; el inicio se adelanta 1,9 s y el final 1,1 s.
- **Lo que sí cambia:**
  - **Los eventos del final se desplazan mucho más que los del principio.** Casi todo se adelanta 1-2 s, pero lo de las 03:19 en SCRANTON se adelanta **21 s** (`lateral-movement`) y **36 s** (`discovery`). Encaja con un colector que se retrasaba al crecer el volumen, y explica que las duraciones de las tácticas de SCRANTON encojan entre 0,7 y 1,3 min.
  - **Cambia un orden a las 03:19.** Antes el movimiento lateral en SCRANTON (03:19:35) iba *antes* que el segundo volcado de LSASS (03:19:42); ahora el volcado va primero (03:19:09,803) y el movimiento lateral después (03:19:14). Es lo coherente —robar credenciales y luego usarlas—, pero esa alerta tiene hora de resolución de segundo, así que con 4,2 s de diferencia el orden es **muy probable, no seguro**.
  - **Una fila repetida en el bloque de P1**: dos `Potential Credential Dumping Activity Via LSASS` en el mismo milisegundo. No es un error: son dos eventos de acceso a LSASS que antes normalizaban idénticos. Es una de las tres parejas que reaparecieron al pasar de 738 a 741 alertas.
- **La tabla del 31-07 estaba incompleta.** Tenía 17 filas y ahora salen 21. Las cuatro nuevas son de NASHUA (`impact`, `credential-access`, `stealth`, `resource-development`), y se comprobó contra `tfg.alerts_legacy` que **ya existían entonces**: la tabla se montó a mano y se quedó corta. Por eso la sección nueva incluye **las consultas que generan cada tabla**, para que no vuelva a editarse a mano.
- **Nota metodológica corregida.** La sección afirmaba que las marcas de tiempo "no se habían visto afectadas". Era cierto respecto a la deduplicación del 30-07, y **falso** por el motivo descubierto el 08-09. Ahora lo dice así. Además, las horas reconstruidas con resolución de segundo van marcadas con †: son 8 de las 21 primeras alertas por táctica, y marcan los límites de las dos campañas de SCRANTON.
- **Error propio, detectado a tiempo:** la primera consulta de duración midió sobre los **cuatro** hosts, mientras que la tabla antigua solo cubría SCRANTON y NASHUA. El final salía más tarde (03:23:14), cosa que la corrección de hora no puede producir, porque la hora de recogida siempre es posterior a la del evento. Esa imposibilidad fue la pista. Repetida con el mismo alcance y comparada contra `alerts_legacy`: la fila antigua coincide al milisegundo con el documento.
- **❓ Pregunta abierta nueva:** NASHUA tiene **3 alertas de `impact` desde las 02:59:37**, diez minutos **antes** del salto de SCRANTON a las 03:09:23. No están en la cadena del plan, y la campaña P1 de NASHUA arranca a esa misma hora, así que las está absorbiendo. Hasta explicarlas no puede afirmarse que NASHUA entra en juego con el salto lateral.
- **Problemas / pendiente:**
  - **La sección 3 del escenario también está desfasada**, y en un punto es un error de hecho: afirma que "el registro `Initiated=false` revela la IP propia del receptor", que es exactamente la regla que el 09-09 se demostró no fiable (70 votos espurios de NEWYORK). Además, la secuencia del salto de P2 y su "núcleo de 1 min 53 s" están medidos con horas de recogida.
  - Medir si **P1 en Flink** tiene el mismo solapamiento de campañas que el oráculo.
  - Explicar las alertas de `impact` en NASHUA anteriores al salto.
  - Portar P2 a `MATCH_RECOGNIZE`.
- **Archivos tocados:** `docs/scenarios/apt29-day1.md`.

### 2026-09-23 — Base del frontend: grafo del pipeline y observabilidad, sin backend
- **Con qué/quién:** Claude Code. Por decisión de Javier, la instalación de dependencias y la base del frontend las hizo el agente de forma autónoma (solo `npm` dentro de `frontend/`, sin tocar servicios, topics ni tablas).
- **Objetivo:** montar la base del portal (F8) tomando como modelo el de PIDS (`PIDS-Proyecto1/parte4_frontend`), en particular su grafo de arquitectura y el redibujado de los cuadros de Grafana, aunque todavía no haya API a la que conectarlo.
- **Hecho:**
  - **`frontend/`**, con tres secciones: *Situación* (cifras del corpus de F3, las doce campañas del oráculo en batch y el avance por fases), *Grafo del pipeline* (14 piezas con su ficha y sus ficheros del repo) y *Observabilidad* (los cuatro cuadros de `infra/grafana/dashboards` en su rejilla de 24 columnas). Las secciones de fases futuras existen ya como páginas «próximamente» con su fase, para que la navegación final quede fijada desde la base.
  - **El grafo es también el mapa del ROADMAP:** las piezas operativas (F1–F3) van sólidas y las planificadas (CTI, grafo de ataque, priorización, API) en discontinua con su fase. Las aristas llevan el nombre del topic o de la tabla por la que pasa el dato. Un botón simula el replay de apt29 day1 e ilumina los tramos activos hasta los totales medidos.
  - **Tres tipos de panel nuevos respecto a PIDS** porque los cuadros del TFG los usan: tabla, indicador (gauge) y grafo de nodos (el salto SCRANTON → NASHUA con sus 17 aristas y el mapa IP → host).
  - **Verificación:** TypeScript y ESLint limpios, tests en verde (Vitest) y build de producción. Revisión visual con capturas de Chromium headless de las tres secciones y los cuatro cuadros; de ahí salieron tres arreglos (un panel de CPU demasiado bajo que cortaba el eje, ruido excesivo en las series y un porcentaje con punto decimal).
- **Decisiones** (recogidas también en §2):
  - **Stack de PIDS en vez del de ROADMAP F8.1:** React 19 + Vite 8 + Tailwind 4 + shadcn/ui + TanStack Query + Recharts, y el grafo en SVG propio. Cytoscape.js se aplaza al grafo de ataque de F5, que sí tendrá cientos de nodos; Zustand no hace falta aún. Anotado en el ROADMAP.
  - **Paleta gris, no blanca.** Petición expresa de Javier: es una herramienta para SOC, y las superficies blancas y brillantes fatigan la vista en turnos largos y restan protagonismo a los colores de severidad. Ningún plano grande es blanco (fondo `#dde2e8`, tarjetas `#eceff3`), el texto es pizarra y no negro puro, el suave mantiene 5,2:1 de contraste (WCAG AA) y el color intenso se reserva para una escala de severidad propia. Documentado en `frontend/README.md` §Diseño; sustituye al «tema oscuro» que pedía el ROADMAP.
  - **Cada cifra dice de dónde sale.** Todo lo que el portal enseña como «documentado» sale de un único fichero, `src/api/simulado/corpus.ts`, con la referencia de la entrada de bitácora o del fichero donde está medida. Solo las métricas de Prometheus (tráfico, memoria, CPU) son «ilustrativas», y lo pone un chip en cada panel. Lo no documentado se deja vacío en vez de inventarlo: los eventos por campaña LSASS salen como «—» porque la bitácora da la lista sin decir cuál es cuál.
  - **Una sola puerta de datos** (`src/api/`): las páginas consumen hooks de TanStack Query y nunca el simulador, así que conectar la API de F6.3 será cambiar cada `queryFn` por un `fetch`, sin tocar páginas.
- **Comprobación cruzada que salió gratis:** al reunir las cifras en `corpus.ts`, los tests reprodujeron las sumas de la bitácora sin tocar ClickHouse. Las alertas por dataset suman 1.184, y consumidos = normalizados + DLQ (550.494 = 530.401 + 20.093). Además, las campañas de P1 suman 512 + 115 + 116 + 433 + 10 = 1.186, que menos las 22 contadas dos veces da las 1.164 del 15-09. De esa última cuenta se derivan dos cifras que no estaban escritas explícitamente: la campaña P1 de NASHUA absorbe **115** alertas (743 − 512 − 116) y cada campaña LSASS absorbe **todas** las alertas de su dataset (1.164 − 721 = 443 = 433 + 10). Van marcadas como derivadas en el código.
- **Problemas / pendiente:**
  - `npm install` falló con un error interno del resolvedor de npm (`Cannot read properties of null (reading 'edgesOut')`); se sorteó partiendo del `package-lock.json` de PIDS, que ya estaba resuelto con las mismas versiones.
  - Conectar a la API cuando exista (F6.3); `corpus.ts` pasará entonces a ser el oráculo de la primera prueba de integración: la API tiene que devolver esas mismas cifras.
  - Marca definitiva (F8.0): «Ciberconciencia» y el logotipo son provisionales.
  - La tabla «Estado actual» del `README.md` raíz sigue en F2 «en curso» y F3 «pendiente», y §4 de esta bitácora se quedó en el 31-07 salvo la línea del frontend: conviene ponerlos al día en una pasada aparte.
- **Siguiente paso:** retomar F3 donde se dejó (portar P2 a `MATCH_RECOGNIZE`); el frontend no bloquea nada.
- **Archivos tocados:** `frontend/` (nuevo), `docs/ROADMAP.md` (F8.1), `README.md` (estructura).

### 2026-09-23 (2) — Demo de conciencia situacional: ataque simulado y asistente de respuesta
- **Con qué/quién:** Claude Code, de forma autónoma dentro de `frontend/` (Javier fijó que el frontend es un extra del TFG, un boceto para la reunión con la tutora, y que ese trabajo puede hacerse sin guiar).
- **Objetivo:** enseñar cómo se vería la conciencia cibersituacional: qué parte de la organización está atacando el adversario, representado como grafo, con un botón que simula un ciberataque y un asistente que, viendo el ataque en tiempo real, dice qué respuesta inmediata dar para mitigarlo.
- **Hecho:**
  - **Sección `/conciencia`**, que sustituye a la página «próximamente» del grafo de ataque. La organización se dibuja por zonas de red (Internet → perímetro → puestos → servidores → activos críticos) con el área de negocio de cada activo y sus joyas de la corona. Encima se ven los pasos del ataque según ocurren, los que la respuesta impide (tachados, con el motivo) y la ruta más probable hacia la siguiente joya.
  - **Varias organizaciones a la vez**, cada una con su propia simulación: se puede lanzar un ataque en una, cambiar a otra y volver, y la tarjeta de cada una dice si está en calma, bajo ataque, contenida o con el objetivo alcanzado. Hay dos. *Helios Farmacéutica* es **ficticia** y está diseñada para recorrer los tres pilares en un solo ataque: phishing, C2, P1, P2, DCSync, exfiltración de I+D, borrado de copias, sabotaje OT y ransomware. *DMEVALS* es el dominio de **APT29 day1** ampliado: sus pasos hasta las 03:19 son los medidos y están marcados como documentados, y lo posterior es extrapolación ilustrativa.
  - **Asistente de respuesta** con tres piezas: una situación redactada, la gravedad 0–100 **descompuesta en cinco factores** (anticipo del Pilar C) y acciones priorizadas por fase NIST SP 800-61 y táctica D3FEND, cada una con su evidencia y su **coste de negocio**. «Aplicar» cambia el curso del ataque desde ese momento; responder tarde no deshace lo ocurrido.
  - `?t=<segundo>` abre la simulación en pausa en un instante concreto, útil para la reunión: `/conciencia?org=helios&t=62` es justo después del DCSync.
- **Decisiones** (recogidas también en §2):
  - **Las reglas deciden, el LLM solo redacta.** Las acciones las elige un motor de reglas determinista y auditable. El hueco del LLM (con RAG sobre ATT&CK, D3FEND y playbooks, solo inferencia) está preparado en `asistente/redactor.ts` para explicar, nunca para decidir ni inventar cifras. Es una respuesta directa a «¿cómo mantienes la explicabilidad con modelos de por medio?».
  - **La ruta probable es una búsqueda en anchura** sobre la alcanzabilidad de red. En F5 la sustituirá Datalog (MulVAL) con trazabilidad; la interfaz que consume la ruta no cambiará.
  - Toda la lógica son funciones puras sobre (organización, instante, acciones), así que pausar, cambiar de organización o saltar a un segundo es solo volver a evaluar.
  - **Autonomía del agente en `frontend/`:** al ser un extra, el agente puede instalar, compilar y probar sin guiar (anotado en §3). El pipeline sigue siendo paso a paso y los commits los hace Javier.
- **Verificación:** 81 tests (30 nuevos), TypeScript, ESLint y build limpios, más capturas de Chromium headless. Algunos tests comprueban la coherencia de los escenarios: el atacante no se teletransporta (todo salto sigue un enlace de red) y ningún paso se queda sin respuesta propuesta. Las capturas destaparon tres fallos, ya corregidos: líneas que atravesaban tarjetas de la misma columna, un salto de DMEVALS que tapaba a UTICA y, el más importante, un **error de criterio del asistente**, que tras el DCSync priorizaba «blindar BACKUP-01» por delante de restablecer krbtgt. Ahora hay un test que exige que, con el dominio robado, lo primero sea expulsar al atacante.
- **Problemas / pendiente:** los escenarios son guiones fijos; con backend, las campañas saldrán de `det.campaigns`, la ruta de Datalog y la redacción del LLM. Las dos organizaciones pasarán a ser tenants (F8.2).
- **Archivos tocados:** `frontend/src/paginas/conciencia/` (nuevo), `frontend/src/componentes/shell/{navegacion.ts,AppShell.tsx}`, `frontend/src/rutas.tsx`, `frontend/README.md`.

### 2026-10-21 — Portal: modo oscuro, grafo de ataque con React Flow, incidentes, línea temporal, ATT&CK y evaluación
- **Con qué/quién:** Devin (agente de IA en terminal), de forma autónoma dentro de `frontend/` según §3, con las skills `ui-ux-pro-max` y `react-flow` (instaladas a mano, ver su `PROCEDENCIA.md`). Sin tocar el pipeline ni los servicios; sin commits.
- **Objetivo:** mejorar el portal de forma integral para la demo: botón de modo claro/oscuro, explorador del grafo de ataque sobre datos documentados, `/incidentes` y `/attack` (eran «próximamente»), línea temporal de APT29 day1, evaluación con solo lo medido y un asistente que separe hechos, inferencias y recomendaciones.
- **Hecho:**
  - **Auditoría y plan** (`frontend/docs/plan-mejora.md`): punto de partida 81 tests, lint y build limpios, 979 kB de JS cargados de golpe (todas las páginas se importaban de forma estática).
  - **Dos temas.** Claro gris por defecto y oscuro opcional sobre los mismos tokens; ~80 colores fijos repartidos por los componentes pasados a tokens. Preferencia recordada en `localStorage` y aplicada por un script en línea antes del primer pintado (sin parpadeo). Un test mide el contraste de cada par en los dos temas: **el tema claro original ya incumplía AA** en severidad media y alta como texto, el aviso sobre su tinte, las líneas de los dos grafos SVG y el texto suave de la barra lateral; corregido con el ajuste mínimo de luminancia, sin cambiar el tono.
  - **Grafo de ataque** (`/ataque`, React Flow): SCRANTON, NASHUA, NEWYORK y UTICA con su IP y papel, `DMEVALS\pbeesly`, los procesos de cada puerto, las alertas del bloque de P1 y las cuatro campañas de day1. Cada relación dice su fundamento con trazo, icono y texto: **observado** (Sysmon EID 3, alertas), **inferido** (evidencia de campaña, confianza descompuesta) o **hipótesis** (la lectura del escenario «el robo habilita el salto» y el DCSync extrapolado de la demo). Filtros, secuencia temporal en 8 pasos, detalle, teclado y una lista accesible.
  - **Incidentes** (las 12 campañas, sin prioridad inventada), **línea temporal** (con la resolución real de cada hora: † y «orden incierto en el segundo»), **matriz ATT&CK** (capas Navigator reales, agrupadas por familia porque las capas no traen la táctica) y **evaluación** (ML-1 con el control de volumen 0,941 junto al 0,995 y el aviso de las 28 ventanas; precisión, recall, F1, falsos positivos y latencia como «pendiente (F7)», sin números).
  - **Situación** como panel de entrada (accesos, reparto táctica × host, estado del pipeline) y la tarjeta de reducción con su advertencia: **0,991 solo en el alcance de P1, no comparable con 741 → 87**.
  - **Asistente**: hechos observados / inferencias del sistema / recomendaciones / redacción; «Aplicar» dice que solo actúa sobre la simulación. Interfaz de **niveles de autonomía** como demo de la propuesta en estudio (F6.4): 0 y 1 (con confirmación explícita) activos, 2 y 3 deshabilitados, 4 descartado.
  - `npm run sincronizar-datos`: copia a `frontend/src/api/datos/` las dos capas ATT&CK y `ml/anomaly/resultados.json` con su SHA-256 (un test lo comprueba). `frontend/src/api/tipos.ts`: contrato futuro copiado de `build_alert()`, `p1_05_emision.sql` y la vista de P2.
  - Carga diferida por ruta: la portada baja de 979 a **484 kB** de JS (sin Recharts ni React Flow); React Flow (163 kB) solo entra en `/ataque`. Al medirlo apareció que `clsx` arrastraba Recharts entero a la portada (los grupos de rolldown se llevan las dependencias); resuelto con un grupo `utilidades`.
  - Skill del proyecto en `.claude/skills/cybersecurity-dashboard/SKILL.md` (convenciones, temas, esquemas, ATT&CK, React Flow, procedencia, seguridad, accesibilidad, pruebas).
- **Decisiones** (recogidas también en §2):
  - **Diseño del portal:** modo claro gris por defecto + modo oscuro opcional, AA comprobado por test.
  - **Frontend:** React Flow para el explorador del grafo de ataque; **Cytoscape.js sigue reservado para el grafo real de F5**; los grafos SVG que ya funcionaban no se migran.
  - **Procedencia:** las cifras documentadas pueden salir también de copias sincronizadas con huella; lo no documentado se dice («no documentada»), nunca se rellena.
  - Bug corregido en la demo (`simulacion.ts`): una acción aplicada en el mismo instante en que aparecía un paso lo «des-ocurría» (se comparaba con `<=`). Ahora una acción solo afecta a pasos posteriores; el estado de los activos sí refleja lo recién aplicado. Lo destapó la prueba de Playwright.
- **Verificación:** 274 tests en 25 ficheros (81 anteriores + 193 nuevos: tema, contraste de los dos temas, construcción del grafo desde `corpus.ts`, filtros, orden, secuencia, horas, huellas de datos y páginas), ESLint y build limpios. **Playwright** (1.63.0, con el Chromium que ya estaba en caché): 19 pruebas en 1280, 1440 y 1920 px (navegación sin errores en consola, tema recordado y sin parpadeo, filtros y selección del grafo con ratón y teclado, demo, peso de la portada, sin desbordamiento horizontal) y capturas de las diez pantallas en los dos temas, revisadas una a una.
- **Problemas / pendiente:**
  - Faltan datos que no están documentados: las 741 alertas de day1 una a una, la hora de cada una de las 17 aristas de P2 y la confianza de las campañas P1 de apt29. Consultas de exportación propuestas en `frontend/README.md` §Datos (las ejecuta Javier).
  - La capa ATT&CK observada es del 28-07 (antes de las campañas LSASS y de la recarga del 14-09); `T1685`/`T1685.001` siguen sin verificar. Para agrupar por táctica haría falta el catálogo de ATT&CK v19.
  - `npm audit`: 11 avisos en dependencias que ya estaban (cadena de `shadcn` y `vite`); ninguno de las nuevas.
  - §4 de esta bitácora sigue desfasada (se quedó en el 31-07); no se ha tocado en esta sesión.
- **Siguiente paso:** revisar el portal en los dos temas antes de la reunión; si interesa, exportar los datos de ClickHouse propuestos para que la línea temporal y el grafo enseñen todas las alertas.
- **Archivos tocados:** `frontend/` (tema, `src/api/{ataque,incidentes,cronologia,attack,evaluacion,tipos}.ts`, `src/api/simulado/{corpus,grafoAtaque,incidentes,cronologia,attack,evaluacion}.ts`, `src/api/datos/`, `src/paginas/{ataque,incidentes,cronologia,attack,evaluacion}/`, `src/paginas/{situacion,conciencia,grafo,observabilidad}/`, `src/componentes/{tema,datos,shell}/`, `src/estilos/`, `rutas.tsx`, `paginasDiferidas.tsx`, `vite.config.ts`, `index.html`, `e2e/`, `playwright.config.ts`, `scripts/sincronizar-datos.mjs`, `docs/plan-mejora.md`, `README.md`, `package.json`, `package-lock.json`, `.gitignore`), `.claude/skills/cybersecurity-dashboard/SKILL.md`, `BITACORA.md`.

### 2026-10-21 (2) — Exportaciones de ClickHouse para el portal y T1685 verificado
- **Con qué/quién:** Claude Code, con autorización expresa de Javier para levantar ClickHouse y ejecutar las consultas.
- **Objetivo:** dar al portal los datos medidos que le faltaban (alertas de day1 una a una, aristas de P2 con hora, confianza de las campañas P1 de apt29) y el catálogo de ATT&CK para agrupar la matriz por táctica.
- **Hecho:**
  - Comprobado antes de exportar que el almacén conserva el corpus: `tfg.events FINAL` = 530.401 y `tfg.alerts FINAL` = 1.184.
  - Seis ficheros en `eval/portal/` (detalle, comprobaciones y comandos para regenerarlos en su `README.md`): las **741** alertas de day1 (medium 413, high 263, low 55, informational 10), las **17** aristas de P2 (5985 ×4, 445 ×8, 135 ×5, de 03:09:23.801 a 03:17:59.493: cuadran con el 14-09), las 11 campañas de `tfg.p1_campanas`, la campaña de `tfg.p2_campanas`, las técnicas observadas sobre el corpus actual y un extracto del catálogo ATT&CK v19.
  - **Confianza de las campañas P1 de apt29**, que no estaba documentada: SCRANTON 02:56 = 0,85; NASHUA = 0,80; SCRANTON 03:10 = 0,65.
  - **Técnicas observadas en el corpus actual: 47**, frente a las 34 de la capa de F2 (28-07), que solo cubría apt29 day1 y el atómico. Las dos cifras son ciertas para su alcance; la de 34 sigue siendo el resultado de F2.
  - **`T1685` verificado, pendiente desde el 27-07:** existe en ATT&CK v19 como *Disable or Modify Tools* (táctica `defense-impairment`) y `T1685.001` es *Disable or Modify Windows Event Log*. Encaja con la reorganización de v19 (`defense-evasion` dividida en `stealth` y `defense-impairment`). Las 300 técnicas potenciales y las 47 observadas están todas en el catálogo v19.
- **Problemas / pendiente:** la consulta 2 propuesta en `frontend/README.md` fallaba por **sombreado de alias** (`IPv6NumToString(dst_ip) AS dst_ip` hacía que el `WHERE dst_ip = toIPv6(...)` comparara una cadena con una IPv6): el mismo error documentado el 11-09, por cuarta vez. Corregida en `eval/portal/README.md`; falta corregirla en el README del frontend. ClickHouse queda levantado.
- **Siguiente paso:** que el portal use estos ficheros (prompt de mejoras de diseño del 21-10).
- **Archivos tocados:** `eval/portal/` (nuevo), `BITACORA.md`.

### 2026-10-21 (3) — Portal, ronda 2: datos exportados, asistente que no ejecuta, copiloto, carriles y navegación
- **Con qué/quién:** Devin (agente de IA en terminal), de forma autónoma dentro de `frontend/` según §3, con las skills `ui-ux-pro-max`, `react-flow` y la del proyecto. Sin tocar servicios; sin commits.
- **Objetivo:** incorporar las exportaciones de `eval/portal/` (entrada 21-10 (2)) y hacer las diez mejoras de diseño del prompt de la ronda 2, más el copiloto con RAG preparado.
- **Hecho:**
  - **Datos**: `npm run sincronizar-datos` copia los seis ficheros nuevos (los `.jsonl`, validados línea a línea; huellas y filas comprobadas por test) y `src/api/exportaciones.ts` los carga bajo demanda. Al cruzarlos con lo copiado a mano salieron tres títulos de regla que no coincidían con los reales (corregidos en `corpus.ts`). T1685 deja de estar «sin verificar»; las 12 campañas tienen host, ventana y confianza (las de apt29: 0,85 · 0,80 · 0,65, y los factores presentes reproducen exactamente la confianza exportada); y donde aparecen las técnicas observadas se dice cuál es la cifra: **47 en el corpus actual (21-10) o 34 en la capa de F2 (28-07)**.
  - **`/respuesta`**: asistente que propone y no ejecuta (técnica ATT&CK → acción NIST SP 800-61 y D3FEND, con porqué y coste, evidencia de las alertas y aristas reales), con HECHOS / INFERENCIAS / RECOMENDACIONES y la procedencia por bloque; sin botón «Aplicar», solo «copiar como plan». El panel de `/conciencia` pasa a ser un resumen con enlace.
  - **`/copiloto`**: proveedor local (determinista, respuesta por partes) y proveedor LLM con RAG declarado pero no disponible; el código hace cumplir las cuatro reglas (sin acciones, cita en toda afirmación, una organización por conversación, ningún LLM desde el navegador). Diseño en `frontend/docs/copiloto-rag.md` (base vectorial por empresa aislada en el servidor, citas verificables, defensa frente a instrucciones escondidas en los registros, evaluación sin cifras inventadas).
  - **Grafo de ataque en carriles** por host con el tiempo de izquierda a derecha (función pura testeada), las 17 conexiones con su hora, zoom semántico, etiquetas al pasar, minimapa plegable, «Reproducir ataque» y atribución de React Flow visible.
  - **Portada SOC** en 1440 × 900 (actividad por minuto, severidad, mapa de calor táctica × host, campañas) y `/proyecto`; **línea temporal real** (741 marcas, brush, lista sincronizada); **incidentes** en maestro-detalle sin columna de prioridad; **matriz ATT&CK por táctica** con el catálogo v19; **Ctrl/Cmd + K**, barra superior y filtros que sobreviven a ir y volver; **Observabilidad** más densa; **menos texto** («Cómo leer esta página»).
- **Decisiones:**
  - Sin dependencias nuevas: la paleta de comandos es propia (no `cmdk`) y los gráficos de la portada y de la línea temporal son HTML/SVG (la portada sigue sin cargar Recharts ni React Flow).
  - No se dibujan umbrales ni tendencias que los datos no tengan: ninguna serie de los cuadros de Grafana define umbrales.
  - «Oráculo» deja de aparecer en el texto visible: «detector P1/P2 en lote».
- **Verificación:** 368 tests unitarios en 34 ficheros (274 anteriores, varios adaptados a las pantallas nuevas), ESLint y build limpios; Playwright: 37 escenarios en verde en 1280, 1440 y 1920 px (2 saltos previstos), capturas en los dos temas revisadas.
- **Problemas / pendiente:** la portada descarga el chunk de las 741 alertas (302 kB, 44,6 kB con gzip) para agregarlas en el navegador; con la API lo hará ClickHouse. Las campañas LSASS no tienen alertas una a una exportadas. `npm audit` sigue con los 11 avisos de dependencias anteriores.
- **Siguiente paso:** revisar el portal antes de la reunión y, si se valida el copiloto, decidir la base vectorial (§2).
- **Archivos tocados:** `frontend/` (src/api: exportaciones, respuesta, busqueda, attack, cronologia, situacion, incidentes, ataque, simulado/{actividad,campanas,attack,incidentes,grafoAtaque,corpus}; src/paginas: respuesta, copiloto, proyecto, ataque, cronologia, incidentes, situacion, attack, observabilidad, conciencia; src/componentes: shell, datos; estilos; e2e; scripts; docs/{copiloto-rag,plan-mejora}.md; README.md), `.claude/skills/cybersecurity-dashboard/SKILL.md`, `BITACORA.md`.

### 2026-10-21 (4) — Portal, ronda 3: Copiloto en panel lateral, modo presentación y fallos visuales
- **Con qué/quién:** Claude Code. El agente del frontend se quedó sin uso a mitad de la ronda; la terminó otra sesión, dentro de `frontend/` y sin tocar servicios.
- **Objetivo:** cerrar la ronda 3 (`prompt-agente-frontend-v4.md`): fallos visuales, portada más ligera, Copiloto en panel lateral y modo presentación para la reunión con la tutora.
- **Hecho:**
  - **Estado al retomarlo:** el agente había dejado hechos los agregados de la portada, el panel del Copiloto (estado compartido, vigía en diferido, cuatro detectores de señales débiles, «Preguntar al Copiloto sobre esto» en incidentes, grafo y línea temporal) y las correcciones de la tabla de incidentes, del eje de la línea temporal y del encuadre del grafo. Su última batería daba **35 fallos**, pero eran *timeouts* por carga (34 s frente a 5 s, con Playwright corriendo a la vez): sin carga pasaban los 383.
  - **Fallo nuevo encontrado y corregido:** con el Copiloto abierto a 1440 px, el panel empujaba el contenido hasta dejarlo en unos 800 px y la tabla de incidentes volvía a cortarse; la barra superior se descolocaba. Ahora el panel **solo empuja si deja al menos 1.000 px** (si no, se superpone) y la barra superior se adapta con consultas de contenedor. Con su test y su e2e.
  - **Modo presentación** (ROADMAP F8.4): 8 pasos, del problema a la demo; se inicia desde Ctrl+K o con `?presentacion=1`, ← → y Esc. Resalta el elemento de cada paso y abre el Copiloto en el suyo. **Ninguna cifra del guion está escrita a mano**: un test reconstruye cada número desde `corpus.ts` y los resultados de ML-1. Para ello se añadieron a `corpus.ts` la duración de la campaña (1.587 s) y la regla dominante (292 alertas), comprobadas contra la exportación del 21-10.
  - Escala de tiempo del grafo de ataque compactada (46 → 34 px por minuto) para que con todo el día a la vista se lea algo mejor.
  - **Resultado:** 396 tests unitarios en 37 ficheros, ESLint y build limpios; Playwright 52 en verde (2 saltos previstos) en 1280, 1440 y 1920 px. Portada: **462 kB** de JS (816 kB en la ronda 2).
- **Decisiones:**
  - El Copiloto sale de la barra lateral: se abre desde la barra superior (Ctrl/Cmd + I) y `/copiloto` queda como su vista a pantalla completa.
  - **Señales débiles: avisan, no alertan.** No cambian la severidad de nada, llevan su umbral y sus citas y se pueden descartar (coherente con el papel de ML-1).
- **Idea nueva, anotada (no implementada):** **mapa mundial en tiempo real del origen y el destino de las alertas.** Con el corpus actual no hay nada que geolocalizar (todas las IP son privadas de laboratorio: 10.0.x.x y el atacante en 192.168.0.4), así que hoy solo podría ser ilustrativo. Para que sea real: IP públicas (capturas con tráfico a Internet o IOC de la CTI de F4), GeoIP local en el servidor (nunca un servicio de terceros desde el navegador) y el WebSocket de F6.3. Además, la geolocalización dice dónde está la IP, no el atacante. Anotado en `frontend/docs/plan-mejora.md` §8, en el README del frontend y en ROADMAP F8.3.
- **Problemas / pendiente:** el grafo de ataque con todo el día a la vista sigue teniendo texto pequeño (el detalle se ve con «Reproducir ataque» y el zoom). §4 de esta bitácora sigue desfasada.
- **Siguiente paso:** guardar la ronda (`save.sh`), ensayar la presentación antes de la reunión y volver al núcleo (P2 en Flink, P3/P4, falsos positivos).
- **Archivos tocados:** `frontend/` (`src/componentes/presentacion/` nuevo, `src/copiloto/estado.ts` y `estado.test.ts`, `src/componentes/shell/{AppShell,BarraSuperior,comandos}`, `src/api/simulado/corpus.ts`, `src/paginas/ataque/carriles.ts`, `src/estilos/globales.css`, `e2e/portal.spec.ts`, `README.md`, `docs/plan-mejora.md`), `.claude/skills/cybersecurity-dashboard/SKILL.md`, `docs/ROADMAP.md`, `BITACORA.md`.


### 2026-10-21 (5) — Mapamundi animado en el boceto del frontend
- **Con qué/quién:** sesión de desarrollo del frontend autorizada por Javier, dentro del alcance de F8.
- **Objetivo:** añadir un mapa mundial donde ver de qué parte a qué parte del mundo viajan las alertas, animadas y en directo en el boceto.
- **Hecho:**
  - Nueva sección **Demo → Mapa mundial**, ruta /mapa, también disponible en Ctrl+K. Cabecera y detalle identifican de forma explícita el flujo geográfico ficticio de Helios: ninguna coordenada se deduce de las IP privadas del corpus.
  - SVG con 177 geometrías de Natural Earth, guardadas localmente con su fuente y SHA-256. d3-geo calcula la proyección y las rutas geodésicas, recortadas en el antimeridiano para que el salto del Pacífico no atraviese Europa. Script manual actualizar-cartografia.mjs para regenerar el fichero; no se descarga cartografía al abrir la página.
  - Partículas del origen al destino y anillo de llegada, reloj local con pausa real, velocidades 1×/2×/4×, reinicio y suspensión al ocultar la pestaña. Solo transform y opacity por fotograma, sin renders de React por fotograma.
  - Filtros por severidad y país en la URL, indicadores sobre sesenta segundos y lista reciente acotada. Seleccionar una alerta fija su detalle mientras llegan nuevas. Zoom y arrastre, tabla alternativa y selección por teclado; movimiento reducido con flechas estáticas.
  - Carga diferida de geografía y datos. Al inspeccionar el build se detectó que el grupo genérico de d3 arrastraba Recharts al mapa; corregido separando geografia y moviendo d3-array/internmap al grupo pequeño compartido.
- **Decisiones:** el tiempo real del boceto es un flujo local ilustrativo. El tiempo real de producción conserva sus requisitos: IP públicas, GeoIP en el servidor y flujo de alertas de F6.3. No se ha creado backend ni simulado un WebSocket. La ubicación de una IP no atribuye el ataque a un país.
- **Verificación:** 422 pruebas unitarias en 40 ficheros, lint y build correctos. Playwright: 64 correctas y 2 saltos previstos, con doce comprobaciones nuevas del mapa en 1280, 1440 y 1920 px. Animación real, pausa, filtros, detalle estable, zoom, teclado, movimiento reducido, ausencia de peticiones externas y carga diferida; capturas de los dos temas revisadas. Contraste de texto y rutas activas sobre el mapa añadido a la comprobación AA.
- **Problemas / pendiente:** integrar telemetría geolocalizable cuando exista; este mapa no cambia el estado de F3, F5 ni F6. Se mantienen los once avisos anteriores de npm audit.
- **Archivos tocados:** frontend/src/api/mapa.ts, frontend/src/api/simulado/mapa.ts, frontend/src/paginas/mapa/, navegación y rutas del portal, frontend/vite.config.ts, frontend/src/estilos/contraste.test.ts, frontend/e2e/mapa.spec.ts, frontend/scripts/actualizar-cartografia.mjs y dependencias; frontend/README.md, frontend/docs/plan-mejora.md, skill del portal, docs/ROADMAP.md y BITACORA.md.

### 2026-10-24 — Portal, ronda 4: maqueta 3D, grafo de ataque legible, logotipo y menos adorno
- **Con qué/quién:** agente de IA en una sesión remota, de forma autónoma dentro de `frontend/` según §3, con la skill del proyecto. Por petición expresa de Javier, esta vez el agente hizo los commits y el push, a la rama `frontend` de los dos repositorios y solo a su nombre (hook de autoría activado). Sin tocar servicios.
- **Objetivo:** cuatro peticiones de Javier: (1) la maqueta 3D de la organización en la demo de conciencia situacional; (2) cambiar el logotipo por el suyo; (3) quitar todo lo que pareciera interfaz hecha en serie; (4) arreglar el grafo de ataque: «todo está muy junto, con mucho texto, y cuando sigue el camino es muy complicado seguirlo».
- **Hecho:**
  - **Grafo de ataque.** El eje deja de ser lineal en minutos: cada momento con evidencia es una columna, con su hora encima y «+N min» entre columnas lejanas. Lo simultáneo del mismo host se apila y lo simultáneo en hosts distintos comparte columna. Con eso, todo el día cabe a un zoom legible (~0,8 en 1440 px, antes ~0,4). Los diez pasos de la secuencia llevan su número sobre el lienzo, en el proceso que conecta o, si no hay, en la alerta. Debajo hay un recorrido con los diez pasos y su hora, en el que un clic lleva a cada paso. Al reproducir, la cámara no se mueve si el grafo se lee entero. El detalle pasa a un panel sobre el lienzo que solo aparece al elegir algo. Además: menos texto por tarjeta, flechas de conexión verticales desde su proceso, evidencia anclada encima de su tarjeta, filtros en una fila y el tráfico de dominio de fondo oculto por defecto.
  - **Maqueta 3D** (three.js 0.186.1 + React Three Fiber 9.8.2, chunk `tresd` de ~245 kB con gzip, solo al elegir 3D). Las zonas son plataformas escalonadas, de Internet a los activos críticos, y cada activo es una pieza con el color de su estado. Los pasos del ataque se dibujan como arcos, los impedidos en gris con ✕ y la ruta probable en puntos ámbar. La escena sale de `maqueta.ts`, que es pura y tiene tests: no hay lógica nueva, es otra forma de pintar `evaluar` y `rutaProbable`. La vista 2D sigue por defecto y es la accesible. Las etiquetas de la maqueta son botones que abren la misma ficha que en 2D. Sin WebGL, la opción 3D no se ofrece.
  - **Logotipo**: el de Javier, redibujado en SVG para la barra lateral y el favicon. La imagen original queda de referencia en `frontend/docs/marca/`.
  - **Sobriedad**: los textos aguantaban; lo que sobraba eran detalles de forma. Se quitaron el radio grande, las bandas de color a la izquierda de las tarjetas, los iconos de «chispas» y robot para un motor de reglas, el efecto cristal y los avisos «no ejecuta acciones» repetidos dos o tres veces por pantalla. «Cómo leer esta página» pasa a llamarse «Notas».
- **Decisiones:** las de §2 (filas Frontend y Diseño del portal).
- **Verificación:** 416 tests unitarios en 38 ficheros, ESLint y build limpios, y Playwright con 58 pruebas en 1280, 1440 y 1920 px. Las pruebas nuevas cubren la maqueta 3D con WebGL real (elegirla, abrir la ficha, que se recuerde y capturas en los dos temas) y sin WebGL.
- **Problemas / pendiente:**
  - Lanzar Chromium con `--use-angle=swiftshader` hacía que crear el contexto WebGL pasara de 18 a 664 ms. La comprobación de WebGL bloqueaba la navegación y una prueba vencía. Se quitaron las opciones y la comprobación pasa a hacerse después de pintar.
  - Las skills `ui-ux-pro-max` y `react-flow` no estaban en esta sesión (viven en `~/.claude/skills` del portátil); se usó solo la del proyecto.
  - Unir la rama `frontend` a `main` en los dos repositorios cuando Javier lo revise.
- **Siguiente paso:** revisar el portal en la rama `frontend` y volver al núcleo (P2 en Flink, P3/P4, falsos positivos).
- **Archivos tocados:** `frontend/` (src/paginas/ataque, src/paginas/conciencia: `maqueta.ts`, `Maqueta3D.tsx`, `webgl.ts`; src/componentes/shell; src/estilos/globales.css; e2e; vite.config.ts; package.json; README.md; docs/marca), `.claude/skills/cybersecurity-dashboard/SKILL.md`, `docs/ROADMAP.md`, `BITACORA.md`.

### 2026-10-24 — Portal, ronda 4 (segunda vuelta): maqueta 3D realista, cámara que sigue el ataque y panel «Por qué»
- **Con qué/quién:** agente de IA en una sesión remota, igual que la entrada anterior: autónomo dentro de `frontend/` según §3, con la skill del proyecto; commits y push a la rama `frontend` de los dos repositorios, solo a nombre de Javier. Sin tocar servicios.
- **Objetivo:** petición de Javier sobre la maqueta 3D: más realista, mucho más espaciada, un diseño distinto y trabajado para cada tipo de componente (puesto, servidor, base de datos…) y dos formas de verla: que la cámara acompañe la propagación del ataque dejando ver alrededor, o una vista general que gire en círculo, que se pueda mover y en la que pinchar un componente explique por qué está amenazado o por qué saltó la alerta.
- **Hecho:**
  - **Espacio**: cada zona es una sala con suelo técnico, mampara de cristal y canto de luz, separadas por un pasillo; los activos, con mucho más aire entre sí. Los cables de red bajan o suben de sala por el pasillo en vez de cruzar el aire en diagonal.
  - **Un modelo por tipo**, reconocible por su silueta: puesto (mesa, monitor, teclado, torre y silla), rack de servidor, controlador de dominio (dos racks y una llave), base de datos (discos apilados), librería de cintas, servidor web (con globo), cortafuegos/VPN (candado), correo (sobre), industrial en tres variantes (armario PLC con baliza, rack SCADA, consola HMI) y el atacante. El estado se ve en los LED, las pantallas y las balizas, y alrededor de la pieza (halo, anillo de riesgo, jaula de aislado, cúpula de protegido, objetivo de la ruta). Sombras suaves, reflejos de estudio y niebla.
  - **Dos modos de cámara.** «Vista general»: la maqueta gira despacio, se puede mover y acercar a mano, y el giro se para al tocar o con su botón. «Seguir el ataque»: lanza la simulación y la cámara encuadra cada paso desde arriba y delante, con distancia para ver los alrededores; al acabar vuelve a la general. Con `prefers-reduced-motion` no hay giro ni vuelos.
  - **Panel «Por qué»** al pinchar un activo, calculado por una función pura con tests (`explicacion.ts`). Recoge qué pasos del atacante lo alcanzaron (hora, técnica, desde dónde y con qué cuenta) y **qué lo detectó** (patrón P1/P2 y alertas Sigma). También qué hizo el atacante desde él, qué vecino comprometido lo amenaza, la ruta probable, la respuesta aplicada y lo que impidió. Cada motivo lleva su procedencia (documentado o ilustrativo).
  - **Pantalla completa** con Esc para salir.
  - **Rendimiento**: los modelos se fusionan por material, la escena solo se rehace cuando cambia algo visible y, si los fotogramas van lentos (sin GPU), pasa a un «modo ligero» con aviso.
- **Decisiones:**
  - El reloj de la simulación suma el **tiempo real transcurrido** (tope 2 s por tic) en vez de 250 ms fijos. Con la página ocupada pintando, los tics llegaban tarde y la simulación se frenaba; ahora la 3D avanza igual que la 2D.
  - El giro de la vista general es la única animación en bucle del portal: es una petición expresa, se puede parar y no existe con movimiento reducido.
- **Verificación:** 422 tests unitarios en 39 ficheros, ESLint, TypeScript y build limpios. Playwright: 62 pruebas pasan en 1280, 1440 y 1920 px (4 se saltan a propósito: el peso y el giro se miden en un solo ancho). Las pruebas nuevas cubren el porqué de DC01 y su ficha, «Seguir el ataque» con la simulación en marcha, la pantalla completa y Esc, y el giro que se para con su botón (con movimiento normal).
- **Problemas / pendiente:**
  - Sin GPU (el Chromium de las pruebas) la maqueta va a unos 15 fotogramas por segundo en modo ligero. Con GPU no debería activarse; queda comprobarlo en el portátil.
  - En el hueco de la página, con la maqueta entera, los modelos se ven pequeños: el detalle luce a pantalla completa o siguiendo el ataque.
  - Un test de la presentación iba a 4,1 s con límite de 5 s (recorre la página del grafo de ataque); se le dio un límite de 15 s.
  - Al revisar las capturas, la cámara de «Seguir el ataque» se pegaba demasiado a la pieza en los pasos locales (un volcado de LSASS en un solo equipo): ahora se queda a 16 unidades como mínimo, con la sala de alrededor a la vista.
  - Unir la rama `frontend` a `main` cuando Javier lo revise.
- **Siguiente paso:** revisar la maqueta en el portátil (con GPU) y volver al núcleo (P2 en Flink, P3/P4, falsos positivos).
- **Archivos tocados:** `frontend/src/paginas/conciencia/` (`maqueta.ts`, `Maqueta3D.tsx`, `modelos3d.tsx`, `paleta3d.ts`, `explicacion.ts`, `PanelPorQue.tsx`, `ProveedorSimulaciones.tsx`, `PaginaConciencia.tsx` y tests), `frontend/src/estilos/globales.css`, `frontend/e2e/portal.spec.ts`, `frontend/README.md`, `.claude/skills/cybersecurity-dashboard/SKILL.md`, `docs/ROADMAP.md`, `BITACORA.md`.

### 2026-10-24 — Portal, ronda 4 (tercera vuelta): trazas vivas en 2D y el mundo en mapa 2D y globo 3D
- **Con qué/quién:** agente de IA en una sesión remota, como las entradas anteriores; commits y push a la rama `frontend` de los dos repositorios, solo a nombre de Javier. Sin tocar servicios.
- **Objetivo:** peticiones de Javier en esta vuelta: tomar como base los diseños 3D de una página de referencia (una ciudad isométrica de línea), mantener el 2D con un botón para elegir, animar más las trazas del ataque y tener la Tierra en 3D y en 2D.
- **Hecho:**
  - **Probado y descartado por Javier:** una maqueta isométrica de línea dentro de una ciudad (calles, coches, edificios, árboles) y una planta 2D de arquitectura. Su decisión: nada de ciudad; la maqueta 3D se queda como en la segunda vuelta, con **cada zona en su plataforma separada** («no tienen por qué estar en el mismo sitio físico y así se entiende mejor»), y el 2D con su **diseño original**. No queda nada de ese intento en el código.
  - **Trazas vivas en el grafo 2D**: cada paso se dibuja al llegar; mientras la simulación corre, por los pasos ocurridos fluye un trazo claro, una cabeza recorre el último salto y la joya a la que va la ruta probable late. En pausa no se mueve nada; con movimiento reducido, tampoco.
  - **El mundo** (botón «Sede | Mundo» junto a «2D | 3D»): de dónde viene y adónde va el ataque, con los pasos que cruzan la frontera de la organización (correo de entrada, mando y control, exfiltración). **Mapa 2D** (SVG con d3-geo, proyección Natural Earth, arcos por el círculo máximo) y **globo 3D** en el estilo de la maqueta, con trazas igual de vivas (crecen al llegar, cometas, extremos que laten). Ubicaciones **ilustrativas** y dichas así: el corpus solo tiene IP privadas de laboratorio y lo que se pinta es la ubicación de la IP, no la del atacante. El mapamundi sale de Natural Earth 1:110m con un script (`npm run generar-mapamundi`) que anota origen y huella.
- **Decisiones:** sin decorado urbano en ninguna vista; la maqueta 3D, con zonas separadas; la idea del mapa mundial de §2 pasa a demo ilustrativa (para que sea real siguen haciendo falta IP públicas, GeoIP en el servidor y el WebSocket de F6.3).
- **Verificación:** 434 tests unitarios, ESLint y build limpios; Playwright 68 pruebas en 1280, 1440 y 1920 px (4 se saltan a propósito). Nuevas: el mundo en 2D y 3D con sus conexiones y la nota de procedencia, y las trazas que se mueven con el ataque en marcha y se paran en pausa.
- **Problemas / pendiente:**
  - Javier prefiere el **mapa mundial 2D de la «versión actual»** (con cifras arriba, «Demo en directo», filtros de severidad y país y muchos arcos), que no está en los repositorios del TFG; probablemente en PIDS-Proyecto2. El sistema de permisos de la sesión no dejó adjuntar ese repositorio. Hasta que se traiga, «Mundo · 2D» es el mapa nuevo.
  - Unir la rama `frontend` a `main` cuando Javier lo revise.
- **Siguiente paso:** traer el mapa 2D de Javier a «Mundo · 2D» y volver al núcleo (P2 en Flink, P3/P4, falsos positivos).
- **Archivos tocados:** `frontend/src/paginas/conciencia/` (`GrafoOrganizacion.tsx`, `PaginaConciencia.tsx`, `globo.ts`, `Globo3D.tsx`, `MapaMundi2D.tsx`, `PanelConexiones.tsx`, `modelo.ts`, `organizaciones/`, `globo/mapamundi.json` y tests), `frontend/scripts/generar-mapamundi.mjs`, `frontend/src/estilos/`, `frontend/e2e/portal.spec.ts`, `frontend/package.json`, `frontend/README.md`, `frontend/docs/plan-mejora.md`, `.claude/skills/cybersecurity-dashboard/SKILL.md`, `docs/ROADMAP.md`, `BITACORA.md`.

### 2026-10-24 — Portal: la rama `frontend` a `main`, unificada con la versión anterior
- **Con qué/quién:** Claude Code, por indicación de Javier (llevar la rama a `main`, traerla a local y no perder nada de la versión anterior).
- **Hecho:**
  - La rama `origin/frontend` (3 commits del 24-10, firmados por Javier: ronda 4 con maqueta 3D, grafo de ataque por columnas, logo y sobriedad; maqueta realista con cámara que sigue el ataque y panel «Por qué»; trazas vivas en 2D y el mundo en mapa 2D y globo 3D) entró en `main` por **avance rápido** y se subió (`f08eaee..6c3a252`), a petición expresa de Javier. Sin commits nuevos ni atribuciones.
  - En local había trabajo sin guardar del 21-10: la página **«Mapa mundial» (`/mapa`)**, que un agente dejó tras la ronda 3. Se apartó en un *stash* y, tras ver Javier que faltaba, se **restauró** sobre `main`, resolviendo conflictos en README, skill, roadmap, plan y `vite.config.ts` (chunks `geografia`, `d3-comun` y `tresd` juntos).
  - **Unificación** decidida con Javier: lo nuevo se queda y lo anterior vuelve como opción.
    - Grafo de ataque: selector «Cámara: Seguir el ataque (por defecto) / Quieta», que recupera el movimiento que acompañaba cada paso.
    - Grafo de ataque: selector «Eje: Por momentos (por defecto) / Tiempo real», que recupera el eje a escala.
    - Grafo de ataque: lista de elementos abierta de entrada.
    - Mapas: `/mapa` y la vista «Mundo» enlazadas en los dos sentidos.
    - Estilo: se mantiene lo sobrio.
  - **Verificación:** 466 tests unitarios, ESLint y build limpios; Playwright 80 en verde en tres anchos.
- **Problema encontrado:** con el stack de PIDS levantado (Airflow, Spark, Mongo…), las baterías completas fallaban por *timeouts* incluso en la versión anterior (40 fallos en una que el 21-10 pasaba en 6 s). No era una regresión: con menos hilos y más margen pasan todas.
- **Decisión / regla nueva (skill §16):** un cambio de diseño que sustituya una función se ofrece como opción o se pregunta antes; «sobrio» es sin adornos, no con menos funciones.
- **Siguiente paso:** los ajustes que pida Javier; luego, volver al núcleo (P2 en Flink, P3/P4, falsos positivos).
- **Archivos tocados:** `frontend/` (`src/paginas/mapa/` restaurada, `src/api/mapa.ts`, `src/paginas/ataque/{carriles,PaginaAtaque}` y sus tests, `src/paginas/conciencia/PanelConexiones.tsx`, `e2e/mapa.spec.ts`, `README.md`, `docs/plan-mejora.md`, `vite.config.ts`), `.claude/skills/cybersecurity-dashboard/SKILL.md`, `docs/ROADMAP.md`, `BITACORA.md`.

### 2026-10-24 (2) — El portal, en Docker
- **Con qué/quién:** Claude Code, a petición de Javier («vamos a dockerizar el frontend»). Antes, Javier pidió parar el stack de PIDS: `docker compose -p pids stop`, sin borrar contenedores ni volúmenes. Con él parado, la batería de Vitest pasa entera (466) con `--maxWorkers=8`; con los procesos por defecto (23 en 24 núcleos) aún salen 3 *timeouts*.
- **Hecho:**
  - `frontend/Dockerfile` en dos etapas: compila con `node:22.23.2-alpine` (`npm ci` + `npm run build`) y sirve con `caddy:2.10.2-alpine`. La imagen final no lleva Node ni `node_modules`.
  - `frontend/Caddyfile`:
    - las rutas de la SPA vuelven a `index.html`, y un `/assets` que no existe da 404;
    - caché de un año para `/assets` (llevan huella en el nombre) y `no-cache` para `index.html`;
    - compresión zstd/gzip;
    - cabeceras de seguridad, y el bloque `/api` comentado para cuando exista F6.3.
  - CSP sin `unsafe-inline` para scripts: `scripts/csp-caddy.mjs` calcula en cada compilación la huella SHA-256 del script del tema que va en línea en `index.html`. Estilos con `unsafe-inline`, porque Radix y React Flow los insertan en tiempo de ejecución.
  - Servicio `portal` en `infra/docker-compose.yml`, con perfil propio `portal`:
    - publicado en `127.0.0.1:8090`, no en el 4173: Playwright arranca `vite preview` en ese puerto y reutiliza lo que encuentre, así que con el contenedor ahí probaba la imagen y no el build nuevo;
    - usuario 10001, raíz de solo lectura con tmpfs para `/data` y `/config`, `cap_drop: [ALL]` y `no-new-privileges`;
    - al binario de Caddy se le quita la capacidad de abrir puertos bajos, porque escucha en el 8080.
- **Decisiones:** imagen de producción, no de desarrollo: para trabajar sigue `npm run dev`. Caddy en vez de nginx, por ser el mismo servidor que ya se usaba en PIDS y por su configuración más corta. La imagen no lee nada fuera de `frontend/`: los datos van en `src/api/datos/`, así que tras `npm run sincronizar-datos` hay que reconstruirla.
- **Verificación:**
  - Imagen construida y contenedor `healthy`.
  - Cabeceras, 404 de `/assets`, caché y compresión comprobados con `curl`.
  - Playwright recorrió las 17 rutas en los dos temas, maqueta 3D (WebGL) y modo presentación incluidos: sin violaciones de la CSP, errores de consola ni respuestas ≥ 400.
- **Archivos tocados:** `frontend/{Dockerfile,Caddyfile,.dockerignore,scripts/csp-caddy.mjs,README.md}`, `infra/docker-compose.yml`, `README.md` (tabla de perfiles), `BITACORA.md`.

### 2026-10-24 (3) — Mapa mundial en 2D o 3D: el globo en `/mapa`
- **Con qué/quién:** agente de IA en una sesión remota, por indicación de Javier («no veo el diseño de la tierra en 3D en el frontend, añádelo y ponlo en el main»). Commit y push a `main`, solo a nombre de Javier.
- **Hecho:**
  - **Botón «2D | 3D»** en el explorador del mapa mundial (`/mapa?vista=`, recordado en el navegador). El 2D (el mapa de siempre) sigue por defecto; el 3D es un **globo** (`GloboMundial.tsx`, three.js en carga diferida) con **el mismo flujo**: mismos filtros, mismo reloj (pausa y velocidad valen igual) y misma selección. Arcos por el círculo máximo del color de su severidad, el punto con estela del origen al destino, el anillo al llegar y, al elegir una alerta (en el arco o en la tabla), el arco resaltado y sus dos ciudades rotuladas. Sin WebGL no se ofrece; con movimiento reducido, rutas estáticas con su flecha.
  - La Tierra de los globos (mares y tierras del tema, costas, fronteras, retícula y atmósfera) pasa a `componentes/tierra/`, compartida por el globo de `/mapa` y el de «Mundo» en `/conciencia`, con la geometría de la esfera como funciones puras (`esfera.ts`).
- **Verificación:** 467 tests unitarios, ESLint y build limpios; Playwright 83 pruebas en tres anchos (4 se saltan a propósito), con una nueva del globo (mismo flujo, selección desde la tabla, vista recordada) y capturas en los dos temas.
- **Siguiente paso:** lo que pida Javier sobre el portal; luego, volver al núcleo (P2 en Flink, P3/P4, falsos positivos).
- **Archivos tocados:** `frontend/src/paginas/mapa/` (`GloboMundial.tsx`, `PaginaMapaMundial.tsx` y su test, `mapa.css`), `frontend/src/componentes/tierra/` (nuevo, con `mapamundi.json` movido desde `paginas/conciencia/globo/`), `frontend/src/paginas/conciencia/{Globo3D.tsx,globo.ts,MapaMundi2D.tsx}`, `frontend/scripts/generar-mapamundi.mjs`, `frontend/e2e/mapa.spec.ts`, `frontend/README.md`, `.claude/skills/cybersecurity-dashboard/SKILL.md`, `BITACORA.md`.

### 2026-10-24 (4) — Globo del mapa mundial: países iluminados y flechas, sin giro automático
- **Con qué/quién:** Claude Code, a petición de Javier, tras traer a local su commit `964a9b0` (mapa mundial en 2D o 3D) por avance rápido.
- **Hecho (globo de `/mapa`):**
  - Al elegir una alerta se **iluminan sus países** de origen y destino, como en el 2D. Usa los mismos polígonos de Natural Earth, pintados en una capa transparente sobre la Tierra.
  - **Sin giro automático.** Primero se hizo un giro que se paraba al elegir una alerta o filtrar por país; Javier, tras verlo, decidió que el globo **no gire solo en ningún momento**. Se quitaron el giro y su botón: solo se mueve a mano (arrastre o flechas). Anotado en la skill para que no se reintroduzca.
  - Si lo elegido queda a espaldas, la vista se vuelve una vez hacia ello; si ya se ve, no se mueve.
  - **Flechas** en la esquina inferior derecha: 20° por pulsación y tope de 75° de latitud.
  - La luz principal acompaña a la cámara, para que la cara visible no quede en sombra al girar.
  - El resumen accesible del globo dice qué países se iluminan.
  - Lógica pura en `paginas/mapa/vistaGlobo.ts`, con 6 tests.
- **Problemas encontrados:**
  - El portal en Docker usaba el puerto 4173, el mismo que Playwright usa para `vite preview` con `reuseExistingServer`: el e2e probaba la imagen y no el build nuevo. El portal pasa al **8090**.
  - Playwright reduce el movimiento por defecto, así que el test del giro tiene que activarlo explícitamente.
  - La máquina iba más lenta de lo normal: la batería unitaria tardaba 60 s y fallaba por *timeouts* también sin estos cambios, comprobado en un worktree de `HEAD`. Con `--maxWorkers=4 --testTimeout=30000` pasa entera.
- **Verificación:**
  - 473 tests unitarios, tsc, ESLint y build limpios.
  - Playwright `mapa.spec.ts`: 15/15 en tres anchos.
  - Recorrido del globo en los dos temas sin errores: alerta elegida con los países iluminados, flechas y filtro por Japón, Singapur y Brasil; con la demo en pausa, dos capturas separadas 4 s son idénticas (no se mueve solo).
  - Contenedor reconstruido en `localhost:8090`, sin violaciones de la CSP.
- **Archivos tocados:** `frontend/src/paginas/mapa/{GloboMundial.tsx,PaginaMapaMundial.tsx,vistaGlobo.ts,vistaGlobo.test.ts,mapa.css}`, `frontend/e2e/mapa.spec.ts`, `frontend/README.md`, `frontend/Dockerfile`, `infra/docker-compose.yml`, `README.md`, skill del portal, `BITACORA.md`.

### 2026-10-24 (5) — Un solo mapa 2D del mundo en el portal
- **Con qué/quién:** Claude Code, a petición de Javier: que el mapa 2D de «Mundo» en Conciencia situacional sea el mismo que el de `/mapa`.
- **Antes:** los dos mapas compartían la proyección (Natural Earth), pero dibujaban otra cartografía:
  - Conciencia situacional: continentes de una pieza con fronteras sueltas (`mapamundi.json`), los colores del globo (`--globo-*`) y un encuadre de 1000 × 520.
  - `/mapa`: los 177 países como polígonos (`tierra.json`), sus propios colores y un encuadre de 1000 × 540.
- **Hecho:**
  - El fondo de `/mapa` (proyección, océano, retícula y países) pasa a un componente compartido, `paginas/mapa/FondoMundo.tsx`, que usan los dos mapas.
  - La proyección y el trazado de líneas salen de `paginas/mapa/geografia.ts`.
  - Encima, «Mundo» conserva sus capas propias: pasos del ataque, sede y sitios de fuera.
  - La cartografía queda en un trozo compartido que solo se descarga al abrir uno de los dos mapas. La página de Conciencia situacional no lo carga hasta elegir «Mundo». `mapamundi.json` queda solo para los globos 3D.
- **Verificación:**
  - 473 tests unitarios, tsc, ESLint y build limpios.
  - Playwright: 31 pruebas en tres anchos de mapa, «Mundo», peso de la portada, consola y desbordes (2 saltos previstos).
  - Capturas antes y después de «Mundo» en los dos temas, comparadas con `/mapa`.
- **Otro:** el push del 24-10 a `tfg-memoria` fue rechazado porque el remoto tenía la entrada de la sesión remota sobre el globo, también numerada «(3)». Fusión preparada sin commit, con las dos entradas en orden: la del globo en `/mapa` queda como (3) y la de países iluminados pasa a (4). El commit y el push los hace Javier.
- **Archivos tocados:** `frontend/src/paginas/mapa/{FondoMundo.tsx,LienzoMundial.tsx,geografia.ts}`, `frontend/src/paginas/conciencia/MapaMundi2D.tsx`, `frontend/scripts/generar-mapamundi.mjs`, `frontend/README.md`, skill del portal, `BITACORA.md`.

### 2026-10-24 (6) — Los globos giran solos, encuadran lo elegido y se iluminan igual en todas partes
- **Con qué/quién:** Claude Code, a petición de Javier. Corrige lo de la entrada (4): allí se había entendido «sin giro». Lo que Javier quería era:
  - giro en todo momento;
  - parar y encuadrar la traza cuando se elige una;
  - con un país filtrado, centrarse en él y recolocarse solo cuando llegue una traza media, alta o crítica.
  - Además, la vista «Mundo» de Conciencia situacional debía verse igual de iluminada en todas partes, como la de `/mapa`: en su captura, en tema oscuro, media esfera salía negra.
- **Hecho:**
  - `componentes/tierra/camara.ts` (puro, con 7 tests), compartido por los dos globos:
    - `debeGirar`: gira salvo con algo que mirar, con movimiento reducido, durante un encuadre o mientras se toca. Tras soltarlo, 4 s y retoma.
    - `encuadrarTraza`: mira desde encima del punto medio del círculo máximo, ladeado 18° al norte para ver la curva, a la distancia justa para que quepan origen y destino.
  - Globo de `/mapa`:
    - gira por defecto;
    - con una traza elegida, la encuadra y se para;
    - con un país filtrado, se centra en él y solo se recoloca con una traza **nueva** de nivel medio, alto o crítico (`trazaQueRecoloca`, con tests);
    - `data-modo` para las pruebas.
  - Globo de «Mundo»: gira siempre y retoma tras moverlo a mano. Se quitó su botón de giro opcional.
  - **Iluminación** (`componentes/tierra/IluminacionGlobo.tsx`): luz ambiental blanca y luz principal que acompaña a la cámara, en lugar de la luz de cielo y suelo. Esa luz usaba como «suelo» el color de fondo del tema, casi negro en oscuro, y dejaba el hemisferio sur a oscuras. Revisado en los dos temas.
- **Verificación:**
  - 481 tests unitarios, tsc, ESLint y build limpios.
  - Playwright: 26 escenarios de mapa, «Mundo», consola, peso y movimiento en tres anchos (4 saltos previstos). El e2e del globo comprueba ahora el modo de cámara en cada paso.
  - Recorrido en el navegador:
    - gira sin nada elegido;
    - quieto y encuadrado con una traza;
    - vuelve a girar al cerrarla;
    - centrado en Japón;
    - recolocado al llegar París → Tokio (medio);
    - retoma tras arrastrar.
- **Archivos tocados:** `frontend/src/componentes/tierra/{camara.ts,camara.test.ts,IluminacionGlobo.tsx}`, `frontend/src/paginas/mapa/{GloboMundial.tsx,PaginaMapaMundial.tsx,vistaGlobo.ts,vistaGlobo.test.ts}`, `frontend/src/paginas/conciencia/Globo3D.tsx`, `frontend/e2e/mapa.spec.ts`, `frontend/README.md`, skill del portal, `BITACORA.md`.

### 2026-10-25 — P2 en Flink, paso 0: el orden del salto, y el corpus que había caducado en Redpanda
- **Con qué/quién:** Claude Code, sesión guiada, con los comandos ejecutados por Javier. Se retoma F3 donde se dejó el 15-09: portar P2 a `MATCH_RECOGNIZE`.
- **Comprobación de partida:** el oráculo de P2 sigue dando lo mismo que el 14-09. Una campaña, SCRANTON → NASHUA, con:
  - 17 aristas (135, 5985, 445), `first_seen` 03:09:23.801 y 516 s de duración;
  - 8 evidencias en el destino y confianza 1,0.
- **Medición: con la hora del evento, el orden del salto es conexión → ejecución.**
  - Las 8 evidencias de ejecución en NASHUA llegan después de una conexión desde SCRANTON:
    - WinRM: 84 y 116 ms;
    - acceso remoto a LSASS: 1,0 s;
    - las cuatro creaciones del servicio de PsExec: entre 14 y 24 ms tras su conexión 135.
  - La única que parece ir antes, a las 03:09:23.000, tiene los milisegundos a cero: es una hora con **resolución de segundo** (Security/PowerShell). Solo se sabe que ocurrió dentro de ese segundo, que incluye el tramo posterior a la conexión (03:09:23.801).
  - **La cabecera del oráculo queda desmentida en dos puntos:**
    - «el EID 3 se reporta después del proceso que lo atiende»: era un efecto de la hora de recogida; ahora la conexión va 116 ms antes que `wsmprovhost`;
    - «PSEXESVC aparece 55 s después de su conexión 445»: ahora son 56 ms.
  - La ventana de proximidad de 300 s es muy holgada: la evidencia llega en menos de 2 s. Se mantiene de momento para que Flink reproduzca el oráculo.
- **Decisión (Javier):** P2 en Flink usa la **transición bidireccional de P1**. En cada host de destino se intercalan sus conexiones entrantes y sus evidencias. Vale «conexión → evidencia» y «evidencia → conexión» dentro de la ventana. El orden **se mide** como atributo de la campaña en lugar de exigirse.
  - Exigirlo obligaba a conocer la resolución de cada hora: añadir `time_source` a `det.alerts` y repetir la detección.
  - Flink no admite alternativas en `PATTERN`, así que no se puede escribir «A luego B, o B luego A».
- **Problema encontrado: el corpus había desaparecido de Redpanda.** El primer paso en Flink devolvía conjuntos vacíos sin ningún error.
  - En las seis particiones de `norm.events` y las tres de `det.alerts`, el primer offset disponible era igual al último. Las cifras coincidían con la carga del 14-09: 88.372 / 87.948 / …, y 197 + 876 + 143 = 1.216 alertas.
  - Causa: la retención por defecto de Redpanda, `retention.ms` de 7 días. ClickHouse lo conservaba porque guarda su propia copia.
  - **Arreglo:** `load_f3_corpus.sh` crea ahora los topics del corpus con `retention.ms=-1`. Es un conjunto fijo de evaluación, no un flujo en vivo.
  - Se recargó con `SUFIJO=f3e DETECT_INSTANCIAS=6`. Salió idéntico al 14-09: 550.494 consumidos, 530.401 normalizados, 20.093 a DLQ, 1.184 alertas en ClickHouse. Esta vez se publicaron 1.201: las republicaciones en los cortes de confirmación varían de una carga a otra. **En Flink hay que deduplicar las alertas por `alert_id`** antes de usarlas como evidencia.
- **Otro tropiezo, causado por el agente:** el 24-10, `docker compose --profile portal down` borró la red compartida del proyecto, y Redpanda, ClickHouse y Flink no arrancaban («network … not found»). Se resolvió recreando los contenedores con `up -d --force-recreate`, sin tocar los volúmenes. Pendiente: que el portal no pueda borrar la red de los demás.
- **P2 · paso 0 en Flink** (`infra/flink/jobs/p2_00_tabla.sql`): tabla sobre `norm.events` en modo batch con fuente acotada, y `json.ignore-parse-errors = false` para no descartar nada en silencio.
  - Las conexiones por dataset y sentido coinciden en las 16 cifras con ClickHouse; apt29 day1 tiene 734 salientes y 495 entrantes.
  - Las 17 aristas del salto salen con las mismas horas, al milisegundo.
- **Preparado, sin ejecutar:** `p2_01_aristas.sql`, con el mapa IP → host derivado de las conexiones salientes, el controlador de dominio por comportamiento y las aristas con confirmación bilateral, cada pieza con su comprobación contra el oráculo.
- **Archivos tocados:** `scripts/load_f3_corpus.sh`, `infra/flink/jobs/p2_00_tabla.sql`, `infra/flink/jobs/p2_01_aristas.sql`, `BITACORA.md`.

### 2026-10-26 — P2 en Flink: la campaña de movimiento lateral, exacta
- **Con qué/quién:** Claude Code, sesión guiada, con los comandos ejecutados por Javier. Continúa la del 25-10.
- **Objetivo:** terminar de portar P2 a `MATCH_RECOGNIZE` y reproducir el oráculo `tfg.p2_campanas`.
- **Paso 1, aristas** (`p2_01_aristas.sql`). En la primera pasada había una entrada de más en el mapa IP → host: `0:0:0:0:0:0:0:1` atribuida a NEWYORK con 41 votos.
  - Es el loopback IPv6 sin abreviar, como lo escribe Sysmon. El filtro solo buscaba `::1`.
  - Fabricaba 2 aristas falsas SCRANTON → NEWYORK:5985, que eran WinRM local de SCRANTON y NEWYORK no confirmaba nunca.
  - El oráculo no lo sufre porque ClickHouse interpreta la IP (`toIPv6`) y las dos grafías son el mismo valor. En Flink se comparan como texto.
  - Corregido normalizando la grafía y descartando también el loopback como destino. Después cuadra todo:
    - el mapa (SCRANTON 126, NASHUA 408, NEWYORK 80, UTICA 16);
    - NEWYORK como controlador;
    - 39 aristas: 22 al controlador y 17 SCRANTON → NASHUA.
  - **Dato nuevo:** las 17 aristas están confirmadas desde los dos extremos.
- **Un topic intermedio, `det.p2_flujo`.** `MATCH_RECOGNIZE` ordena por un atributo de tiempo, y Flink lo pierde al pasar por las agregaciones y joins que construyen las aristas.
  - `p2_02_flujo.sql` publica en ese topic, por host de destino, las aristas y la evidencia de ejecución (T1021.*, T1569.002, T1003.*) deduplicada por `alert_id`.
  - El patrón lo relee con su marca de agua.
  - Es también la arquitectura de producción: un job de enriquecimiento y otro de CEP, desacoplados por el bus. Deja el patrón listo para streaming.
  - Comprobado: 17 aristas, y las evidencias de los nueve datasets coinciden con ClickHouse, sin duplicados.
  - Las tablas y vistas comunes pasan a `p2_comun.sql`, cargado con `sql-client -i`, para que una corrección llegue a todos los pasos.
- **Paso 3, patrón y campañas** (`p2_03_campanas.sql`). Dos niveles, como P1:
  - **Nivel 1:** `MATCH_RECOGNIZE` con `PATTERN (X Y)` por destino: una arista y una evidencia consecutivas a ≤ 300 s, en cualquier orden.
  - **Nivel 2:** campañas por hueco ≤ 300 s entre aristas del mismo par. Cada campaña exige al menos una transición: equivale al `HAVING evidencia_p2 >= 1` del oráculo.
- **Resultado: idéntico al oráculo campo a campo.**
  - `campaign_id` `07c1426c…edfdc`.
  - 03:09:23.801 → 03:17:59.493, 516 s.
  - 17 aristas en 135/445/5985, bilateral.
  - 115 absorbidas, 8 evidencias (4/4/1), confianza 1,0.
  - Nuevo: 13 transiciones (6 empiezan por la arista y 7 por la evidencia) y **7 de 8 evidencias detrás de su conexión, con un retraso máximo de 1.004 ms**. La octava es la de resolución de segundo.
- **Matiz para la memoria:** tres de las transiciones que empiezan por la evidencia (63, 74 y 197 s) emparejan una tanda de PsExec con la conexión de la tanda siguiente.
  - No estorban: el nivel 1 solo decide si hay campaña.
  - Por eso la señal de orden fiable es la medida **por evidencia**, no el recuento de transiciones.
  - Acortar la ventana de proximidad las quitaría, porque la evidencia llega en menos de 2 s. A cambio, se dejaría de reproducir el oráculo.
- **Cabecera del oráculo puesta al día:** el orden conexión → ejecución con la hora del evento; `tfg.events` ya es ReplacingMergeTree; el usuario del EID 3 ya se mapea; PSEXESVC llega a 56 ms y no a 55 s. Solo cambian comentarios, la vista no se toca.
- **Pendiente:**
  - emitir las campañas de P2 a `det.campaigns` con el esquema común de campaña, que P1 tampoco tiene (`stages[]`);
  - recrear `det.campaigns`, que también caducó;
  - revalidar P1 y P2 en streaming;
  - que el portal no pueda borrar la red del proyecto;
  - normalizar las grafías de usuario (`pbeesly` y `DMEVALS\pbeesly`).
- **Archivos tocados:** `infra/flink/jobs/{p2_comun,p2_01_aristas,p2_02_flujo,p2_03_campanas}.sql`, `detection/patterns/p2_lateral_movement.sql` (comentarios), `docs/ROADMAP.md`, `BITACORA.md`.

### 2026-10-26 (2) — Planificación: orden del resto de F3 y dos ideas nuevas
- **Orden acordado para cerrar F3:**
  1. emitir las campañas a `det.campaigns` con un esquema común P1/P2 (`stages[]`);
  2. revalidar P1 y P2 en streaming;
  3. P3 (descubrimiento y escalada);
  4. falsos positivos sobre la porción benigna.
  Con eso se cumple el DoD de F3: ≥3 patrones y los falsos positivos cuantificados.
- **Idea 1 (Javier): ampliar la detección** a más ataques, a Linux y a datos propios. Se incorpora al ROADMAP como **fase FA, condicionada**: solo tras el punto de control del 28-02-2027, y es lo primero que se recorta (riesgo nuevo R14).
  - Orden por coste: Zeek, que ya viene en el dataset → day2 → Linux (auditd, Sysmon for Linux, journald) → más familias de ataque → simulaciones propias en laboratorio aislado.
  - **Valor para la memoria:** demuestra que la arquitectura generaliza. Una fuente nueva solo pide un mapeador OCSF y reglas.
- **Idea 2 (Javier): honeypots para las organizaciones.** Queda como **línea futura del producto** (ROADMAP §3.4), fuera del alcance del TFG. Matices:
  - empezar por *honeytokens* en la red real: casi cero falsos positivos, y una credencial señuelo usada tras un volcado de LSASS refuerza P1;
  - un honeypot expuesto muestra atacantes oportunistas, no cómo atacarían esa organización. Eso lo da el análisis de rutas de F5;
  - los de alta interacción tienen riesgo real y aspectos legales.
- **Archivos tocados:** `docs/ROADMAP.md` (tabla de fases, §3.4, fase FA, R14), `BITACORA.md`.

### 2026-10-26 (3) — Esquema común de campaña: hallazgos OCSF de P1 y P2 hasta ClickHouse
- **Con qué/quién:** Claude Code, sesión guiada, con los comandos ejecutados por Javier. Es el primer paso del orden acordado para cerrar F3.
- **Decisiones (Javier):** una campaña es un hallazgo **OCSF 1.5.0 «Detection Finding»** (clase 2004) con extensión `tfg.*`. Los `stages[]` son **etapas lógicas**, cada una con sus alertas. Se publican en `det.campaigns`, sin caducidad, y se guardan en una tabla **`tfg.campaigns`**. Especificación en `docs/esquema-campana.md`.
  - Lo estándar va en campos OCSF: `finding_info.related_events` (las alertas), `attacks`, `confidence_score` y `start_time`/`end_time`/`duration`.
  - Lo propio va en `tfg`:
    - `stages[]` ordenadas, lo único que OCSF no ofrece;
    - `confidence_factors`, cuya suma es la confianza;
    - `devices` con su papel;
    - las métricas de cada patrón.
  - `attacks[]` no lleva táctica: las alertas traen técnicas y tácticas sin emparejar, y emparejarlas sería inventar. Las tácticas van en `tfg.tactic_names`.
  - **Identidad común:** `md5(dataset|patrón|clave|inicio_ms)`. Los identificadores de P2 no cambian.
- **Orden de las etapas (Javier):** por el segundo de la primera evidencia y, dentro del mismo segundo, por el orden lógico del patrón.
  - Sin esta regla, la sesión WinRM de las 03:09:23.000, con hora de resolución de segundo, ponía la ejecución remota de P2 antes que la conexión de las 03:09:23.801 que la origina.
  - La alternativa exacta, llevar `time_source` a las alertas, obligaba a repetir la detección.
- **Cómo se construye el JSON en Flink.** `JSON_OBJECT` solo anida objetos creados en la misma expresión; los que llegan de una subconsulta los inserta como texto.
  - Por eso los objetos sin listas se hacen con `JSON_OBJECT`, las listas con `LISTAGG`, y el documento se compone con `CONCAT` (`value.format = raw`).
  - Los literales de texto van con `CAST(... AS STRING)`, porque en un `CASE` se rellenan con espacios.
  - Como es frágil por construcción, **el volcado valida cada documento** (`sink_campaigns.py`, 9 tests) y se detiene ante el primero que no cumpla: clase 2004, tiempos coherentes, confianza igual a la suma de sus factores, etapas 1..n con su evidencia y `related_events` sin repetidos.
- **Hallazgo: P1 en Flink podía fabricar campañas.** Con seis detectores, `det.alerts` trae republicaciones (1.201 para 1.184 distintas), y `p1_05` las leía tal cual.
  - Una alerta de credenciales aislada publicada dos veces formaría una transición consigo misma y, con ella, una campaña falsa. El 31-07 no ocurría porque había un solo detector.
  - Se arregla como en P2: `p1_06_flujo.sql` publica en `det.p1_flujo` la evidencia sin repetidos y con sus etapas precalculadas, y el patrón lee de ahí.
  - `p1_05` queda marcado como sustituido. La lógica del patrón no cambia.
- **Resultado:**
  - **P2:** la campaña de siempre, ahora como hallazgo OCSF:
    - 4 etapas en orden: conexión → ejecución remota → credenciales → servicio;
    - 5 técnicas, entre ellas T1059.001, que el oráculo no contaba;
    - gravedad 4.
  - **P1:** las **mismas 11 campañas que el oráculo**, con evidencias, etapas y confianza **idénticas**.
    - Por primera vez los recuentos de P1 en Flink son de alertas y no de transiciones, así que se comparan uno a uno con el oráculo.
    - La extensión sigue acotada a la evidencia, como se decidió el 31-07.
  - `det.campaigns`: 12 mensajes, 12 JSON válidos. El volcado: `Total insertado: 12  P1: 11  P2: 1`.
- **Detalles apuntados:**
  - la segunda campaña de SCRANTON empieza y acaba en el mismo milisegundo (dos accesos a LSASS simultáneos): dura 0 ms;
  - `users[]` no se emite todavía, porque mezcla grafías;
  - el contrato del portal (`frontend/src/api/tipos.ts`, `CampanaP1`/`CampanaP2`) sigue con los esquemas viejos y se cambiará cuando exista la API (F6.3).
- **Siguiente paso:** revalidar P1 y P2 en streaming, el segundo del orden acordado.
- **Archivos tocados:** `docs/esquema-campana.md`, `infra/clickhouse/init/03_campaigns.sql`, `pipeline/jobs/{sink_campaigns,test_sink_campaigns}.py`, `infra/flink/jobs/{p1_comun,p1_06_flujo,p1_07_campanas,p1_08_emision,p2_comun,p2_03_campanas,p2_04_emision,campanas_comprobar}.sql`, `infra/flink/jobs/p1_05_emision.sql` (marcado como sustituido), `docs/ROADMAP.md`, `BITACORA.md`.

### 2026-10-26 (4) — P1 y P2 en streaming: idénticos a batch, con la entrada en orden de tiempo
- **Con qué/quién:** Claude Code. Los pasos de medición y preparación los ejecutó Javier. Las consultas finales de comprobación de P2 las ejecutó el agente, a petición expresa de Javier («arregla el error hasta que compruebes que funcione»); eran consultas de solo lectura.
- **Objetivo:** el segundo paso del orden acordado para cerrar F3, revalidar P1 y P2 en modo streaming, pendiente desde el 31-07. Hasta ahora todo se había ejecutado en batch sobre fuentes acotadas: se lee todo y luego se ordena.
- **Medir antes de lanzar** (`st_00_desorden.sql`). En streaming, la marca de agua (lo máximo visto − 30 s) descarta sin avisar lo que llega tarde. Por topic y partición, en orden de lectura:
  - **Mezcla de datasets.** En las mismas particiones conviven 2020 (apt29) y 2023 (LSASS), y ni siquiera llegan en orden cronológico: LSASS_02 va detrás de LSASS_01. Da retrasos de **3,3 años**. Es un efecto de reproducir capturas históricas a la vez; en producción no existe.
  - **Desorden real**, dentro de cada dataset, en `det.alerts`: peor caso **293 s** (apt29). Con 30 s se perderían **220 alertas (18 %)**; con 5 min, ninguna.
    - Lo causan los detectores en paralelo, y está **inflado por la velocidad de reproducción**: la detección va a unos 630 eventos/s, decenas de veces más rápido que el tiempo real, así que segundos de retraso de reloj se convierten en minutos de tiempo de evento.
  - **Los flujos de P1 y P2**, escritos en batch sin ordenar: el 78 % y el 74 % de su contenido habría llegado «tarde». Con eso, P1 habría perdido casi toda su evidencia en streaming.
- **Decisión (Javier):** publicar los flujos **en orden de tiempo de evento** (`ORDER BY` en `p1_06` y `p2_02`) y mantener la marca de agua de 30 s.
  - Así se aísla lo que se quiere comprobar: que el patrón y las campañas salen igual.
  - El desorden de `det.alerts` queda medido para la cadena continua: hará falta una marca de agua de unos 5 min.
  - Comprobado después: 0 desordenados en los dos flujos.
- **Segundo nivel en streaming = ventana de sesión.** La agrupación por hueco del batch (LAG + SUM OVER sobre todo el corpus) tiene su equivalente nativo, `SESSION(...)`, sobre `MATCH_ROWTIME()` del primer nivel.
- **Resultado: idéntico a batch.**
  - **P1:** las 11 campañas con el mismo inicio, fin y transiciones (52), y ninguna evidencia descartada.
  - **P2:** 13 transiciones y la campaña SCRANTON → NASHUA de 03:09:23.801 a 03:17:59.493, con 17 aristas.
- **Observado:** la ventana de sesión **no** emite la campaña una vez al cerrarse, sino que la **actualiza** (`-U`/`+U`) con cada transición.
  - Para detectar es mejor: la campaña existe desde la primera transición y se completa sola.
  - Pero emitir en streaming exigirá un destino que admita actualizaciones (*upsert* por campaña), no un topic de solo añadir.
- **Tres limitaciones de Flink 2.2**, documentadas en `st_02_p2.sql`:
  1. Una ventana de sesión sobre una **vista** de una tabla cuyo tiempo es una columna calculada falla con «Conversion to relational algebra failed to preserve datatypes»: la vista pierde la marca `*ROWTIME*`. Se resuelve aplicándola sobre la tabla.
  2. Una **vista** que contiene una ventana de sesión con `PARTITION BY` de varias columnas se crea y `DESCRIBE` la muestra bien, pero al consultarla falla («Column 'tipo' not found»): Flink no sabe volver a expandirla. Se resuelve con subconsultas dentro de una sola sentencia.
  3. `INTERVAL '300' SECONDS` no vale, porque el campo de segundos es de 2 cifras: hay que escribir `INTERVAL '5' MINUTE`.
  - Sobre la salida de `MATCH_RECOGNIZE` no aparece ninguna de las dos primeras.
- **Pendiente:**
  - emisión de campañas en streaming, con destino *upsert*;
  - dimensionar la marca de agua de la cadena continua (unos 5 min con la reproducción acelerada; a velocidad real debería bastar con segundos) y llevar los tardíos a `dlq.late`;
  - el enriquecimiento de P2 (mapa IP → host) en continuo, como tabla de consulta.
- **Siguiente paso:** P3 (descubrimiento y escalada), el tercero del orden acordado.
- **Archivos tocados:** `infra/flink/jobs/{st_00_desorden,st_01_p1,st_02_p2,p1_06_flujo,p2_02_flujo}.sql`, `docs/ROADMAP.md`, `BITACORA.md`.

### 2026-10-26 (5) — P3, descubrimiento y escalada: inventario, decisiones y versión batch
- **Con qué/quién:** Claude Code, sesión guiada, con los comandos ejecutados por Javier. Es el tercer paso del orden acordado para cerrar F3.
- **Inventario antes de diseñar** (`p3_00_inventario.sql`, `p3_01_detalle.sql`):
  - **Sigma no ve el descubrimiento del atacante en apt29.** Hay 2 alertas de `discovery` en todo el día, y son del agente de Azure. El descubrimiento está en PowerShell: `get-process` (03:01), `Invoke-Discovery` (03:04:03, paso 4.C) e `Invoke-Command -ComputerName NASHUA { Get-Process }` (03:09:23).
  - **Las 322 alertas de persistencia de SCRANTON:** 292 son `Potential Binary Or Script Dropper Via PowerShell`, sin técnica asignada (la regla dominante del día). La persistencia real es la carpeta de inicio (03:04:23, paso 5.B).
  - **Ruido identificado, con prueba:**
    - la ráfaga de `route`/`ipconfig`/`arp` y los `sc.exe config RdAgent` de 03:19-03:22 son de los agentes de Azure (`WindowsAzureGuestAgent`, `WaAppAgent`…);
    - `Internet Explorer Autorun Keys Modification` la escribe `Explorer.EXE` al iniciar sesión (28-64 s tras empezar cada captura LSASS);
    - NEWYORK ejecuta cada 15 min un script de monitorización con `Get-ADDomain`.
    - Es un buen ejemplo para la memoria: el software legítimo hace el mismo reconocimiento que un atacante.
  - **Las capturas LSASS traen reconocimiento** (`whoami`, `systeminfo`, cuentas locales) en las 7, pero **escalada real** (`getsystem`, T1134) solo en 2.
  - Los eventos 4672 («privilegios especiales») no sirven de etapa: están en todos los hosts, casi siempre con `SeDebugPrivilege` (125 en NEWYORK).
- **Decisiones (Javier):**
  - **la escalada es el ancla**, acompañada de descubrimiento o persistencia en el mismo host;
  - **descubrimiento híbrido**: alertas más bloques de PowerShell con cmdlets de descubrimiento. Con esto se cierra la «decisión abierta» de F3.2 desde el 31-07;
  - **lista de exclusiones medida**.
  - Además, como en P1 y P2: **etapas por técnica, no por táctica**; el orden se mide y no se exige; ventana de 10 min.
- **Resultado** (`p3_discovery_escalation.sql`: vistas `tfg.p3_evidencia` y `tfg.p3_campanas`): **3 campañas.**
  - **apt29 SCRANTON**, de 02:58:30 a 03:09:29, con el orden **escalada → descubrimiento → persistencia**: exactamente el del plan (3.B → 4.x → 5.B), y visible gracias a PowerShell. Confianza 0,90.
  - **LSASS_01 y LSASS_03** (`getsystem`), con el orden descubrimiento → escalada. Confianza 0,75.
  - **Lo que la secuencia deja fuera** es la tesis del CEP: NEWYORK (25 evidencias de descubrimiento, todas de monitorización) y LSASS_02/04-07 (26-64 de reconocimiento) no forman campaña porque no hay escalada.
- **Lista de exclusiones, medida:** A1 (Explorer al iniciar sesión) quita 28 evidencias, 4 en cada uno de 7 datasets. Hubo una A2 para los agentes de Azure y **se quitó, porque no quitaba nada**: lo que lanza Azure nunca llega a ser evidencia de P3. Una exclusión sin efecto es ajuste especulativo.
- **Dudas para el paso de falsos positivos:**
  - 16 alertas de persistencia de `spoolsv.exe` a las 03:19:48, probablemente benignas; quedan fuera de la ventana;
  - la «inyección» T1055.011 de las 03:06:08 (`csrss.exe`/`explorer.exe`) alarga el ancla de SCRANTON y coincide con el registro de pulsaciones del atacante, pero no está demostrada.
- **Siguiente paso:** P3 en Flink (flujo, patrón, emisión al esquema común y streaming), con la misma estructura que P1 y P2. Después, los falsos positivos.
- **Archivos tocados:** `detection/patterns/{p3_00_inventario,p3_01_detalle,p3_discovery_escalation,p3_02_comprobar}.sql`, `docs/scenarios/apt29-day1.md`, `docs/ROADMAP.md`, `BITACORA.md`.

### 2026-10-26 (6) — P3 en Flink: evidencia híbrida, campañas, streaming y emisión
- **Con qué/quién:** Claude Code, sesión guiada, con los comandos ejecutados por Javier. El agente hizo además dos consultas de solo lectura: el registro de Flink, para el diagnóstico, y el recuento de la evidencia antes de escribir el topic.
- **Hecho:** P3 con la misma estructura que P1 y P2 (`infra/flink/jobs/p3_comun.sql`, `p3_01_flujo`, `p3_02_campanas`, `p3_03_emision`, `st_03_p3`).
  - Es el **primer patrón que mezcla alertas y eventos en una misma etapa**: el descubrimiento sale de las alertas Sigma y de los bloques de PowerShell de `norm.events`.
  - Las etapas se definen por técnica, con `REGEXP` sobre la lista de técnicas.
  - Las palabras clave se buscan con `POSITION` y no con `LIKE`, porque `_` es comodín en `LIKE` y aparece en `win32_operatingsystem`.
  - La exclusión A1 se aplica al escribir el flujo, que sale en orden de tiempo.
- **Un tropiezo:** `per` es palabra reservada en Flink SQL, y la carga del fichero común fallaba sin decir dónde. Lo dijo el registro del cliente. Las marcas pasaron a llamarse `m_escalada`, `m_descubrimiento` y `m_persistencia`.
- **Resultado:**
  - **Evidencia:** las 19 cifras por dataset, etapa y fuente son idénticas a `tfg.p3_evidencia` y no hay repetidos.
  - **Campañas:** las **mismas 3** que el oráculo (SCRANTON, LSASS_01 y LSASS_03), con la **misma confianza** (0,90 / 0,75 / 0,75). En SCRANTON, las etapas salen en el orden del plan: escalada → descubrimiento → persistencia.
  - **Streaming:** la última versión de cada campaña es igual a la de batch.
  - **Emisión:** 3 hallazgos OCSF válidos. En `related_events` conviven alertas (`alert`) y eventos de PowerShell (`event`). `tfg.campaigns` queda con P1 11, P2 1 y P3 3.
- **Decisión pendiente: la extensión de la campaña.** Flink la acota a su evidencia, de la primera a la última transición. El oráculo absorbe ±10 min alrededor de las escaladas.
  - En P1 y P2 apenas cambiaba los recuentos. En P3 sí, porque el descubrimiento es una ráfaga alrededor del ancla: LSASS_01 cuenta 3 alertas y 0 bloques de PowerShell en Flink, frente a 23 y 51 en el oráculo; SCRANTON termina a las 03:06:47 y no a las 03:09:29.
  - Campañas y confianza coinciden, pero la reducción de alertas depende del contexto absorbido. Hay que decidir la definición antes de medirla en F7.
- **Estado del DoD de F3:**
  - cumplidos: ≥3 patrones disparando sobre datos reales (P1, P2, P3); P1 7/7; campañas multi-etapa en apt29;
  - pendientes: los **falsos positivos** y la **ratio de reducción** de los tres patrones (hoy solo la de P1).
- **Siguiente paso:** los falsos positivos, el cuarto del orden acordado.
- **Archivos tocados:** `infra/flink/jobs/{p3_comun,p3_01_flujo,p3_02_campanas,p3_03_emision,st_03_p3}.sql`, `docs/ROADMAP.md`, `BITACORA.md`.

### 2026-11-03 — Reunión de noviembre con la tutora y memoria puesta al día
- **Con qué/quién:** Claude Code.
- **Objetivo:** preparar la reunión de seguimiento con Carmen Sánchez-Zas (la del 26-10 se celebró: Javier presentó la idea y el boceto 2D del portal y el TFG quedó aceptado) y dejar la memoria LaTeX al día.
- **Hecho:**
  - `reuniones/2026-11-tutora/`:
    - `resumen-una-cara.pdf`: resumen no técnico de una página para Carmen, con aspecto de Word. Explica cada fase y el porqué de cada tecnología de todas las fases (de F0 a F9 y la ampliación FA, incluido CALDERA). Se genera desde `resumen-una-cara.html` con `node resumen-pdf.mjs`.
    - `estado-noviembre.pdf`: guía personal, no se envía. Incluye guion de la reunión, detalle técnico, calendario con el 18-03-2027 (límite para inscribir el TFG) y el 13-05-2027 (título definitivo), las dudas del correo y respuestas preparadas.
    - `correo-carmen.md`: borrador. El correo final lo redactó Javier, y solo adjunta el resumen de una página.
  - **Memoria:**
    - **Portada, página del tribunal y título provisional**, con Carmen como tutora y el DIT como departamento.
    - **Huecos fuera:** sin las cinco páginas en blanco forzadas; las secciones vacías de F4-F7 quedan comentadas en lugar de imprimir títulos sin texto.
    - **Nuevo en el cuerpo:**
      - figura de arquitectura (TikZ);
      - sección del laboratorio de emulación, que la memoria anunciaba sin tenerla;
      - sección completa del **Pilar A** (`sections/pilarA.tex`): corpus, método del oráculo, correlación en dos niveles con su figura, P1, P2, P3, esquema común, validación en streaming e incidencias de tiempo e identidad;
      - protocolo de evaluación;
      - líneas de trabajo futuro.
    - **Anexos con formato «Anexo A»:**
      - A, aspectos éticos, y B, presupuesto: pasan del cuerpo a anexos, como en la plantilla de la ETSIT;
      - C, esquema de campaña;
      - D, patrones en Flink SQL;
      - E, entorno y reproducibilidad;
      - F, licencias, comprobadas en GitHub y Hugging Face.
    - Glosario ampliado.
- **Resultado:** la memoria compila sin errores ni referencias rotas. El cuerpo (Introducción a Conclusiones) ocupa 46 páginas.
- **Extensión:** la búsqueda apunta a un máximo de **60 páginas de cuerpo** en la normativa de GISD (sin índices, resúmenes, glosario, bibliografía ni anexos). El PDF oficial no se pudo descargar por un fallo de certificado del servidor de la ETSIT: **hay que confirmarlo**. Quedan unas 14 páginas para F4-F7, así que el detalle técnico debe seguir yendo a anexos.
- **Trampa encontrada:** con babel en español, el `>` de una flecha TikZ (`<->`) rompe la compilación. Se resuelve con `\usetikzlibrary{babel}`.
- **Pendiente:**
  - confirmar el límite de páginas y las fechas en la reunión;
  - horas y amortización del presupuesto;
  - conclusiones al cierre;
  - el anexo de aspectos éticos aún hablaba de «ML solo en inferencia», contradicho por la revisión del 26-07. Ya está corregido; vigilar que no queden más restos en otros capítulos.
- **Archivos tocados:**
  - `reuniones/2026-11-tutora/*`;
  - `Memoria/main.tex`, `Memoria/intro/{cover,cover_orange,author}.tex`;
  - `Memoria/sections/{desarrollo,pilarA,resultados,conclusiones,presupuesto,aspectos,glosario,introduccion}.tex`;
  - `Memoria/anexos/{esquema_campana,patrones_flink,reproducibilidad,licencias}.tex`;
  - `Memoria/anexos/anexoA.tex`, eliminado: era la plantilla vacía.

### 2026-11-04 — Fase FA ampliada: datasets externos y DoS/DDoS
- **Con qué/quién:** Claude Code, sobre una propuesta de datasets y de detección de DoS/DDoS de otro agente.
- **Hecho:** reescrita la fase FA del ROADMAP:
  - FA.0, versionar el laboratorio;
  - FA.1, Zeek de APT29 unido a P2;
  - FA.2, day2;
  - FA.3, COMISET como validación externa en Windows;
  - FA.4, Linux con CAM-LDS v2, Splunk Attack Data, AttackMate, Log4Shell y AIT LDS v2;
  - FA.5, piloto de DoS/DDoS con Orion 2026, CICDDoS2019 y k6 en el laboratorio;
  - FA.6, más familias de ataque;
  - FA.7, datos propios con controles negativos y verdad conocida por paso.

  macOS, IoT-23 y DARPA TC pasan a §3.4 como trabajo relacionado.
- **Decisiones:**
  - Sigue siendo **condicionada** al 28-02-2027.
  - Tramo mínimo realista: FA.1, FA.2, una muestra de COMISET y el escenario 1 de CAM-LDS como prueba de que P3 generaliza a Linux (su ancla `T1548` ya cubre el abuso de sudo, `T1548.003`).
  - DoS/DDoS no es un patrón de secuencia: es un detector por ventanas que emite un hallazgo por episodio con el esquema común, separando el patrón de tráfico del impacto observado.
- **Pendiente:** la descarga de los datasets la hará el otro agente en `data/external/` con su `MANIFEST.md`. Ningún conjunto externo está verificado todavía.
- **Archivos tocados:** `docs/ROADMAP.md` (FA y §3.4).

### 2026-11-04 (2) — Datasets externos de la fase FA descargados
- **Con qué/quién:** otro agente (descarga e inventario); Claude Code (comprobación del inventario y esta entrada).
- **Hecho:** descargados y catalogados en `tfg-ciberconciencia/data/external/` (5,4 GB). Inventario en `data/external/MANIFEST.md`, con URL oficial, licencia literal, tamaño, SHA-256 y fase de cada fichero. No se usaron espejos.

  | Dataset | Qué hay | Fase | Uso previsto |
  |---|---|---|---|
  | COMISET LAB | ZIP de 4,91 GB | FA.3 | Validación externa de la detección en Windows. Se filtrará una muestra en streaming para no expandir el JSON entero |
  | CAM-LDS v2 | Dos campañas Linux con sus manifiestos | FA.4 | Explotación web → sudo → persistencia por SSH. El segundo escenario se reserva para evaluar sin reajustar reglas |
  | AttackMate Evaluation Data | 4 ZIP: lateral por SSH y tres variantes de escalada | FA.4 | Si se detecta el mismo comportamiento cuando cambia la herramienta |
  | AIT Alert Data Set | Alertas y ventanas etiquetadas (96,2 MB) | FA.4 | Probar el correlador de Flink con alertas externas (Wazuh, Suricata, AMiner), como experimento aparte de Sigma |
  | Splunk auditd cron | Log y YAML, T1053.003 | FA.4 | Mapeo a OCSF y regla de cambios de cron |
  | Splunk macOS Gatekeeper | Log de osquery y YAML, T1553.001 | §3.4 | Primera fuente macOS, más adelante |

  OTRF ya estaba clonado. Solo se comprobó y registró:
  - APT29: Zeek `conn`/`dns` de los dos días y logs de host de day2;
  - Log4Shell: Auditd/AUOMS y PCAP;
  - GoldenSAML: Windows, Azure AD y Microsoft 365.
- **No descargado:**
  - **Orion 2026**: los dos ZIP oficiales devuelven HTTP 403, y solo se guardó la ficha y la licencia;
  - **CICDDoS2019**: sin acceso a la descarga oficial;
  - **AIT LDS v2 crudo y la parte benigna de COMISET**: pendientes de OK;
  - **IoT-23 y DARPA TC**: solo registrados.
- **Primer uso acordado: el replay del globo del portal con el Zeek de APT29**, mientras Orion no esté accesible. Con Orion, comparar un día benigno con un DDoS de muchos a uno.
  - **Ojo:** las IP de APT29 son privadas. Las sedes del globo serán **ilustrativas** y estables por escenario, con su chip «ilustrativo», como decide §2: el portal no geolocaliza IP privadas ni presenta como documentado lo que no lo es.
- **Problemas / pendiente:**
  - `data/` no se versiona, así que `MANIFEST.md` solo existe en disco. Conviene copiarlo a `docs/` para no perder la procedencia y las sumas si se borra `data/`.
  - Ningún conjunto está verificado aún contra el normalizador (canales, etiquetado).
  - Todo sigue condicionado al 28-02-2027.
- **Archivos tocados:** `tfg-ciberconciencia/data/external/` (fuera de git).

### 2026-11-05 — Más datasets externos y piloto de COMISET REAL
- **Con qué/quién:** otro agente (descargas y piloto, solo dentro de `data/external/`, sin commits); Claude Code (revisión y esta entrada). Resumen completo del otro agente en `tfg-ciberconciencia/data/external/RESUMEN_PARA_BITACORA_ROADMAP.md`.
- **Hecho:**
  - **Nuevos en disco:**
    - AIT LDS v2 (`russellmitchell.zip`, 7,13 GB);
    - CICIDS2017 corregido (343,5 MB);
    - CSE-CIC-IDS2018, día 20 (CSV de 4,05 GB);
    - Splunk dcrypt (T1486) y shadowcopy (T1490);
    - AnnoCTR (93,2 MB);
    - 15 informes públicos de Microsoft.

    Todos tienen las sumas del editor comprobadas cuando las publica.
  - **COMISET REAL**, con autorización expresa de Javier para pasar del límite de 10 GB:
    - ZIP de 31.701.737.521 B, MD5 `1718e161dc50b8c49e00020b596974d3` coincidente;
    - el JSON interno ocupa 934,5 GB y no se extrajo.
  - **Piloto de particionado** (`comiset/real-sample-v1/`):
    - recorrió 145.123 registros y seleccionó 100.000;
    - 10 particiones con índice de procedencia por línea y su DLQ;
    - 27,9 MB de salida, verificada por CRC y SHA-256.
  - `data/external` ocupa 53,3 GB, dentro del presupuesto de 60 GB.
- **Limitaciones, para que no se cuelen en la memoria:**
  - **COMISET:** el piloto es un prefijo, no una muestra representativa. Son dos hosts con ventanas de días distintos, no una campaña. Está desequilibrado (99.358 de 100.000 son Sysmon 10). Además, el envoltorio de Elasticsearch exige adaptar el normalizador, y REAL es actividad «normal» según el editor, sin etiqueta por evento.
  - **CSE-CIC-IDS2018:** no usar como verdad temporal (horas sin AM/PM).
  - **CICIDS2017:** su DDoS va tras NAT.
  - **AnnoCTR:** no son 590 documentos independientes.
  - **Los 15 informes:** son de un único editor y no tienen anotación de referencia.
  - **Splunk dcrypt y shadowcopy:** no forman una campaña.
  - **AIT:** sus etiquetas salen de reglas.
- **Estado:** nada está normalizado, ingerido ni evaluado, y **ninguna fase se da por cerrada**. Prioridades sin cambios:
  1. cerrar F3 (falsos positivos y ratio de reducción);
  2. después, F4 y F5;
  3. Linux y DoS siguen en la ampliación condicionada al 28-02-2027.
- **Archivos tocados:** `tfg-ciberconciencia/docs/ROADMAP.md` (disponibilidad de datos en FA y F4.2); `documentos/catalogo-datasets.{html,pdf}`; `data/external/` (fuera de git).

### 2026-11-06 — F3 cerrada: reducción de alertas y falsos positivos medidos
- **Con qué/quién:** Javier (ejecución del pipeline, paso a paso); Claude Code (scripts de evaluación, revisión manual y esta entrada).
- **Decisiones de Javier:**
  - **Extensión de la campaña:** solo su evidencia, lo que emite Flink. No se usan los ±10 min del oráculo. Las alertas que no recoge ninguna campaña cuentan como «sueltas».
  - **Corpus de falsos positivos:** el corpus de F3 más las capturas atómicas de host de OTRF, juzgando cada campaña contra la verdad conocida de su dataset.
- **Hecho:**
  - **Preparación:**
    - `pipeline/load_atomics.py` pasa a cargar solo los ZIP de host, con un ordinal por dataset como identidad de reserva (al 35 % de los eventos le falta RecordNumber).
    - Excluye la captura de comsvcs, que ya está en el corpus.
    - `scripts/load_f3_corpus.sh` tiene la opción nueva `--con-atomicos`.
  - **Verdad conocida:**
    - `detection/evaluation/verdad_conocida.py` genera `verdad_datasets.csv`, con 110 datasets.
    - Las fuentes son el plan de APT29, las fichas compuestas de LSASS y las fichas atómicas.
    - Seis capturas sin ficha quedan como verdad parcial.
    - Se carga en `tfg.verdad_datasets` (`infra/clickhouse/init/04_verdad.sql`).
  - **Ejecución `f3f`:**
    - 1.241.587 eventos consumidos y 1.212.496 normalizados (97,7 %).
    - 2.740 alertas: el corpus sigue en 1.184 (741 de APT29) y los atómicos aportan 1.556, repartidas en 86 de las 101 capturas.
    - Flink saca 55 campañas: 32 de P1, 7 de P2 y 16 de P3. Las 15 del corpus son las de siempre.
  - **Reducción** (`detection/evaluation/f3_cierre.sql`):
    - 0,859 sobre la evidencia, unas 7 alertas por campaña;
    - 0,122 global (0,062 en el corpus);
    - el CEP comprime mucho lo que reconoce, pero solo reconoce el 14 % de las alertas.
  - **Falsos positivos.** Las 22 candidatas, revisadas una a una en `tfg-ciberconciencia/detection/evaluation/f3_revision_fp.md`:
    - 6 eran ataque real que el metadato no listaba;
    - 10 son ataque real leído con el patrón equivocado;
    - 6 son ruido del sistema operativo;
    - y 1 campaña de ruido dentro de APT29 que la evaluación por dataset no veía.

    Tras la revisión, en los atómicos:

    | patrón | precisión | exhaustividad |
    |--------|----------:|--------------:|
    | P1     |      0,57 |          0,55 |
    | P2     |      1,00 |          0,17 |
    | P3     |      0,46 |          0,75 |

    Por campaña, la precisión es de 0,69 (17 falsas de 55).
  - **Causas:** se concentran en cuatro reglas:
    - *Potential Credential Dumping Activity Via LSASS* con csrss/wininit;
    - *Uncommon Process Access Rights For Target Image*, etiquetada como inyección;
    - *Suspicious SYSTEM User Process Creation*, etiquetada T1003/T1134;
    - *HackTool - Generic Process Access*.
- **Limitaciones, para que no se cuelen en la memoria:**
  - Las capturas atómicas son todas ataques. Esto mide confusión entre patrones, no falsas alarmas sobre actividad limpia.
  - La revisión es manual y la ha hecho el propio autor. La evidencia de cada caso está en la tabla para que pueda auditarse.
  - El bajo recall de P2 se debe en buena parte a capturas de un solo equipo: 18 de los 24 fallos.
- **Pendiente:**
  - **Ajuste v2** (filtrar csrss/wininit y revisar las etiquetas de esas reglas): se mide aparte y se presenta como antes/después. Las cifras v1 son las oficiales.
  - **A F7:** la latencia (la reproducción va acelerada), la tasa sobre tráfico benigno y apt29 day2.
- **Estado:** **F3 cerrada**, con los cinco puntos del DoD cumplidos. Siguientes: F4 y F5.
- **Archivos tocados:**
  - `tfg-ciberconciencia/`:
    - `pipeline/load_atomics.py`
    - `scripts/load_f3_corpus.sh`
    - `detection/evaluation/{verdad_conocida.py,verdad_datasets.csv,f3_cierre.sql,f3_revision_fp.md}`
    - `infra/clickhouse/init/04_verdad.sql`
    - `docs/ROADMAP.md` (rev. 4)
  - `tfg-memoria/`:
    - esta entrada;
    - `Memoria/sections/pilarA.tex` (nueva subsección «Evaluación de la fase» y estado: cerrada);
    - `Memoria/anexos/revision_fp.tex` (nuevo Anexo E, con los 22 casos);
    - `Memoria/sections/resultados.tex` y `Memoria/main.tex`.

    El cuerpo de la memoria pasa de 46 a unas 51 páginas.

### 2026-11-06 (2) — F4 replanificada antes de empezar
- **Con qué/quién:** Javier (decisiones); Claude Code (análisis y redacción del ROADMAP).
- **Decisiones:**
  - **Orden:** empezar F4 y no ampliar el corpus con los datos externos descargados.
    - El punto de control del 28-02-2027 pide F5 en su parte simbólica.
    - Más datos no cambian las cifras de F3.
    - Cada conjunto externo exige su propio mapeador.
    - Excepción: apt29 day2, en el mismo formato que el día 1, se carga al empezar F5 porque el grafo lo necesita.
  - **ML-2 conectado al proyecto** por el vocabulario común de los identificadores de ATT&CK:
    - ATT&CK oficial y versionado como referencia única, con un servicio que traduce los identificadores obsoletos;
    - la salida es un perfil de técnicas por informe y por actor, en STIX, que consumen F5 (siguiente etapa) y F6 (`w5·confianza_CTI`);
    - evaluación intrínseca (F1 en AnnoCTR, separando por informe) y extrínseca sobre el corpus: cobertura del perfil de APT29 frente a ATT&CK y frente a lo detectado, y parecido campaña–actor;
    - la circularidad se declara: los perfiles de ATT&CK y el plan de MITRE salen de los mismos informes.
  - **OpenCTI frente al plan B: se hacen los dos.** El plan B va primero porque desbloquea F5, y OpenCTI después con los mismos datos y el mismo cargador STIX → Neo4j. Se comparan con criterios fijados antes de medir: coste, ingesta, fidelidad, valor añadido y encaje con ML-2.
    - OpenCTI no usa Neo4j, así que el cargador hace falta en ambos casos.
    - Solo funciones de la edición Community.
    - Su conector de importación de documentos, si sirve, será la línea base de diccionario de ML-2.
- **Recursos comprobados:** 44 GB de RAM para WSL, 24 núcleos y 731 GB libres. El stack actual usa unos 6 GB.
- **Archivos tocados:** `tfg-ciberconciencia/docs/ROADMAP.md`, en su revisión 5:
  - F4 reescrita como F4.1 (plan B), F4.2 (OpenCTI y comparativa) y F4.3 (ML-2);
  - DoD con 7 puntos y riesgos propios;
  - Neo4j adelantado desde F5.1;
  - referencias ajustadas en F5, F6, F7, F9 y R3.

### 2026-11-06 (3) — F4.1: Neo4j, ATT&CK v19.2 en el grafo y normalización de técnicas
- **Con qué/quién:** Javier (levantar Neo4j, instalar el driver y cargar); Claude Code (servicio en el compose, cargador, normalización, inspección de AnnoCTR y esta entrada).
- **Hecho:**
  - **Neo4j en el compose:** perfil `graph`, `neo4j:5.26.31-community`, GDS 2.13.13 y APOC 5.26.31, con puertos solo en localhost. Se levanta con `./scripts/up.sh graph`. El driver de Python es `neo4j==5.28.8`.
  - **ATT&CK Enterprise v19.2** (agosto de 2026) en `data/cti/attack/`, SHA-256 `dc1639ca…c3d8f4`.
    - Se descartó la v20 porque salió el día anterior con un parche el mismo día.
    - El paquete trae 26.086 objetos: 858 técnicas (149 revocadas), 191 grupos y 21.262 relaciones.
  - **Cargador STIX → Neo4j** (`cti/stix_loader/`), con 9 tests:
    - transformación pura separada de la escritura;
    - identidad por el id STIX;
    - etiquetas por tipo (`:CtiCampaign` para no confundir con las campañas del Pilar A);
    - aristas `IN_TACTIC` desde las fases de kill chain;
    - `sources` en cada nodo y relación, para la comparativa con OpenCTI.

    Carga en 4,7 s y da 4.823 nodos y 22.352 relaciones. **Recargar da los mismos totales.** APT29 usa 66 técnicas vigentes.
  - **Normalización de técnicas** (`cti/attack_ids.py`, 10 tests): sigue las cadenas `revoked-by`, marca las obsoletas, sube a la técnica padre y lee etiquetas Sigma. Traduce sola lo que en F3 se hizo a mano (`T1086` → `T1059.001`, `T1088` → `T1548.002`).
  - **Deriva de versión medida:**
    - alertas y campañas de F3: 100 % vigentes;
    - verdad conocida: 2 técnicas revocadas (`T1562.002`, `T1562.004`) que no afectan a P1–P3;
    - AnnoCTR: el 98,6 % está vigente, `T1562` → `T1685`, y 5 identificadores son de ATT&CK Mobile.
  - **AnnoCTR inspeccionado** (solo lectura):
    - solo 120 de los 400 informes están anotados (70/16/34); los otros 280 son texto;
    - la anotación es por mención, enlazada a ATT&CK;
    - 145 técnicas, casi todas de nivel padre;
    - dos tercios de las menciones son implícitas;
    - hay frases negativas en `ner_json`;
    - 9 informes anotados hablan de APT29 o SolarWinds, lo que supone una fuga leve a declarar.

    Tarea propuesta: clasificar cada frase en técnicas padre, evaluando por frase y por informe.
- **Decisiones:** ATT&CK v19.2 como versión del proyecto; la comparación con Sigma y F3 se hace a nivel de técnica padre.
- **Feed de IOCs (ThreatFox):**
  - **Acceso.** Las descargas públicas de abuse.ch responden «410 Gone». Javier creó una cuenta y su Auth-Key está en `.env`, que git ignora. Los exports solo traen seis meses.
  - **Licencia.** Uso gratuito con criterio de uso razonable («fair use»), no CC0.
  - **Conversión.** `cti/feeds/threatfox.py` (6 tests) convierte el CSV a STIX con identificadores uuid5:
    - 135.737 IOCs y 508 familias, sin descartes;
    - cargados en 17 s, con lo que el grafo suma 141.068 nodos y 158.089 relaciones.
  - **Enlace familia → software de ATT&CK** (`cti/feeds/threatfox_attack.cypher`, idempotente):
    - por nombre o alias y solo si la coincidencia es única: 92 familias enlazadas;
    - 4 ambiguas descartadas (Snake ↔ Uroburos, DarkComet ↔ PoisonIvy por «Breut», X-Agent ↔ Fysbis, RokRAT ↔ DOGCALL);
    - **el 25,6 % de los IOCs llega a técnicas**;
    - lo que no se enlaza no está en el catálogo de ATT&CK.
- **Pendiente:**
  - sustituir la lista manual de `verdad_conocida.py` por el servicio de normalización;
  - citar ThreatFox y ATT&CK v19.2 en el anexo de licencias de la memoria;
  - después, F4.2 (OpenCTI).
- **Archivos tocados:**
  - `tfg-ciberconciencia/`:
    - `infra/docker-compose.yml`
    - `scripts/up.sh`
    - `cti/{__init__.py,attack_ids.py,test_attack_ids.py}`
    - `cti/stix_loader/{__init__.py,transform.py,load.py,test_transform.py}`
    - `cti/feeds/{__init__.py,threatfox.py,test_threatfox.py,threatfox_attack.cypher}`
    - `docs/ROADMAP.md`
  - `tfg-memoria/`: esta entrada.

### 2026-11-06 (4) — F4.2: OpenCTI levantado y primera comparativa con el plan B
- **Con qué/quién:** Javier (levantar, vigilar la ingesta y explorar Neo4j); Claude Code (perfil `cti`, exportador, comparador, medición y esta entrada).
- **Hecho:**
  - **OpenCTI en el compose** (perfil `cti`): 7.261023.1, edición **Community**.
    - Dependencias fijadas: Elasticsearch 8.19.21 con 4 GB, Redis, RabbitMQ y MinIO (Silo).
    - 2 workers y los conectores de MITRE, exportación STIX, importación STIX e importación de documentos.
    - Solo publica `localhost:8082`.
    - Secretos en `infra/.env`, con generador y plantilla versionados.
  - **Trampa:** la primera versión elegida, 7.260811.0-**lts**.1, es la edición LTS de Filigran y pide una licencia propia. Se cambió a la Community, borrando solo sus cuatro volúmenes y sin usar `down -v`, que habría borrado ClickHouse y Neo4j.
  - **Ingesta de ATT&CK v19.2** en OpenCTI: 22.600 objetos en **32 min 10 s**, frente a **4,7 s** del cargador propio.
  - **Coste:** unos 7,4 GB de RAM solo con ATT&CK, de ellos 6,0 GB de Elasticsearch; Neo4j usa 3,6 GB con ATT&CK y ThreatFox. Son 11 servicios frente a 1.
  - **Fidelidad**, con `cti/comparativa/opencti_export.py` (exporta por la API `toStix`) y `cti/comparativa/fidelidad.py`:
    - OpenCTI **descarta las 149 técnicas revocadas y las 157 relaciones `revoked-by`**;
    - **fusiona entidades que comparten alias**: Ember Bear + Saint Bear, Lotus Blossom + Thrip, y dos parejas de malware;
    - **no importa las estrategias de detección ni las analíticas de ATT&CK v18+** (2.457 objetos);
    - pierde la versión y la marca de obsoleta de cada técnica;
    - conserva todas las `uses`, `mitigates` y `attributed-to`, y las tácticas y plataformas;
    - **reescribe los ids STIX** con su propio uuid5 y guarda los de MITRE en una extensión. Por eso la fidelidad se compara paquete contra paquete y no en una segunda base Neo4j.
- **Análisis de las pérdidas** (pregunta de Javier: ¿se pueden evitar?):
  - **No hace falta evitarlas si cada herramienta tiene su papel.** El ATT&CK de referencia es el paquete oficial, que carga el plan B y lee `cti/attack_ids.py`, así que no depende de OpenCTI.
  - Si OpenCTI queda como interfaz del analista, se pueden añadir los identificadores antiguos como alias de la técnica vigente. Por ejemplo, `T1059.001` tendría el alias `T1086` y se podría buscar por él.
  - Las fusiones por alias son de diseño de OpenCTI: no se tocan los datos de MITRE para evitarlas. Se documentan, y el parecido campaña–actor de ML-2 se calcula sobre el catálogo del plan B.
  - Las analíticas de v18+ no son críticas, porque la detección del proyecto es Sigma.
- **Pendiente (próxima sesión):**
  - valor añadido con una muestra de 10.000 IOCs de ThreatFox (el feed completo serían unas 6 h a 12 objetos/s);
  - encaje con ML-2: 2–3 informes de Microsoft por el conector de documentos, que es a la vez la LB-a;
  - decisión documentada de F4.2;
  - de F4.1: `verdad_conocida.py` con el servicio de normalización, y las licencias de ATT&CK y ThreatFox en el anexo.
- **Archivos tocados:**
  - `tfg-ciberconciencia/`:
    - `infra/docker-compose.yml` (perfil `cti`)
    - `infra/.env.example`
    - `infra/opencti/rabbitmq.conf`
    - `scripts/{up.sh,gen_env_opencti.py}`
    - `cti/comparativa/{__init__.py,opencti_export.py,fidelidad.py}`
    - `docs/ROADMAP.md`
  - `tfg-memoria/`: esta entrada.

### 2026-11-06 (5) — Orion 2026 adquirido: datos para DoS y DDoS (FA.5)
- **Con qué/quién:** Javier (consiguió el ZIP CSV oficial; la descarga directa seguía dando 403); Claude Code (verificación, inspección, inventario y esta entrada).
- **Hecho:**
  - **Adquisición.** `dataset_orion_2026_csv.zip` (2.983.526.992 B) copiado a `data/external/orion-2026/` sin modificar. **El SHA-256 coincide con el publicado por el editor** (`9a7b7d2e…7f92`).
  - **Contenido.** Inspeccionado como datos, sin extraer: cinco `dayN.csv.zst` (CSV comprimido con zstd, unos 11 GB descomprimidos), un README y la licencia CC BY 4.0 (citar doi:10.1109/ACCESS.2026.3738009).
    - Flujos con 95 columnas: 5-tupla, paquetes y bytes por sentido, tiempos, banderas TCP y etiquetas `str_label`/`bin_label`.
    - Se leen en streaming con `compression.zstd` de Python 3.14.
  - **Estructura:**
    - días 1–2 benignos;
    - día 3 DoS 1→1 (10.0.0.4);
    - día 4 DDoS N→1 (10.0.0.4–7);
    - día 5 DDoS N→N;
    - 8 ataques por día (PSH, UDP, ICMP, SYN, URG, RST, ACK, FIN) de 30 min cada 3 h, contra 10.0.0.1:80, 10.0.0.2:8080 y 10.0.0.3:9090.
  - **Recuentos del README re-verificados** leyendo los cinco días completos (ver `RECUENTO.json` junto al ZIP).
  - **Documentación actualizada:**
    - inventario de datos (`data/external/MANIFEST.md`);
    - ROADMAP: Orion pasa de bloqueado a conjunto principal de FA.5;
    - catálogo de datasets: Orion «Descargado, sin integrar»; 23 en disco y 1 bloqueado (CICDDoS2019).
- **Decisiones y trampas:**
  - **Los ataques ICMP son solo 15–45 flujos** con millones de paquetes. Un detector por número de flujos no los ve: las señales por ventana tienen que ser paquetes y bytes.
  - **Reparto fijado antes de mirar resultados:**
    - calibrar umbrales con el día 2 (benigno) y el día 3 (DoS 1→1);
    - evaluar con los días 4 y 5 completos sin retocar;
    - falsas alarmas en el día 1.
  - **La latencia será optimista:** el CSV da flujos ya cerrados, reproducidos por su hora de inicio. Se declara.
  - **Recuentos verificados:** coinciden flujo a flujo con el README en los cinco días (25,6 M de flujos).
  - **Hallazgo:** en los días 4 y 5 (DDoS), **todos los flujos de ataque salen de 10.0.0.4**; 10.0.0.5–7 solo generan tráfico benigno (unos 22.000 flujos cada una el día 4). Por número de orígenes, el DDoS N→1 parece un DoS 1→1, así que el rasgo «concentrado o distribuido» no se valida con Orion, sino con el laboratorio o con CICDDoS2019. Falta ver en el artículo si es suplantación de IP o un artefacto de la captura.
  - **Pendiente:** confirmar en el artículo la zona horaria de `timestamp`, la unidad de `flw_duration` y el origen único del DDoS.
- **Estado:** FA sigue condicionada al punto de control del 28-02-2027. Los datos de DoS/DDoS quedan listos para cuando se abra FA.5, o antes si Javier decide adelantarla.
- **Archivos tocados:**
  - `tfg-ciberconciencia/docs/ROADMAP.md`;
  - `tfg-memoria/documentos/catalogo-datasets.{html,pdf}`;
  - `data/external/{MANIFEST.md,orion-2026/}`, fuera de git;
  - esta entrada.

### 2026-11-07 — Sesión nocturna: ThreatFox entero en OpenCTI y ML-2 preparado
- **Con qué/quién:** Javier (levantó OpenCTI y lanzó la subida antes de dormir); Claude Code (script de subida, datos y línea base de ML-2, script de entrenamiento y esta entrada). No se tocó ningún servicio durante la noche.
- **Hecho:**
  - **ThreatFox completo a OpenCTI** (`cti/comparativa/opencti_import.py`):
    - el paquete de 137 MB se parte en 7 trozos de unos 40.000 objetos (272.853 en total), cada uno con sus relaciones y familias;
    - se suben con `uploadImport` y el conector ImportFileStix los procesa solo;
    - `estado` suma los works y da la tasa final.
    - Subida a las 23:44 UTC. En los primeros 8 minutos iba a unos 3 objetos/s, con Elasticsearch al 260 % de CPU, y se estimaron unas 22 h. **La estimación era errónea:** el ritmo subió a unos 9/s a los 16 minutos y a unos 23/s después.
    - **Resultado: los 7 works terminaron a las 03:12 UTC, 272.853 de 272.853 objetos procesados en 3 h 28 min (21,9 objetos/s de media).** El plan B cargó el mismo paquete en 17 s. Con ATT&CK, OpenCTI fue a unos 12/s.
    - **Con el feed cargado:** 13,7 GB de RAM (Elasticsearch 11,5) y 1,9 GB de disco (Elasticsearch 1,37 GB), frente a 3,6 GB y 865 MB del plan B con los mismos datos.
    - Queda comprobar que lo procesado está creado (recuento de indicadores en la plataforma).
  - **Datos de ML-2** (`cti/extract/annoctr.py`, sobre el ZIP sin extraer):
    - las menciones marcadas en cada frase se emparejan con sus enlaces a ATT&CK (casan 3.374 de 3.375);
    - técnicas padre normalizadas a v19.2;
    - particiones publicadas por informe: entrenamiento 70/7.570/1.499, desarrollo 16/1.550/335, prueba 34/3.059/754 (informes/frases/con técnica);
    - **59 técnicas en el espacio de etiquetas**, que cubren el 85 % de las menciones de prueba.
  - **Métricas comunes** (`cti/extract/metricas.py`): por frase, por mención (explícita frente a implícita) y por informe.
  - **LB-a, diccionario de ATT&CK** (`cti/extract/diccionario.py`):
    - 1.581 términos;
    - la poda, decidida solo con desarrollo, quita 9 genéricos de subtécnica («Malware», «At», «Server», «DNS»…).
    - **En prueba:** por frase F1 0,33 (P 0,72; R 0,21); por informe F1 0,49 (P 0,81; R 0,35); **exhaustividad por mención: explícitas 0,35, implícitas 0,15.** Sin poda, el F1 por frase cae a 0,21.
  - **Script de afinado** (`cti/extract/entrenar.py`):
    - multietiqueta, con la época y el umbral elegidos en desarrollo y prueba evaluada una sola vez;
    - semillas, MLflow y predicciones guardadas para el análisis de errores.
- **Decisiones:**
  - **SecureBERT 2.0** (`cisco-ai/SecureBERT2.0-base`, Apache 2.0) frente a **ModernBERT-base**, su modelo de partida: aísla el efecto del preentrenamiento en ciberseguridad.
  - **El SecureBERT original no se usa:** solo publica pesos en pickle (`pytorch_model.bin`), que pueden ejecutar código al cargarse.
  - Solo se cargan safetensors con revisión fijada.
  - **Entorno de ML aparte:** `.venv-ml` con Python 3.12, torch 2.11.0+cu128 (la RTX 5070 necesita CUDA ≥12.8) y `ml/requirements-ml2.txt`, con mlflow 2.19.0 como el servidor.
- **Bloqueos y pendientes:**
  - **La GPU no responde en WSL** (`nvidia-smi`: «Failed to initialize NVML»; CUDA `cuInit` = 100, sin dispositivo). Diagnosticado por la mañana: el driver (620.67) y WSL (2.7.10) están bien; **la RTX 5070 del portátil está apagada**. Windows solo enumera la Radeon 610M integrada y marca la NVIDIA como «Unknown» (no presente). Se arregla con el modo de gráficos del portátil (MSI Center: híbrido o discreta) y un reinicio.
  - ~~Decidir qué hacer con la carga de OpenCTI~~: terminó sola durante la noche.
  - **F4.2:** medir el valor añadido sobre el feed completo y pasar 2–3 informes por el conector de documentos.
  - **ML-2:** crear el entorno, entrenar con 3 semillas cada modelo, analizar errores y hacer la evaluación sobre el corpus (perfil de APT29).
- **Archivos tocados:**
  - `tfg-ciberconciencia/`:
    - `cti/comparativa/opencti_import.py`
    - `cti/extract/{__init__.py,annoctr.py,metricas.py,diccionario.py,entrenar.py}`
    - `ml/requirements-ml2.txt`
    - `docs/ROADMAP.md`
  - `tfg-memoria/`: esta entrada.

### 2026-11-07 (2) — ML-2: primeros entrenamientos de SecureBERT 2.0 y ModernBERT
- **Con qué/quién:** Javier (reactivó la RTX 5070 en MSI Center y dio permiso para lanzar los entrenamientos desde el móvil); Claude Code (entorno, entrenamientos, tabla y esta entrada).
- **Hecho:**
  - **Entorno `.venv-ml`:** Python 3.12, torch 2.11.0+cu128, transformers 5.20.2, mlflow 2.19.0. PyTorch ve la RTX 5070 Laptop (8 GB, sm_120). Añadido a `.gitignore`.
  - **6 entrenamientos** (2 modelos × 3 semillas), unos 5,5 min cada uno, de 13:00 a 13:34.
  - **Tabla** con `cti/extract/resumen.py` (en `data/ml2/resultados/tabla-ml2.{md,json}`).
- **Resultados en prueba** (media de 3 semillas):
  - **SecureBERT 2.0: F1 por frase 0,553 ± 0,019; por informe 0,670 ± 0,026.** Exhaustividad en menciones: explícitas 0,72, implícitas 0,42.
  - **ModernBERT-base:** 0,519 ± 0,010 por frase; 0,620 ± 0,041 por informe.
  - **Diccionario (LB-a):** 0,330 por frase; 0,490 por informe; implícitas 0,15.
  - SecureBERT gana en las 3 semillas emparejadas (+0,02 a +0,05 por frase). La ventaja viene de las menciones explícitas; en las implícitas casi empatan.
  - **El diccionario tiene mejor F1 macro (0,35 frente a 0,26–0,30):** acierta más en técnicas raras cuando se nombran.
- **Incidencias:**
  - MLflow no recibe el fichero de resultados: el servidor guarda los artefactos en `/mlflow`, una ruta suya. `entrenar.py` ya no se rompe por ello y los resultados quedan en disco.
- **Pendiente:**
  - prueba por remuestreo de informes para la diferencia entre modelos;
  - análisis de errores por técnica (frecuencia, ambigüedad) y por qué el diccionario gana en F1 macro;
  - probar la combinación de modelo y diccionario;
  - evaluación sobre el corpus (perfil de APT29).
- **Archivos tocados:**
  - `tfg-ciberconciencia/`: `cti/extract/{entrenar.py,resumen.py}`, `.gitignore`, `docs/ROADMAP.md`;
  - `data/ml2/{modelos,logs,resultados}/`, fuera de git;
  - esta entrada.

### 2026-11-07 (3) — ML-2: significación, errores por técnica y combinación con el diccionario
- **Con qué/quién:** Javier (pidió los cuatro pasos: significación, errores, combinación, perfil de APT29); Claude Code (scripts, análisis y esta entrada).
- **Hecho:**
  - `cti/extract/predecir.py`: probabilidades de dev y prueba de los 6 modelos guardados (solo inferencia). Reproducen el F1 de prueba del entrenamiento.
  - `cti/extract/analisis.py`: remuestreo emparejado por informe, errores por técnica, confusiones, ejemplos y combinación con el diccionario elegida en desarrollo.
- **Resultados:**
  - **SecureBERT 2.0 supera a ModernBERT de forma significativa:** +0,034 de F1 por frase, IC 95 % [+0,011, +0,058]; +0,050 por informe [+0,027, +0,073].
  - Los dos modelos superan al diccionario con intervalos lejos del cero.
  - **Frecuencia:** Spearman 0,61. El diccionario gana en técnicas con menos de 20 frases de entrenamiento; el modelo, a partir de ahí.
  - Confusiones entre técnicas vecinas de la misma cadena (intérprete/phishing, codificación/ofuscación/canal cifrado).
  - Parte de los falsos positivos parecen huecos de anotación: falta revisarlos a mano.
- **Problema metodológico:**
  - Elegida en desarrollo, la combinación con el diccionario pierde (−0,011) y se queda el modelo solo.
  - En prueba, la unión ganaría +0,037 [+0,016, +0,056] y subiría el F1 macro de 0,30 a 0,46.
  - Causa: desarrollo no representa bien al diccionario (24 % de menciones explícitas frente a 34 %; F1 del diccionario 0,12 frente a 0,33). Con 16 informes no da para decidir.
  - **No se cambia la decisión mirando prueba.** Propuesta: validación cruzada por informe sobre entrenamiento + desarrollo para elegir la combinación.
- **Archivos tocados:**
  - `tfg-ciberconciencia/`: `cti/extract/{predecir.py,analisis.py}`, `docs/ROADMAP.md`;
  - `data/ml2/{modelos/*/probs_*.jsonl,resultados/analisis.*}`, fuera de git;
  - esta entrada.

### 2026-11-07 (4) — ML-2: decisión por validación cruzada y perfil de APT29
- **Con qué/quién:** Javier (eligió decidir con validación cruzada); Claude Code (scripts, ejecución y esta entrada).
- **Validación cruzada** (`cti/extract/validacion_cruzada.py`):
  - 5 bloques por informe sobre entrenamiento + desarrollo (86 informes), unos 4,5 min por bloque en la GPU;
  - la época (7), el umbral (0,20) y la regla de decisión se fijaron antes de ejecutarla.
  - **Unión − modelo: +0,040 de F1 por frase, IC 95 % [+0,020, +0,060]**, y +0,076 por informe. Gana en 4 de los 5 bloques.
  - **Decisión: SecureBERT 2.0 ∪ diccionario podado.** En prueba: F1 por frase 0,590, F1 macro 0,464, F1 por informe 0,713.
  - Lección: elegir con un desarrollo de 16 informes llevaba a la conclusión contraria.
- **Perfil de APT29 (6a)** (`cti/extract/informes.py`, `cti/extract/perfil_apt29.py`):
  - 6 informes de Microsoft. Al limpiarlos quedan 683 frases de análisis, sin las secciones de defensa y producto; las tablas ATT&CK del editor se tratan aparte.
  - Referencia: G0016 + C0023 + C0024, 72 técnicas; **solo 33 caben en el espacio de etiquetas.**
  - Frente a esas 33: diccionario F1 0,49 (R 0,33); modelo 0,53 (R 0,39); **unión 0,69 (P 0,83, R 0,60).**
  - Falla T1195 (supply chain) en SolarWinds. Hay pocas técnicas fuera de la ficha (una plausible y dos errores).
  - Circularidad declarada: la ficha G0016 sale en parte de estos informes.
- **Otros:**
  - instrucciones para un segundo agente que integre day2, Zeek y COMISET en un worktree aparte (`~/proyectos/prompt-agente-datasets-fa.md`);
  - pendiente: contar los indicadores de ThreatFox que creó OpenCTI antes de pararlo.
- **Pendiente de ML-2:**
  - 6b, perfil frente a lo detectado (alertas de day1 y de day2 cuando se cargue);
  - 6c, parecido entre campañas y grupos;
  - paso 5, perfiles en STIX hacia el grafo;
  - revisión manual de los falsos positivos.
- **Archivos tocados:**
  - `tfg-ciberconciencia/`: `cti/extract/{validacion_cruzada.py,informes.py,perfil_apt29.py}`, `docs/ROADMAP.md`;
  - `data/ml2/{cv,resultados/perfil-apt29.json}`, fuera de git;
  - esta entrada.

### 2026-11-07 (5) — ML-2: perfil en STIX, revisión de falsos positivos y preparación de 6b/6c
- **Con qué/quién:** Javier (pidió 6b, 6c, el paso 5 y la revisión de falsos positivos); Claude Code (scripts, revisión y esta entrada).
- **Paso 5:**
  - `cti/extract/perfil_stix.py` genera `data/ml2/stix/apt29-perfil.json`: 6 informes y 22 relaciones G0016 –uses→ técnica, con confianza, frases, informes, método y evidencia.
  - El cargador STIX convierte los `object_refs` de los informes en aristas `REFERS_TO` (10 tests en verde).
  - Falta cargarlo en Neo4j, lo hace Javier.
- **Paso 7, revisión de falsos positivos** (`cti/extract/revision_fp.md`): muestra fija de 60 de 270. Resultado: 25 huecos de anotación, 10 dudosos y 25 errores. La precisión por frase pasaría de 0,61 a ~0,77 (0,73–0,82). La clasificación es de Claude Code y **Javier tiene que validarla**.
- **6b/6c:**
  - `cti/extract/export_detecciones.sql` (solo lectura, la lanza Javier) y `cti/extract/detectado.py`, listos.
  - **Prueba previa con la verdad del plan de day1:** con Jaccard y coseno IDF, G0016 queda en el puesto 57–67 de 174.
    - La ficha actual de G0016 solo contiene 20 de las 33 técnicas del plan.
    - Las técnicas que comparten son genéricas.
    - Con la medida de cobertura, añadida como diagnóstico tras verlo, queda el 14.º.
  - **Comparar solo conjuntos de técnicas no identifica al actor.** Se informará así.
- **Archivos tocados:**
  - `tfg-ciberconciencia/`: `cti/extract/{perfil_stix.py,revision_fp.md,export_detecciones.sql,detectado.py}`, `cti/stix_loader/{transform.py,test_transform.py}`, `docs/ROADMAP.md`;
  - `data/ml2/{stix,revision}/`, fuera de git;
  - esta entrada.

### 2026-11-07 (6) — ML-2: 6b y 6c sobre day1; README al día
- **Con qué/quién:** Javier (exportó lo detectado de ClickHouse y levantó Neo4j); Claude Code (análisis, README y esta entrada).
- **6b.**
  - Day1 tiene 24 técnicas padre en alertas y 8 en campañas.
  - Dentro de las 59 etiquetas, **el perfil extraído de los 6 informes cubre 4 de las 5 técnicas de campaña, igual que la ficha G0016.** De las alertas cubre 8/16 (la ficha, 12/16); de la verdad del plan, 10/23 (14/23).
  - **T1003, núcleo de P1, no está en el espacio de etiquetas** (tampoco T1548 ni T1569).
- **6c.**
  - Entre 174 candidatos, G0016 queda entre el puesto 39 y el 85 con Jaccard y coseno IDF, también con la verdad del plan como consulta.
  - Las campañas tienen pocas técnicas y genéricas. **Comparar conjuntos de técnicas no identifica al actor:** resultado negativo que se informa como tal.
- **Neo4j:** la primera carga del perfil falló porque Neo4j aún arrancaba; hay que repetirla. Desactivada su telemetría en el compose (`NEO4J_dbms_usage__report_enabled=false`); se aplica al recrear el contenedor.
- **README:** estado por fase (F2 y F3 cerradas, F4 en curso, F8 con base adelantada, FA condicionada), hitos de F2–F4, stack de ML, perfiles `graph`/`cti`/`mlops` y licencias de las fuentes de CTI y ML-2.
- **Archivos tocados:**
  - `tfg-ciberconciencia/`: `README.md`, `docs/ROADMAP.md`, `infra/docker-compose.yml`, `cti/extract/detectado.py`;
  - `data/ml2/{detecciones,resultados/detectado.json}`, fuera de git;
  - esta entrada.

### 2026-11-07 (7) — Memoria: F4 en LaTeX, cuerpo recortado y revisión del agente de FA
- **Con qué/quién:** Javier (pidió llevar ML-2 a la memoria, resumir y mover partes a anexos, y revisar al otro agente); Claude Code (edición LaTeX, revisión y esta entrada).
- **Memoria:**
  - **Nueva sección 3.14, «Plano de inteligencia de amenazas»** (`sections/cti.tex`): ATT&CK como referencia común, OpenCTI frente a carga directa y ML-2 (tarea, sistemas, protocolo, resultados, decisión por validación cruzada, falsos positivos y evaluación sobre APT29).
  - **Nuevo Anexo G, «Detalle de la evaluación de ML-2»** (`anexos/ml2.tex`).
  - 6 referencias nuevas en `ref.bib`. Licencias al día: ATT&CK v19.2, ThreatFox, AnnoCTR, informes de Microsoft, Neo4j, OpenCTI, PyTorch, Transformers y los dos modelos. Se quita el SecureBERT original, que no se usa.
  - **Recorte del cuerpo sin perder nada:** nuevo Anexo C, «Detalles de implementación e incidencias técnicas». Al anexo van:
    - perfiles del entorno, subconjunto OCSF, diseño del esquema, cuadros de mando y evaluador Sigma;
    - todas las incidencias técnicas;
    - protocolo del detector de anomalías y contaminación del laboratorio;
    - aristas de red de P2 y desorden en modo continuo.
  - En el cuerpo queda un resumen con referencia. Se quitan repeticiones con los anexos de Flink y del esquema de campaña.
  - **Cuerpo: de 49 páginas sin F4 a 46 con F4** (94 en total). Si el límite es 60, quedan unas 14 para F5–F7. Compila sin errores ni referencias rotas.
  - Copia de los ficheros previos en el scratchpad de la sesión.
- **Revisión del agente de FA (worktree `fa-datasets`):**
  - No modificó ningún fichero existente: todo es nuevo. Sus 16 tests pasan y no hay operaciones destructivas.
  - Hecho offline: day2 extraído (587.286 registros, 99,69 % normalizable), Zeek preparado (2.088 eventos), adaptador de COMISET (99.749 de 100.000) y auditoría de campos.
  - Hecho con servicios: foto de F3 (110 datasets, 2.740 alertas, 55 campañas).
  - **Aún no ha cargado nada.** Espera la aprobación de la verdad de day2 (40 técnicas) y de los comandos de carga.
  - **Hallazgos a tener en cuenta:**
    - los relojes de Zeek no coinciden con los de host (día anterior), así que el cruce con P2 no puede ser temporal;
    - el piloto de COMISET cubre unos 6 minutos por host y no una hora, y el segundo host no tiene canales soportados. Para medir falsas alarmas hace falta la v2;
    - su job FA particiona por host y el de F3 por identidad. Conviene igualarlo si los resultados se van a comparar con F3.
- **Pendiente:**
  - Javier valida la revisión de falsos positivos de ML-2;
  - 6b con day2 cuando se cargue;
  - confirmar el límite de páginas.

### 2026-11-07 (8) — Normativa confirmada y título elegido
- **Normativa TFG GISD v15, §8:** el cuerpo puede tener 60 páginas como máximo, sin contar índices, cabeceras de capítulo, resúmenes, glosario, dedicatorias ni bibliografía; los anexos quedan fuera. La memoria va por 46.
- **Puntos para consultar con la tutora:**
  - la normativa llama «capítulo obligatorio» al de impacto y al de presupuesto, que hoy son los anexos A y B;
  - pide un título que refleje el desarrollo.
- **Título elegido:** «Diseño y desarrollo de una plataforma de conciencia cibersituacional para la detección de ataques multi-etapa y priorización de incidentes».
  - Puesto en la portada, la portada naranja, la página de autor y el README.
  - Los documentos de reuniones anteriores conservan el título que tenían.

### 2026-11-07 (9) — FA: day2, Zeek y COMISET recorren F1–F3 (el agente de FA se quedó sin uso)
- **Con qué/quién:**
  - el agente de FA, en el worktree `fa-datasets`: adaptadores, cargas y comprobaciones; se quedó sin uso a mitad del cierre;
  - Claude Code, como coordinador: verificó todo en ClickHouse y Redpanda, revisó las campañas, cerró el cuaderno, rehízo 6b de ML-2 con day2 y escribió esta entrada;
  - Javier autorizó los comandos de servicios para completar F1–F3 con los tres conjuntos.
- **Resultado:** los tres conjuntos están en el corpus con sus propios topics y grupos. **F3 no cambia** en ninguna de las tres cargas.
  - **Day2:** 585.479 eventos, 290 alertas y 5 campañas. Hay 4 verdaderas y 1 falsa (P1 por `wininit`/`csrss`), así que la precisión es 0,80. El salto al controlador de dominio no se ve por diseño.
  - **Zeek:** 2.088 eventos normalizados. **No confirma ninguna arista de P2: es otra ejecución de la emulación** (25–51 h antes y sin ningún puerto en común).
  - **COMISET v1:** 99.749 eventos; 3 alertas candidatas a falsa alarma y 0 campañas en solo 6 minutos de un host. Hace falta la v2.
  - **ML-2, 6b con day2:** el perfil cubre las 2/2 técnicas de campaña en el espacio, igual que la ficha G0016.
- **Hallazgos para el ajuste v2 de F3:** el filtro de `wininit`/`csrss` en P1 (se repite en day2) y una limitación del evaluador Sigma con las búsquedas de palabra clave en un campo, registrada como test de fallo esperado.
- **Incidencia:** el cierre del job de normalización falló con particiones vacías (`_NO_OFFSET`) después de publicar todo. Se corrigió solo para FA.
- **Pendiente de Javier:**
  - revisar la verdad de day2 (parcial, 40 técnicas);
  - hacer commit de la rama `fa-datasets` y fusionarla;
  - decidir la v2 de COMISET.
- **Archivos tocados:**
  - rama `fa-datasets`: código nuevo en `pipeline/normalize/` (zeek, comiset, fa_*), `detection/evaluation/fa_*`, `scripts/load_fa_corpus.sh` y filas nuevas en `verdad_datasets.csv`;
  - `docs/encargos/notas-datasets-fa.md`;
  - main: `docs/ROADMAP.md`;
  - fuera de git: `data/fa/`, `data/samples/apt29/day2/` y `data/ml2/detecciones/`.

### 2026-11-07 (10) — Stack completo y cuadros de Grafana al día
- **Con qué/quién:** Javier (pidió levantar el stack y actualizar Grafana); Claude Code (generador, cuadros, comprobaciones y esta entrada).
- **Stack:** `./scripts/up.sh all` (Prometheus y Grafana; el resto ya estaba). OpenCTI está parado.
- **Cuadros:**
  - generados con `infra/grafana/generar_dashboards.py`, en vez de JSON escrito a mano;
  - todos usan FINAL y dos filtros comunes: origen (corpus, atómico, fa, fa_red, fa_benigno) y dataset.
  - **2 · Seguridad:** rehecho; ahora con alertas, técnicas, reglas más ruidosas y campañas.
  - **3 · Calidad:** la cobertura deja de estar escrita a mano y se mide en el bus (normalizados frente a DLQ, por topic): **98,39 % global**. Incluye la tabla de datasets con verdad, alertas y campañas.
  - **5 · Campañas (nuevo):** reducción, precisión automática antes de la revisión, esperado frente a detectado por dataset y detalle.
  - **6 · Validación externa (nuevo):** volumen por origen, falsas alarmas de COMISET por host-hora, red de Zeek y campañas de day2.
  - **1 · Salud:** se añaden la cobertura global y los mensajes en DLQ.
  - Las 34 consultas se probaron contra ClickHouse y las capturas con Playwright no muestran paneles con error.
- **Cifras globales (todos los orígenes):** 1,22 M de eventos, 3.033 alertas y 60 campañas (P1 35, P2 8, P3 17). Precisión automática de 0,63 antes de la revisión manual.
- **Conclusiones de FA:**
  1. **Los patrones generalizan dentro del mismo entorno:** day2, sin reajustar nada, da los tres patrones esperados con precisión 4/5 (IC 95 % 0,38–0,96). No es una validación independiente: es la misma infraestructura y la misma emulación.
  2. **El único falso positivo es sistemático** (`wininit`/`csrss` → LSASS, igual que en F3): una exclusión lo corregiría en los dos.
  3. **La exclusión del controlador de dominio en P2 tiene un coste medido:** se pierde el salto a NEWYORK, que en un ataque real es el objetivo más valioso.
  4. **La capa OCSF generaliza:** 99,7 % en day2 sin mapeadores nuevos, y COMISET entra con un adaptador de entrada.
  5. **La correlación host–red no se puede validar con datos públicos de OTRF:** Zeek es otra ejecución. Hacen falta capturas sincronizadas.
  6. **Sobre actividad normal, las reglas disparan (≈29 alertas por host-hora en el piloto) y las campañas no (0).** Apoya la tesis del Pilar A, pero la muestra son 6 minutos de un host.
- **Mejoras propuestas, por orden:**
  - ajuste v2 medido aparte: exclusión en P1, controlador de dominio en P2 con más evidencia y menos confianza, y evaluador de palabras clave;
  - COMISET v2 y LAB;
  - reglas Sigma de red;
  - un conjunto con host y red sincronizados (AIT LDS v2 o CAM-LDS) o una captura propia;
  - T1003, T1548 y T1569 en el espacio de etiquetas de ML-2.

### 2026-11-07 (11) — Mejoras: ajuste v2 de los patrones, aumento de ML-2, reglas de red y COMISET v2 (en curso)
- **Con qué/quién:** Javier (pidió aplicar las cuatro mejoras propuestas); Claude Code (implementación, mediciones y esta entrada).
- **1. Ajuste v2 de los patrones** (`detection/patterns/v2/`, `detection/evaluation/v2_evaluacion.sql`). Se mide aparte y las cifras oficiales de F3 no cambian.
  - **P1:** excluye las alertas de credenciales de `csrss`/`wininit`.
  - **P2:** el controlador de dominio entra exigiendo ejecución remota o servicio, una herramienta de movimiento lateral como origen (lista positiva, fijada tras ver 3 campañas falsas: optimista) y menos confianza.
  - **Evaluador Sigma:** las palabras clave pasan a ser subcadena. Hay 1.692 alertas nuevas de 2 de las 11 reglas con palabras clave («Mimikatz Use» 45, antivirus en el log de aplicación 1.647), guardadas aparte en `tfg.alerts_kw`. `TFG_SIGMA_PALABRAS_CLAVE=v1` reproduce la semántica antigua.
  - **Resultado:** P1 en atómicos pasa de precisión 0,43 a 0,56 y de exhaustividad 0,47 a 0,74. Recupera Mimikatz en memoria con Empire, que era el hueco de F3. Quita 3 campañas falsas. En APT29 day2 todas las campañas son verdaderas: sale la del Golden Ticket (20.B) y P2 recupera el salto a NEWYORK (16.C).
  - **Para adoptarlo falta:** portarlo a Flink, validarlo con datos no vistos y revisar el volumen de la regla de antivirus.
- **3. Reglas Sigma de red:** las 12 reglas DNS (genéricas y de Zeek) no disparan sobre los 303 registros DNS de Zeek de APT29, y las demás de Zeek son de SMB, RPC o HTTP, que no tenemos. **Integrarlas no aporta alertas con estos datos.** El conjunto con host y red sincronizados (AIT LDS v2, CAM-LDS) necesita los mapeadores de Linux de FA.4: queda planificado, no se improvisa.
- **4. ML-2 aumentado** (`cti/extract/aumento_attack.py`):
  - ejemplos de procedimiento de ATT&CK para T1003, T1548 y T1569, excluyendo APT29;
  - en las 59 técnicas no empeora (F1 por frase 0,598 frente a 0,589);
  - el perfil de APT29 ya contiene las tres técnicas y 6b cubre más técnicas de campaña (day1: 8 en el espacio, frente a 5);
  - hay bastante variación entre semillas.
- **2. COMISET v2 (en curso):**
  - **censo completo del ZIP** (933 GB en 59 min): 202,3 M de registros, 16 hosts y 14 días (27-06 a 20-07-2022), con un 99,98 % de Sysmon;
  - selección: 8 horas por host repartidas por toda su actividad, con un tope de 20.000 registros por hora; salen 110 horas, ~1,75 M de registros y 13 días. Cada hora es un dataset;
  - extracción en marcha; después vienen la preparación (`fa_prepare_sources.py comiset-v2`), la carga aislada y la medida de falsas alarmas.
- **Archivos tocados:** `detection/{evaluator.py,patterns/v2/*,evaluation/{v2_*,fa_comiset_v2_*,fa_prepare_sources.py,test_fa_runtime.py}}`, `cti/extract/{aumento_attack.py,entrenar.py}`, `docs/ROADMAP.md` (F3.5 y 10a).

### 2026-11-07 (12) — COMISET v2 cargado: 0 campañas en actividad normal y un equipo con Atomic Red Team
- **Con qué/quién:** Claude Code (extracción, carga en 4 lotes, análisis y esta entrada), con la autorización de Javier para F1–F3.
- **Extracción:** segunda pasada sobre el ZIP con la selección (110 horas, 1.748.255 registros, todas las celdas presentes, 53 min).
- **Normalización sin servicios:** 99,91 %. Los 1.514 rechazos son Sysmon sin mapeador (22 DNS, 17 tuberías, 26, 6, 15).
- **Carga:** 4 lotes aislados (`fa-comiset-v2-b1…b4`) con la semántica de palabras clave v1, como el pipeline oficial. F3 intacto en todos.
- **Incidencia:**
  - el lote 4 falló al crear topics: Redpanda limita las particiones a ficheros_abiertos/5 y el contenedor tenía 1024;
  - se subió `ulimits nofile` a 65536 en el compose y se recreó Redpanda, comprobando que no se perdió ningún mensaje; se borraron los topics vacíos del intento y se repitió el lote;
  - antes se había probado a bajar `topic_memory_per_partition`, que no era la causa (revertido).
- **Hallazgo:** `desktop-mh88805` (no sigue el patrón `computerNN.domain.es`) tiene Atomic Red Team instalado y ejecutando pruebas el 05-07-2022 entre las 15 y las 18 h. Concentra 1.183 alertas y las 4 campañas. Se reclasifica como `fa_art` en la verdad conocida.
- **Medida de falsas alarmas** en los 15 equipos normales (50,6 horas observadas): 0,95 alertas por host-hora, 0,06 de nivel alto y **0 campañas** (cota superior del 95 %: 0,06 por host-hora).
  - **Las reglas disparan poco sobre actividad normal, y las campañas, nada.**
  - En el equipo con ataques simulados salen 530 alertas por hora y 4 campañas.
- **Grafana:** el cuadro 6 separa `fa_art` de la actividad normal.
- **Archivos tocados:** `detection/evaluation/{fa_comiset_v2_extract.py,fa_comiset_v2_select.py,fa_prepare_sources.py,verdad_datasets.csv}`, `infra/docker-compose.yml` (ulimits de Redpanda), `infra/grafana/generar_dashboards.py` y los JSON regenerados, `docs/ROADMAP.md` (FA.3); fuera de git, `data/external/comiset/{real-v2-censo,real-sample-v2}/` y `data/fa/*comiset-v2*`.

### 2026-11-08 (1) — v2 en Flink, COMISET LAB y laboratorio propio (fa_vm): v2 validada
- **Con qué/quién:** Javier (aprobó el orden LAB → v2 en Flink → validación → cierre de F4 → F5, y meter la VM aparte como `fa_vm`); Claude Code (implementación, cargas nocturnas, análisis y esta entrada).
- **v2 en Flink:** `detection/evaluation/v2_flink.py` repite la detección con la semántica corregida y los patrones v2 sobre topics aislados (`det.v2.<grupo>.*`, grupos `fa-v2-*`). Las campañas van a `tfg.campaigns_v2`; `tfg.alerts` y `tfg.campaigns` (cifras oficiales v1) no cambian.
- **COMISET LAB:**
  - 12 horas de ataque y 6 de control, 600.218 eventos, F3 intacto. Un único equipo detecta despacio (255 ev/s con v1, ~90 con v2), así que se añadió `fa_execute.py --resume`.
  - **v1 = v2: 85 alertas y 0 campañas; 0 alertas en control.**
  - Las etiquetas de LAB son sobre todo ruido de sus reglas (explorer → taskmgr como «inyección»), pero hay un ataque real: la explotación de Remote Mouse da una consola SYSTEM. Se alerta (2 altas), pero P3 no abre campaña porque ninguna regla cubre la elevación. Es un falso negativo de cobertura y no se ajusta sobre el conjunto de validación.
- **Laboratorio propio (F2.3, origen `fa_vm`):**
  - La VM se había borrado. Los datos están en `data/emulation-lab/` y en `VBoxShared`.
  - `emulation/label_dataset.py` está reconstruido y reproduce el CSV final fila a fila (14.895 eventos). `run-lab.ps1` se perdió.
  - Nuevo adaptador `pipeline/normalize/vm_lab.py`, con 5 tests: pasa la hora local a UTC comprobándola contra `UtcTime`, y usa la línea de origen como identidad.
  - Dos datasets, con el corte a las 09:00 UTC: ataque (7.484 eventos) y base (7.461).
  - **v1 = v2 (las mismas 886 alertas por `alert_id`).** El ataque da **P1 = VP**, con 19 evidencias (procdump/comsvcs sobre LSASS, limpieza con fsutil y descarga de procdump), y P2/P3 = VN. La base da 0 campañas en 5 h 49 min.
  - Tres técnicas de cuatro tienen alertas específicas en su ventana. T1055 no tiene ninguna: Defender bloqueó los tests y no hay regla para lo que queda.
  - La campaña arranca 13 min antes por un `reg export` de T1547.001 que dispara «Dumping of Sensitive Hives».
  - La base incluye un reinicio (10:47 UTC) en el que se ejecuta la persistencia que dejó T1547.001 (6 alertas altas). Son verdaderos positivos, no falsas alarmas.
- **Conclusión:** v2 no añade falsas alarmas en datos no vistos y P1 reconoce el único ataque con verdad independiente de reglas. **Se adopta v2 como versión actual para F5 y el portal; las cifras v1 de F3 quedan como las oficiales históricas.**
- **Pendiente:**
  - decisión escrita de OpenCTI (F4.2);
  - validación cruzada de ML-2 aumentado (GPU), perfil STIX y Neo4j;
  - pasar LAB, VM y v2 a la memoria;
  - `fa_lab`/`fa_vm` en Grafana;
  - `autoMemoryReclaim` en `.wslconfig`;
  - volver a levantar los contenedores parados (neo4j, grafana, prometheus, mlflow, portal y redpanda-console).
- **Archivos tocados:**
  - `detection/evaluation/{v2_flink.py,fa_execute.py,fa_prepare_sources.py,fa_comiset_lab_*.py,verdad_datasets.csv}`;
  - `pipeline/normalize/{vm_lab.py,test_vm_lab.py,fa_registry.py}`;
  - `emulation/{label_dataset.py,export-events-clean.ps1}`;
  - `docs/ROADMAP.md` (F2.3, F3.5, FA.0, FA.3 y FA.3b);
  - fuera de git, `data/fa/*lab*`, `data/fa/v2-flink/` y `data/emulation-lab/origen-vboxshared/`.

### 2026-11-08 (2) — F4 cumplida en el código: OpenCTI decidido, ML-2 aumentado adoptado y 15 informes en el grafo
- **Con qué/quién:** Javier (levantó el perfil `cti` y guardó lo anterior); Claude Code (mediciones, scripts, decisiones con reglas fijadas antes de medir y esta entrada).
- **F4.2, OpenCTI frente al plan B. Decidido: el plan B es la capa CTI; OpenCTI queda como perfil opcional, fuera del camino de los datos.**
  - **Recuento de ThreatFox en OpenCTI:**
    - 134.849 indicadores de 135.737: deduplica por patrón (888 repetidos);
    - fusiona 96 familias de malware por nombre o alias;
    - revoca por caducidad: ya hay 4.701 indicadores revocados (47 días de vida para IP y URL, 300 para dominios, 460 para ficheros). **Es su valor añadido real**, y se copiará en el cargador propio como `valid_until`.
  - **Conector de documentos** (`cti/comparativa/opencti_documentos.py`, en modo `workbench`, sin escribir en la plataforma), con las 683 frases de APT29:
    - **0 técnicas**: solo reconoce identificadores `T1xxx` explícitos (13 de 14 en un control);
    - no vale como línea base de ML-2, porque el diccionario propio saca 12;
    - sí reconoce entidades (APT29, SolarWinds, malware, con falsos positivos), útil para el paso 9 (NER).
- **ML-2 aumentado** (`cti/extract/validacion_cruzada_aug.py`), con la regla de no inferioridad fijada antes de entrenar (margen −0,02, IC 95 %):
  - unión aumentada frente a la adoptada: −0,002 por frase, IC 95 % [−0,018, +0,013];
  - el brazo A reproduce exactamente la validación del 07-11;
  - **se adopta el aumentado**: no empeora las 59 técnicas y añade T1003, T1548 y T1569.
- **Perfil STIX de APT29 regenerado** y sustituido en Neo4j: 22 técnicas; entra T1548 y sale T1055; F1 frente a G0016 más campañas de 0,667 (antes 0,655). El anterior está en `apt29-perfil-v1.json`.
- **DoD 5 de F4 (≥ 10 informes):** `cti/extract/perfiles_informes.py` procesa los otros 9 informes de Microsoft. El actor se resuelve por alias exacto en ATT&CK (7 grupos; Storm-0558 y el informe multiactor quedan solo como `report`).
  - En el grafo hay **15 informes y perfiles de 8 actores**.
  - **Generalización a actores nuevos:** precisión media de 0,73 por actor con un solo informe. La exhaustividad es baja (0,11–0,50) porque la ficha de ATT&CK acumula muchas fuentes.
- **Grafana:** el cuadro 6 tiene una sección nueva con las campañas de v1 frente a v2 por origen y una tabla de LAB y del laboratorio propio.
- **Pendiente:**
  - memoria LaTeX (FA, v2, LAB, fa_vm, OpenCTI, ML-2 aumentado y perfiles), con el cuerpo en ≤ 60 páginas;
  - de Javier: los 10 «dudosos» de `revision_fp.md`;
  - `valid_until` en el cargador cuando F5/F6 usen IOCs;
  - después, F5.
- **Archivos tocados:**
  - `cti/comparativa/opencti_documentos.py`, `cti/extract/{validacion_cruzada_aug.py,perfiles_informes.py}` (nuevos);
  - `cti/extract/{perfil_apt29.py,perfil_stix.py}`;
  - `infra/grafana/generar_dashboards.py` y el JSON del cuadro 6;
  - `docs/ROADMAP.md` (rev. 6);
  - fuera de git: `data/ml2/{cv_aug,stix,resultados}/` y `data/cti/opencti/documentos/`.

### 2026-11-08 (3) — Memoria: validación externa, ajuste v2, OpenCTI y ML-2 aumentado
- **Con qué/quién:** Javier (pidió ir pasando a la memoria FA, v2, LAB, la VM, OpenCTI, ML-2 aumentado y los perfiles); Claude Code (redacción y esta entrada).
- **Cuerpo:** de 46 a **50 páginas** (límite 60). Quedan unas 10 para F5–F9, así que el detalle va a los anexos.
- **Nueva sección 3.14 «Ampliación del corpus y validación externa»** (`sections/validacion.tex`):
  - el ajuste v2 y sus cifras en los atómicos;
  - tabla de los seis conjuntos externos (day2, Zeek, COMISET real, equipo con Atomic Red Team, COMISET LAB y laboratorio propio);
  - la tasa de falsas alarmas sobre actividad normal (0,95 alertas y 0 campañas por equipo y hora);
  - la decisión de adoptar v2, manteniendo v1 como cifras de referencia, y sus límites.
- **Nuevo anexo G «Detalle de la validación externa»:** carga aislada, censo y selección de COMISET, ruido de las etiquetas de LAB, adaptador del laboratorio propio (zona horaria e identidad), reconstrucción del etiquetado y pérdida de `run-lab.ps1`, alertas por ventana y reinicio de la línea base.
- **Plano CTI (3.15):**
  - valor añadido medido de OpenCTI (deduplicación y caducidad), su conector de documentos (0 técnicas) y la decisión;
  - el aumento de ML-2, con su regla de no inferioridad y su resultado;
  - los perfiles de 15 informes y 8 actores, con una precisión media de 0,73 en actores nuevos.
- **Anexo de ML-2:** tabla de la validación cruzada aumentada, perfil de APT29 regenerado y tabla por actor.
- **Retoques:**
  - Pilar A: trabajo pendiente y límites, ahora con referencias a 3.14;
  - el laboratorio (3.12) ya está integrado;
  - Resultados remite a 3.14;
  - trabajo futuro: cobertura de reglas de elevación;
  - anexo de reproducibilidad: Neo4j en uso, OpenCTI opcional y los topics de FA y v2;
  - bibliografía: COMISET (Zenodo, Data in Brief 2025) y Atomic Red Team.
- Compila sin referencias sin resolver ni líneas desbordadas.

### 2026-11-15 (1) — F5 arranca: plan revisado, modelo del grafo e inventario observado
- **Con qué/quién:** Javier (aprobó replantear F5 y pidió mantener Dagster o Airflow para automatizar algo); Claude Code (plan, inventario, código y esta entrada).
- **Plan de F5 revisado** (ROADMAP rev. 7):
  - ML-3 aprende sobre el grafo de ATT&CK (predecir la siguiente técnica probable), porque la red del corpus tiene 4 equipos y ahí no se puede entrenar;
  - el bucle neurosimbólico queda como «el modelo propone la técnica, Datalog comprueba si es factible en esta red»;
  - inventario real más una capa sintética declarada;
  - **Dagster se mantiene** y orquesta el ciclo del grafo (feed de IOCs, campañas, hechos → Soufflé → rutas, métricas), después de que funcione a mano;
  - orden: primero lo simbólico (núcleo del 28-02), después analítica, orquestación y ML-3.
- **Inventario de la materia prima:** 4 equipos en dos subredes, un quinto sin monitorizar, la infraestructura del atacante y el origen del RDP; sesiones, privilegios y conexiones reales.
  - **Los dos días de APT29 son dos montajes distintos** (cambia el SID del dominio y los usuarios). Cada día es un escenario: se diseña con el día 1 y se valida con el día 2.
- **`graph/model.md`:** tres capas (conocimiento, inventario observado, escenario sintético), con la procedencia en cada nodo y relación (`observado`, `inferido`, `sintetico`) y 7 reglas de inferencia escritas.
- **`graph/inventory/`:** construcción pura con 12 tests, extracción de ClickHouse y carga idempotente en Neo4j. Las direcciones públicas se agrupan en un nodo `internet`.
- **En Neo4j:** `apt29-day1` (40 nodos, 101 relaciones) y `apt29-day2` (39 y 106), con las 10 campañas v2 enlazadas a sus equipos y a sus técnicas de ATT&CK. La capa de conocimiento no cambia.
- **Siguiente:** capa sintética (activo crítico y vulnerabilidades), instalar Soufflé y las primeras reglas Datalog sobre el día 1.
- **Archivos tocados:** `graph/{model.md,__init__.py,inventory/*}`, `docs/ROADMAP.md`; fuera de git, `data/graph/`.

### 2026-11-15 (2) — F5: capa sintética, Soufflé y primeras reglas Datalog
- **Con qué/quién:** Javier (pidió seguir con la capa sintética y Soufflé); Claude Code (diseño, código, mediciones y esta entrada).
- **Capa sintética** (`graph/seed/`), todo con `origen: sintetico`:
  - 3 vulnerabilidades con cifras reales (CVSS de NVD, EPSS de FIRST, catálogo de explotadas de CISA; consultados hoy): Zerologon en el controlador de dominio, SMBGhost en NASHUA y la elevación local de BITS en UTICA;
  - regla: una vulnerabilidad remota solo se asigna si su servicio se observó en ese escenario (SMBGhost entra el día 1 y se omite el día 2);
  - 4 activos con criticidad y la posición del adversario.
- **Cargador único** `graph/cargar.py` para las dos capas (antes `graph/inventory/cargar.py`): cada capa regenera solo lo suyo.
- **Soufflé 2.5** como imagen Docker (`infra/souffle/`, SHA-512 de la release comprobado), perfil `reason`, sin red. Se eligió Docker porque en WSL no hay `sudo` y porque queda reproducible.
- **Primeras reglas** (`graph/datalog/attack.dl`, 12 reglas) y exportador de hechos desde Neo4j (`graph/datalog/exportar.py`):
  - alcanzabilidad por conexión observada o por misma subred (inferida y marcada);
  - la traza de la derivación sale como grafo Y/O (`app` y `pre`);
  - `confirmed` enlaza cada paso con la campaña del Pilar A que lo confirma.
- **Resultado en el día 1:** el razonador deriva la cadena real y las campañas confirman todos sus pasos (escalada en SCRANTON, robo de credenciales, salto a NASHUA por tres puertos, robo de credenciales allí). Además deriva lo posible que no ocurrió: el dominio por Zerologon y NASHUA por SMBGhost.
- **Pendiente:**
  - la regla de acceso inicial se cumple también en NASHUA, que alcanza al C2 porque ya estaba comprometido: falta el orden temporal;
  - validar en el día 2 sin tocar las reglas;
  - tests de las reglas, extracción de rutas e importación a Neo4j como `(:AttackPath)`.
- **Archivos tocados:** `graph/{cargar.py,model.md,seed/*,datalog/*}`, `graph/inventory/extraer.py`, `infra/{docker-compose.yml,souffle/Dockerfile}`, `docs/ROADMAP.md`.

### 2026-11-15 (3) — F5.3: rutas de ataque con traza, tests de las reglas y validación en el día 2
- **Con qué/quién:** Javier (pidió seguir con el siguiente paso); Claude Code (diseño, código, validación y esta entrada).
- **Acceso inicial corregido con el orden temporal.** La conexión con el servidor del adversario es consecuencia del compromiso, no condición. La regla queda como hipótesis (sesión interactiva y salida al exterior) y se confirma solo en el equipo que contacta primero. Los números de Soufflé son de 32 bits: el tiempo se exporta en segundos desde el inicio del escenario.
- **Rutas** (`graph/datalog/razonar.py`): lanza Soufflé, lee el grafo Y/O (`app`, `pre`, `confirmed`) y elige por activo la mejor prueba con dos criterios (más respaldada por evidencia y más corta). Cada ruta guarda la traza completa y el SHA-256 de las reglas. Entran en Neo4j como `(:AttackPath)`, capa `derivada`.
- **Tests** (`graph/datalog/test_reglas.py`): 12 de reglas con Soufflé sobre hechos mínimos y 5 de la búsqueda de pruebas. Con los del inventario y la capa sintética, 35 en `graph/`.
- **Validación, con las reglas congeladas (`979d765d21a0`):**
  - día 1 (diseño): 4 de 4 campañas explicadas; la ruta más respaldada a NASHUA es la cadena real, 4 pasos confirmados;
  - **día 2 (validación): 3 de 6.** Quedan sin explicar los dos movimientos laterales y el robo de credenciales en NEWYORK. Causa: las cuentas que usa el adversario (mscott, kmalone) solo tienen sesiones de red en los eventos, y la regla de robo de credenciales pide una sesión interactiva.
- **Mejoras candidatas (v2, a medir aparte):** credenciales por inicio de sesión de red desde un equipo comprometido, y credenciales de todo el dominio al administrar el controlador (DCSync). Cautela: solo hay dos escenarios.
- **Siguiente:** decidir con Javier la v2 de las reglas; después F5.2 (analítica con GDS) y Dagster.
- **Archivos tocados:** `graph/datalog/{attack.dl,exportar.py,razonar.py,test_reglas.py}`, `graph/{cargar.py,model.md}`, `graph/seed/{apt29.json,construir.py,test_construir.py}`, `docs/ROADMAP.md`.

### 2026-11-15 (4) — F5.3: v2 de las reglas; la causa del día 2 estaba en el inventario
- **Con qué/quién:** Javier (dio paso a continuar con la v2 propuesta); Claude Code (diagnóstico, código, mediciones y esta entrada).
- **Diagnóstico corregido.** La regla que se había propuesto («inicio de sesión de red desde un equipo comprometido ⇒ credenciales») se descartó antes de implementarla: habría explicado el salto a NEWYORK con kmalone, que entra 15 min después del salto, hecho como mscott. Mirando los procesos, mscott trabaja en UTICA y SCRANTON desde el primer minuto de la captura, sin inicio de sesión registrado: **ya tenía la sesión abierta**. El fallo estaba en los hechos, no en las reglas.
- **Regla 8 del inventario:** sesión previa a la captura (procesos de una cuenta sin inicio de sesión suyo, o más de 2 min antes del primero). Relación `HAS_SESSION`, inferida. No se dispara cuando los procesos empiezan con un inicio de sesión de red, que es el salto lateral.
- **v2 de las reglas** (`attack_v2.dl`): incluye la v1 sin tocarla; las sesiones previas cuentan en R1, R3 y R4; y R12, el volcado del directorio desde el controlador (DCSync).
- **Resultados:** la v1 no cambia (4 de 4 y 3 de 6). La v2 da 4 de 4 el día 1 y **6 de 6 el día 2**, con la cadena real completa: 6 pasos, los 6 confirmados, y las cuentas correctas (mscott hacia NEWYORK, kmalone hacia SCRANTON).
- **Cautela declarada:** la v2 se ajustó tras ver el día 2 y no hay tercer escenario. La referencia de generalización es el 3 de 6 de la v1. La v2 es la versión actual del grafo (`rules_version: v2`).
- **Tests:** 51 en `graph/`; la clase de la v2 hereda los de la v1.
- **Lección:** antes de añadir una regla que explique un resultado, comprobar que lo explica por la razón correcta. Aquí la primera idea cuadraba las cifras con la cuenta equivocada.
- **Siguiente:** F5.2 (analítica con GDS) y Dagster (F5.5); después ML-3.
- **Archivos tocados:** `graph/datalog/{attack_v2.dl,exportar.py,razonar.py,test_reglas.py}`, `graph/inventory/{construir.py,extraer.py,test_construir.py}`, `graph/{cargar.py,model.md}`, `infra/docker-compose.yml`, `docs/ROADMAP.md`.

### 2026-11-15 (5) — F5.2 y F5.5: analítica con GDS y ciclo orquestado con Dagster
- **Con qué/quién:** Javier (pidió la analítica de grafos y Dagster para automatizar el ciclo); Claude Code (diseño, código, pruebas y esta entrada).
- **Grafo de derivación en Neo4j:** además de las rutas elegidas, se cargan todos los estados del adversario y todas las aplicaciones de regla (`:AttackState`, `:RuleApp`). Es lo que da sentido a la analítica: la red tiene 4 equipos, pero el grafo de derivación tiene 51 y 63 nodos.
- **F5.2 (`graph/analytics/gds.py`, GDS 2.13.13):**
  - red: el controlador de dominio es el más central y el equipo de entrada el segundo punto de paso;
  - cuellos de botella: cada estado lleva los activos que se pierden si se corta (análisis exacto), y se compara con la intermediación de GDS, que sobrevalora los estados con alternativas;
  - Dijkstra con costes (0 confirmado, −ln(EPSS) si hay vulnerabilidad, 1 el resto): **solo 3 de 4 caminos el día 1 y 2 de 4 el día 2 son ataques válidos**, porque GDS no entiende que una regla necesita todas sus precondiciones. Las rutas se siguen sacando con la búsqueda de pruebas propia.
- **F5.5:**
  - `graph/pipeline.py`: el ciclo completo con un comando, sin orquestador;
  - Dagster 1.13.30 en el perfil `orchestration`, imagen construida sobre la de Soufflé (sin socket de Docker ni `.env` montados);
  - 5 activos particionados por escenario y `caducidad_indicadores`; sensor `campanas_nuevas` (lanza el ciclo cuando cambian las campañas en ClickHouse) y planificación diaria de la caducidad;
  - probado dentro del contenedor: el ciclo del día 2 en unos 8 s, 6 de 6 campañas explicadas.
- **Caducidad de indicadores** (`cti/feeds/caducidad.py`, idea de OpenCTI en F4.2): 29.810 de 135.737 caducados a 15-11-2026.
- **Estado de F5:** parte simbólica cumplida (DoD 1, 2, 3 y 6). Falta ML-3 (DoD 4 y 5).
- **Pendiente:** arrancar el servicio de Dagster (`./scripts/up.sh orchestration`) y verlo en la interfaz; el feed de ThreatFox como activo; pasar F5 a la memoria.
- **Tests:** 66 (los de `graph/`, la caducidad y el cargador STIX).
- **Archivos tocados:** `graph/{pipeline.py,cargar.py,model.md,analytics/*,datalog/{razonar,exportar,test_reglas}.py}`, `cti/feeds/{caducidad,test_caducidad}.py`, `orchestration/*`, `infra/{docker-compose.yml,dagster/Dockerfile}`, `scripts/up.sh`, `docs/ROADMAP.md`.

### 2026-11-15 (6) — F5.4: ML-3 evaluado (resultado negativo) y bucle neurosimbólico
- **Con qué/quién:** Javier (dio paso a ML-3); Claude Code (protocolo, código, evaluación y esta entrada).
- **Protocolo fijado antes de entrenar** (`ml/graph/evaluar.py`): 227 entidades de ATT&CK v19.2 (172 grupos y 55 campañas, 4.704 relaciones, 222 técnicas padre); reparto en 5 bloques **por familia** (un grupo y sus campañas atribuidas van juntos, para no filtrar información); por entidad, 5 repeticiones ocultando el 30 % de sus técnicas; métricas por entidad; sin búsqueda de hiperparámetros.
- **Resultados** (202 entidades evaluadas):
  - popularidad MRR 0,610; `knn_tecnicas` 0,670; **`knn_entidades` 0,691**; FastRP de GDS 0,598; combinado 0,679;
  - **los modelos aprendidos no superan a la mejor línea base** (FastRP −0,093 [−0,126, −0,060]; combinado −0,012 [−0,024, +0,001]);
  - mirar la consulta sí aporta frente a la popularidad (+0,081 [+0,048, +0,113]).
- **Decisión por la regla fijada:** el bucle usa `knn_entidades`. No se ajustó nada tras ver las cifras ni se entrenó una GNN.
- **Bucle neurosimbólico** (`ml/graph/bucle.py`): tras cada campaña, el modelo (entrenado sin la familia de APT29) propone técnicas, y el razonador da la frontera de pasos factibles; solo se presenta lo que alguna regla factible realiza, con el equipo o la cuenta.
- **Evaluación del bucle** (caso de estudio, 8 transiciones en 2 escenarios):
  - el paso siguiente real estaba en la frontera del razonador en **6 de 8**; las otras dos son repeticiones que no cambian el estado del adversario;
  - el modelo solo tenía la técnica nueva en los puestos 43, 18 y 151 de 222; tras verificar, 2, 2 y 4, entre 3 o 4 opciones;
  - 8,8 de las 10 primeras propuestas del modelo no tienen regla en el razonador;
  - frente al plan, 5,2 aciertos de 10 con el modelo y 6,0 con la popularidad.
- **Lectura:** el bucle funciona y cumple su garantía (nada se presenta sin derivación), pero en este corpus el valor lo pone la parte simbólica. Se informa como resultado, no se maquilla.
- **Estado:** DoD de F5 cumplido (ROADMAP rev. 9). Falta pasar F5 a la memoria LaTeX.
- **Tests:** 69 (13 nuevos en `ml/graph/`).
- **Archivos tocados:** `ml/graph/{datos,evaluar,bucle,test_evaluar,test_bucle}.py`, `graph/datalog/tecnicas.json`, `docs/ROADMAP.md`; fuera de git, `data/ml3/`.

### 2026-11-15 (7) — Memoria: Pilar B (sección 3.16 y anexo)
- **Con qué/quién:** Javier (dio paso); Claude Code (redacción y esta entrada).
- **Cuerpo:** de 50 a **54 páginas** (límite 60). Quedan 6 para F6, F7 y las conclusiones: el capítulo de Resultados (2 páginas de protocolo) habrá que condensarlo cuando llegue F7.
- **Nueva sección 3.16 «Pilar B: grafo de ataque razonado»** (`sections/pilarB.tex`):
  - grafo con procedencia (conocimiento, observado o inferido, sintético y derivado) y las dos normas de la capa sintética;
  - razonamiento en Datalog, con las dos diferencias frente a MulVAL (hechos observados y refuerzo por evidencia) y la ruta como prueba;
  - validación con la tabla v1/v2, la causa en el inventario, la corrección descartada y la cautela (referencia: 3 de 6);
  - analítica: cuellos de botella exactos y los dos límites medidos de GDS;
  - ML-3 con su tabla, el resultado negativo dicho sin rodeos y el bucle neurosimbólico (6 de 8);
  - orquestación.
- **Nuevo anexo «Detalle del Pilar B»:** las 8 reglas del inventario, la capa sintética, la tabla de reglas del razonador, las 8 transiciones del caso de estudio del bucle y la analítica y orquestación.
- **Otros:** el diagrama de arquitectura marca ya como construidos el grafo y la inteligencia; tabla de servicios (Soufflé, Dagster, GDS); trabajo futuro (cobertura del razonador y más datos para el aprendizaje); bibliografía: Soufflé, Knuth 1977, FastRP, EPSS y Dagster.
- Compila sin referencias ni citas sin resolver.

### 2026-12-19 — Plan hasta el MVP de febrero, formato A4 y F6 preparada
- **Con qué/quién:** Javier (decidió el formato, el objetivo de febrero y que los extras no obliguen); Claude Code (mediciones, documentos y esta entrada).
- **Memoria en A4 con 2,5 cm a los lados.**
  - A la plantilla le falta `a4paper` y el PDF salía en tamaño carta. La normativa (GISD v15, §8) no fija márgenes; pide un máximo de 60 páginas de cuerpo y seguir la plantilla.
  - El cuerpo baja de 54 a **48 páginas**. **Falta el visto bueno de la tutora.**
  - Corregidas las tablas y la fórmula que se salían del margen (la peor, 91 pt con el formato anterior). La mayor que queda es de menos de 2 pt.
- **Propuestas a la tutora (HydraDB, Jev y agente detector)** en el ROADMAP como fase **FB**, extra y sin compromiso. No se empieza antes del MVP. Neo4j sigue siendo la decisión vigente. Falta incorporar la respuesta de la tutora.
- **Plan hasta el 05-02-2027** (ROADMAP rev. 10, §5): F6 y portal en diciembre, F7 hasta el 7 de enero, exámenes solo con memoria, y presentación con demo y guion la primera semana de febrero. La normativa fija el examen entre 25 y 40 minutos: se prepara una exposición de 20, con versión de 15.
- **F6 preparada** (`scoring/model.md`), con lo medido sobre las 69 campañas v2:
  - 57 de 69 (83 %) tienen severidad «alta»: ordenar por severidad no prioriza;
  - solo 10 tienen grafo, y son dos ataques: el top-10 no sirve para medir estabilidad;
  - la coincidencia con CTI y la anomalía no tienen dato: van como «sin dato», nunca como 0;
  - ML-4 pasa a extra: la gravedad prevista salía de los mismos factores que usaría el modelo.
- **Neo4j no arrancaba sin Internet.** Pedía GDS a la web en cada inicio, aunque ya estaba en el volumen. Ahora `docker-compose.yml` solo pide APOC, que viene en la imagen. Probado con una copia de los datos: 15 s y las mismas 10 campañas que ClickHouse. Después se recreó el contenedor real: sano, con GDS 2.13.13 y los mismos datos.
- **WSL sin Internet:** la puerta de enlace de WSL y `docker0` tenían la misma IP (172.17.0.1). Resuelto con `"bip": "10.200.0.1/24"` en `/etc/docker/daemon.json` (copia previa en `daemon.json.bak-20261219`). Bajar `docker0` no bastaba: la IP seguía siendo local.
- **Dependencias:** `pytest` 9.2.0 y `httpx` 0.29.0 en `.venv`. `python -m scoring.comprobar` da todo correcto.
- **Desviación de las normas:** se arrancaron y pararon `clickhouse` y `neo4j` para consultar datos, cuando los servicios los maneja Javier. No se escribió nada en ellos. Después, Javier autorizó a ejecutar los comandos necesarios y a hacer estos commits y push, siempre a su nombre y sin coautores.
- **Siguiente:** cerrar D1–D5 y empezar `scoring/factors.py`.
- **Archivos tocados:** `docs/ROADMAP.md`, `scoring/{model.md,comprobar.py,__init__.py}`, `infra/docker-compose.yml`; en la memoria, `main.tex`, `sections/{pilarA,desarrollo}.tex` y `anexos/{pilarB,ml2,reproducibilidad}.tex`.

### 2026-12-19 (2) — F6: priorización explicable y API
- **Con qué/quién:** Javier (aceptó D1–D5 y autorizó comandos, commits y push); Claude Code (implementación, mediciones y esta entrada).
- **Decisiones D1–D5 cerradas** tal como se propusieron (§2 y `scoring/model.md`).
- **Protocolo antes de medir:** etiquetas, métricas y límites se dejaron en un commit (`3cde922`) antes de calcular ninguna puntuación.
- **Etiquetas de las 69 campañas v2:** 54 reales y 15 falsas. 26 se apoyan en revisión manual: 19 heredan la de F3 y **7 son nuevas, pendientes de que las confirme Javier** (`detection/evaluation/revision_campanas_v2.csv`, fuente «revision 19-12-2026»).
- **Hecho:**
  - `scoring/`: factores, puntuación con desglose y narrativa, carga en `tfg.incidents` (repetible) y evaluación;
  - `api/`: los cinco puntos del MVP, de solo lectura, con OpenAPI en `/api/docs`;
  - 43 tests.
- **Resultados:**
  - AUC de 0,68 frente a 0,58 de la severidad, con una diferencia de +0,10 [−0,10, 0,31]: **no se demuestra la mejora**;
  - en los 10 primeros es peor (0,80 frente a 0,91), y en P3 no supera al azar (0,47);
  - desempata: 26 valores distintos frente a 4;
  - es estable: con ±30 % en los pesos, la tau-b no baja de 0,84;
  - en el día 2 de APT29, los dos primeros son las campañas que tocan el controlador de dominio;
  - la explotabilidad no ordena nada (de 0,9939 a 0,9981), y los factores de contexto no se pueden validar: las 10 campañas con grafo son reales.
- **⚠️ Hallazgo sobre F3, por decidir:** en `LSASS_campaign_01`, la única evidencia de P1 son dos `reg export` de `gatherNetworkInfo.vbs`, un script de Windows para ver la configuración de red. No es el volcado con Mimikatz. P1 acierta en esa captura por casualidad, así que **«7 de 7 variantes» sería 6 de 7** si se exige que la evidencia sea del robo. Afecta a `pilarA.tex`, al ROADMAP (F3) y al portal. No se ha cambiado nada.
- **Corregido sobre la marcha:** las fechas de `tfg.incidents` se guardaban con una hora de menos, porque el cliente toma por hora local las que no llevan zona. Tiene test.
- **Pendiente:**
  - F6 no está en la memoria todavía;
  - `tfg.incidents` no se rehace sola: hay que lanzar `scoring.cargar` cuando cambien las campañas (se puede añadir a Dagster);
  - la API se arranca a mano; su contenedor va con F8.
- **Siguiente:** F8, conectar el portal a la API.
- **Archivos tocados:** `scoring/*`, `api/*`, `infra/clickhouse/init/05_incidents.sql`, `detection/evaluation/revision_campanas_v2.csv`, `docs/ROADMAP.md`, `README.md`.

### 2026-12-19 (3) — Corrección del «7 de 7», F6 en la memoria y cómo mejorarla
- **Con qué/quién:** Javier (pidió corregir, pidió la investigación y fijó la forma de trabajo); Claude Code (cambios, mediciones y esta entrada).
- **Decisión de Javier: desde F7 se trabaja paso a paso.** Nada de hacer una fase entera de una vez. Anotado en el ROADMAP.
- **Corregido: P1 detecta 6 de las 7 variantes de LSASS, no 7.** En `LSASS_campaign_01` la evidencia es de un script de red, no del volcado.
  - La precisión por campaña de F3 pasa de 0,69 a **0,67** [0,54, 0,78]: 18 falsas de 55.
  - El criterio 2 de F3 queda cumplido a falta de una variante.
  - El ancla sigue siendo la familia `T1003.*`, con otro motivo: 5 campañas verdaderas de v2 no tienen ninguna alerta `T1003.001`.
  - Cambiado en la memoria (`pilarA.tex`, anexo de falsos positivos), ROADMAP, README, SQL, Grafana y portal. Las entradas antiguas de esta bitácora no se tocan.
  - Las otras seis variantes se han revisado: su evidencia sí es del volcado.
- **F6 en la memoria:** nueva sección 3.17 «Pilar C» (`sections/pilarC.tex`), con el resultado sin adornos. Cuerpo: 51 páginas.
- **Por qué F6 sale floja** (`scoring/mejoras.md`):
  - 10 de las 15 campañas falsas son ataques reales leídos con el patrón equivocado, así que la pregunta no era la buena;
  - no hay campañas de actividad normal con las que comparar;
  - con 15 falsas casi nada se puede demostrar.
- **Pista más prometedora:** contar cuántas reglas distintas saltan en el mismo equipo en una hora. En la máquina virtual propia separa ataque y actividad normal con un AUC de 0,95, frente a 0,61 de la severidad. Sale de un artículo de 2026 con ocho conjuntos de datos. Es una exploración, no un resultado.
- **Pista descartada:** la fiabilidad de cada regla según su historial. Daba 0,83, pero baja a 0,51 al apartar las capturas del mismo mes.
- **⚠️ Otro caso como el de la 01, por decidir:** la campaña de robo de credenciales en NASHUA (APT29, día 1) se apoya en un `Get-Process` remoto. Afecta a más partes de F3 y no se ha cambiado.
- **Comprobado:** tipos, lint y 481 tests del portal; memoria compilada sin referencias rotas.
- **Pendiente de Javier:** elegir opción de mejora, decidir NASHUA y confirmar las 7 etiquetas.
- **Archivos tocados:** `scoring/{mejoras.md,exploracion.py,model.md}`, `docs/*`, `detection/*`, `infra/grafana/*`, `frontend/src/*`; en la memoria, `sections/{pilarA,pilarC,desarrollo,resultados}.tex`, `anexos/{revision_fp,reproducibilidad}.tex` y `ref.bib`.

### 2026-12-19 (4) — Protocolo para mejorar F6 (paso 1)
- **Con qué/quién:** Javier (eligió la opción A y pidió el protocolo); Claude Code (documento y esta entrada).
- **Hecho:** `scoring/protocolo-ataque-normal.md`. Compara la variedad de reglas con la severidad en siete escenarios de AIT que no usó el artículo de referencia. Se ha escrito antes de puntuar nada en ellos: solo se han contado alertas.
- **Encontrado al escribirlo:**
  - **Los horarios de ataque de AIT no sirven como etiqueta.** La exfiltración por DNS está activa desde el principio y el horario solo marca lo que pasa tras detenerla. Se usarán las etiquetas por evento de los mismos autores (3,4 MB, sin descargar).
  - **Puede no quedar margen:** en el escenario publicado, la severidad ya llega a 0,99. El paso 2 lo comprueba y, si es así, se para.
  - **El 0,95 de la máquina virtual es optimista:** sus alertas se etiquetan por sesión, y eso favorece a la variedad. No decide.
- **Pendiente de Javier:** revisar el protocolo, en especial la mejora mínima de 0,05, y autorizar la descarga de las etiquetas.
- **Siguiente:** paso 2, solo con su visto bueno.
- **Archivos tocados:** `scoring/{protocolo-ataque-normal,mejoras}.md`, `docs/ROADMAP.md`.

### 2026-12-19 (5) — Mejora de F6, paso 2: etiquetas y código comprobados
- **Con qué/quién:** Javier (aprobó el protocolo y la descarga); Claude Code (código, tests y esta entrada).
- **Hecho:** `scoring/ataque_normal.py` calcula severidad, variedad y acumulación. Solo abre `russellmitchell`, el escenario ya publicado.
- **Resultado: se cumplen las tres comprobaciones.**
  - Las etiquetas por evento cubren los ocho escenarios y casan una a una con las alertas.
  - Se reproducen las seis cifras del artículo, con una diferencia máxima de 0,005.
  - La severidad deja margen: 0,64 con el AUC ajustado. La variedad da 0,91, pero es un solo escenario ya publicado y no decide.
- **Corregido:** el protocolo decía que etiquetar por horario inflaría el resultado. En este escenario pasa lo contrario. La decisión no cambia.
- **Aviso para el paso 3:** todo el ataque está en un solo equipo, con 17 alertas normales. Se añaden dos comprobaciones informativas que no deciden.
- **Siguiente:** paso 3, abrir los siete escenarios nuevos, solo con el visto bueno de Javier.
- **Archivos tocados:** `scoring/{ataque_normal,test_ataque_normal}.py`, `scoring/{protocolo-ataque-normal,mejoras}.md`, `docs/{datasets-externos,ROADMAP}.md`.

### 2026-12-19 (6) — Mejora de F6, paso 3: la variedad gana a la severidad
- **Con qué/quién:** Javier (dio el visto bueno); Claude Code (código, medición y esta entrada).
- **Orden:** el criterio se subió en código (`2aa8bc3`) antes de abrir los siete escenarios. Se midió una vez; la repetición posterior da el mismo fichero.
- **Resultado: cumple el criterio.** La variedad gana a la severidad en los siete escenarios de AIT, con un AUC ajustado medio de **0,92 frente a 0,61** (p = 0,016).
- **Límites encontrados:**
  - sin ajustar por regla no hay diferencia: las dos rozan el 1;
  - no ve la exfiltración lenta por DNS, que repite una sola alerta;
  - son siete variantes del mismo entorno Linux, con todo el ataque de equipo en un solo servidor.
- **Lo que no arregla:** el 0,68 de F6. Casi todas las campañas propias ya tienen la variedad al máximo, y como tercer factor lo bajaría a 0,65. Sirve para ordenar alertas, no campañas.
- **Siguiente:** paso 4, decidir dónde se usa. Opciones en `scoring/mejoras.md`. La memoria no se ha tocado todavía.
- **Archivos tocados:** `scoring/{ataque_normal,test_ataque_normal,exploracion}.py`, `scoring/ataque_normal.json`, `scoring/{protocolo-ataque-normal,mejoras}.md`, `docs/ROADMAP.md`.

### 2026-12-20 — Mejora de F6, paso 4: dónde se usa la variedad y cómo arreglar sus fallos
- **Con qué/quién:** Javier (delegó la decisión y pidió mejorar los fallos); Claude Code (análisis, propuesta y esta entrada).
- **Decisión:** la variedad ordena las alertas. La puntuación de campañas no cambia.
- **Propuesta, por aprobar:** juntar las alertas repetidas en una fila por regla, equipo y episodio. Probado con datos ya vistos, así que es exploratorio:
  - la exfiltración lenta deja de perderse: 47.183 alertas pasan a 2 filas y una sale entre las primeras;
  - la ventaja aparece sin ajustar: 0,97 la variedad y 0,62 la severidad;
  - de media, 280.541 alertas pasan a 218 filas; las propias, de 6.927 a 1.040.
- **Descartado:** mezclar variedad y severidad en un solo orden. Mejora en AIT, pero en la máquina virtual propia baja de 1,00 a 0,80.
- **Windows:** hay tres conjuntos publicados con alertas de Sigma etiquetadas (3,3 MB, sin descargar). El principal, DEDALE, incluye movimiento lateral entre equipos Windows.
- **Siguiente:** paso 5a, el protocolo para Windows, solo con el visto bueno de Javier.
- **Archivos tocados:** `scoring/{exploracion.py,mejoras.md,protocolo-ataque-normal.md}`, `docs/ROADMAP.md`.

### 2026-12-20 (2) — Mejora de F6, paso 5a: protocolo para Windows y las filas agrupadas
- **Con qué/quién:** Javier (lo pidió); Claude Code (documento y esta entrada).
- **Hecho:** `scoring/protocolo-filas-windows.md`, escrito antes de descargar los datos. Pendiente del visto bueno de Javier.
- **Lo que fija:**
  - una fila son las alertas de la misma regla y equipo sin huecos de más de una hora, y toma su mayor variedad;
  - solo decide DEDALE, con cada día de ataque en un equipo como un caso;
  - el criterio es el mismo de antes: p < 0,05 y al menos 0,05 de mejora media;
  - si alguna alerta de ataque queda escondida en una fila normal, se habla antes de adoptarlo.
- **Parada:** con menos de seis casos, DEDALE no puede decidir.
- **Corrección:** se había escrito que DEDALE se parece a P1 y P3. Se parece a P2 (movimiento lateral), y sus credenciales se copian de un servidor, no de LSASS.
- **Siguiente:** paso 5b (código, descarga de 3,3 MB y medida), solo con el visto bueno.
- **Archivos tocados:** `scoring/{protocolo-filas-windows,mejoras}.md`, `docs/ROADMAP.md`.

### 2026-12-20 (3) — Mejora de F6, paso 5b: se para sin medir
- **Con qué/quién:** Javier (aprobó el protocolo y la descarga); Claude Code (código, comprobación y esta entrada).
- **Orden:** el código con el criterio se subió (`e6770db`) antes de descargar los tres conjuntos (3,3 MB).
- **Resultado:** no se ha medido. DEDALE solo da **3 casos** (días de ataque con alertas en un equipo) y el protocolo pedía 6. De las 51 alertas de ataque, 43 son del mismo día.
- **Error de estimación:** se esperaban hasta 14 casos por el calendario del ataque. La mayoría de esos días no hacen saltar ninguna regla.
- **El código es correcto:** reproduce las nueve cifras publicadas por alerta. La primera comprobación falló en SOCBED porque se comparaba la variedad contada con la corregida por azar, que es la publicada.
- **Dato nuevo:** en DEDALE agrupar reduce poco, de 1.819 alertas a 1.373 filas.
- **Siguiente:** Javier elige cómo se ordena la lista de alertas. Por filas, Windows queda sin validar.
- **Archivos tocados:** `scoring/{filas_windows,test_filas_windows,ataque_normal,exploracion}.py`, `scoring/{protocolo-filas-windows,mejoras}.md`, `docs/{ROADMAP,datasets-externos}.md`.

### 2026-12-20 (4) — Mejora de F6: los dos órdenes a prueba y propuesta del paso 5c
- **Con qué/quién:** Javier (delegó el orden y propuso probar los dos); Claude Code (exploración, propuesta y esta entrada).
- **Exploración en DEDALE, no valida nada** (tres casos de una campaña): por filas, la variedad da 0,95 y la severidad 0,63. En el 10 % más alto entran 50 de las 51 alertas de ataque con la variedad y 7,7 con la severidad.
- **Agrupar no esconde ningún ataque** en DEDALE, que era el riesgo principal.
- **Lo que no ve ninguno de los dos:** un túnel SSH que deja una sola alerta.
- **Decisión:** la lista tendrá los dos órdenes y empezará por variedad.
- **Visto con las alertas propias:** 6.927 alertas en 1.040 filas. Sin filtrar por captura, un solo equipo copa los primeros puestos.
- **Siguiente:** paso 5c (tabla y API), solo con el visto bueno de Javier. Propuesta en `scoring/mejoras.md`.
- **Archivos tocados:** `scoring/filas_windows.py`, `scoring/filas_windows_exploracion.json`, `scoring/{protocolo-filas-windows,mejoras}.md`, `docs/ROADMAP.md`.

### 2026-12-20 (5) — Mejora de F6, paso 5c: la lista de alertas en la base de datos y en la API
- **Con qué/quién:** Javier (aprobó el paso); Claude Code (código, comprobación y esta entrada).
- **Hecho:** tabla `tfg.alert_rows`, su carga (`python -m scoring.cargar_alertas`) y `GET /api/alerts`, con los dos órdenes, filtros y las reglas que explican cada puesto.
- **Comprobado** con la API levantada: 6.927 alertas en 1.040 filas, 196 de algún incidente. Los dos órdenes coinciden con el código del protocolo y repetir la carga no duplica.
- **Límite encontrado:** dentro de un equipo la variedad casi empata, así que ordena equipos y momentos, no sus filas. Afecta a las 106 capturas, de 128, con un solo equipo.
- **Descartado:** redondear la variedad y desempatar por severidad. En AIT bajaría de 0,97 a 0,90.
- **No se ha tocado** la puntuación de incidentes, el portal ni la memoria.
- **Siguiente:** paso 5d, la lista en el portal, o el paso 6, la memoria. Lo elige Javier.
- **Archivos tocados:** `infra/clickhouse/init/06_alert_rows.sql`, `scoring/{cargar_alertas,test_cargar_alertas,exploracion}.py`, `api/{main,datos,modelos,test_api}.py`, `scoring/{model,mejoras}.md`, `docs/ROADMAP.md`.

### 2026-12-20 (6) — Mejora de F6, paso 6: el orden de las alertas en la memoria
- **Con qué/quién:** Javier (aprobó el paso); Claude Code (redacción, compilación y esta entrada).
- **Hecho:** sección «Orden de las alertas» en el Pilar C y Anexo J con el detalle. Se actualizan el estado del arte, los resultados, el trabajo futuro, el glosario y las licencias.
- **Qué dice:** la variedad ordena mejor que la severidad en Linux (0,92 frente a 0,61, siete de siete). Windows queda sin validar por filas: la prueba se paró con 3 casos de 6. Lo demás va marcado como exploratorio.
- **Citas nuevas:** Uetz et al. (prepublicación), AIT Alert Data Set, DEDALE y Wilcoxon, con los datos comprobados en arXiv y Crossref.
- **Corregido de paso:** Dagster, Soufflé y FastAPI figuraban como previstos en las licencias y ya están en uso. Cuatro cifras de la tabla del protocolo estaban redondeadas dos veces; la decisión no cambia.
- **Comprobado:** compila sin citas ni referencias rotas, 111 páginas, y las páginas nuevas se han revisado a la vista.
- **Siguiente:** lo elige Javier: revisar el texto, decidir NASHUA o proponer F7.
- **Archivos tocados:** `Memoria/sections/{pilarC,estadoarte,resultados,conclusiones,glosario}.tex`, `Memoria/anexos/{orden_alertas,licencias}.tex`, `Memoria/{main.tex,ref.bib}`; en el código, `scoring/{mejoras,protocolo-ataque-normal}.md`.

### 2026-12-20 (7) — Márgenes de la memoria y decisión sobre NASHUA
- **Con qué/quién:** Javier (pidió las dos cosas y delegó la decisión); Claude Code (cambios, comprobación y esta entrada).
- **Márgenes:** 2 cm a los lados (antes 2,5) y cabecera a 1 cm del borde. El cuerpo pasa de 53 a 47 páginas. La normativa de GISD no fija márgenes.
- **NASHUA (`585dd855…`): falsa, categoría M.** Su acceso a LSASS es un `Get-Process` remoto que abre 120 procesos, una vez cada uno. Evidencia en `scoring/mejoras.md`.
- **Sin aplicar todavía:** la etiqueta y las cifras de F3, F6 y la memoria siguen contándola como real.
- **Archivos tocados:** `Memoria/main.tex`; en el código, `scoring/mejoras.md`.

### 2026-12-20 (8) — NASHUA marcada como falsa y cifras recalculadas
- **Con qué/quién:** Javier (aprobó aplicarlo); Claude Code (recálculo, documentos, memoria y esta entrada).
- **Qué cambia:** F3 pasa de 18 a 19 campañas falsas de 55 (precisión de 0,67 a 0,65; intervalo de 0,52 a 0,77). En F6 quedan 53 reales y 16 falsas, y el AUC de la puntuación baja de 0,68 a 0,65 (severidad, 0,58). La conclusión no cambia: no se demuestra que ordene mejor.
- **Transición bidireccional de P1:** se rehizo P1 con y sin ella. Solo añade la campaña de NASHUA, que es falsa, y 2 evidencias de 19 en la máquina virtual propia. **El patrón se queda igual** y la memoria lo dice; se revisará en una posible v3.
- **Pilar B:** la ruta confirmada a NASHUA se apoya en campañas reales. Una de las 4 campañas explicadas del día 1 es la falsa. No se ha vuelto a ejecutar nada.
- **Comprobado:** 96 pruebas de `scoring` y `api` y 481 del portal. La memoria compila sin avisos (47 páginas de cuerpo).
- **Archivos tocados:** en el código, `revision_campanas_v2.csv`, `f3_revision_fp.md`, `scoring/`, `docs/scenarios/apt29-day1.md`, ROADMAP, README, cuadro 05 de Grafana y cuatro textos del portal; aquí, Pilares A, B y C y los anexos de revisión y del Pilar B.

### 2026-12-20 (9) — Mejora de F6, paso 5d: la lista de alertas en el portal
- **Con qué/quién:** Javier (aprobó el paso); Claude Code (código, comprobación y esta entrada).
- **Hecho:** sección Alertas (`/alertas`), la primera del portal que lee la API. Dos órdenes, filtros de captura y nivel, y el motivo del puesto de cada fila.
- **Casi empate dentro de un equipo:** no se cambia la variedad. Un aviso lo dice y manda a mirar el nivel.
- **Sin la API** se enseña una copia fechada de las mismas 1.040 filas (`python -m api.exportar_portal`), y la página lo dice.
- **Añadido a la API:** `GET /api/alerts/datasets`, para poder abrir la lista por captura.
- **Comprobado:** la copia y la API dan lo mismo en los dos órdenes y con filtros. Pasan 509 pruebas del portal y el recorrido en navegador a tres anchos.
- **Pendiente en F8:** que Incidentes lea la API; hasta entonces no se puede pasar de una fila a su incidente.
- **No se ha tocado** la memoria ni la puntuación.
- **Archivos tocados:** `api/{main,datos,modelos,test_api,exportar_portal}.py`, `frontend/src/api/{alertas,fuente}.ts`, `frontend/src/paginas/alertas/`, la navegación del portal, `eval/portal/`, `scoring/{mejoras,model}.md`, `docs/ROADMAP.md`.

### 2026-12-20 (10) — F8: Incidentes lee la API, con prioridad y desglose
- **Con qué/quién:** Javier (aprobó el paso y sus tres decisiones); Claude Code (código, comprobación y esta entrada).
- **Hecho:** `/incidentes` enseña los 69 incidentes de F6 con su puesto y su puntuación. Al elegir uno se ve cuánto suma cada factor, con qué evidencia, si es observado, derivado o sintético, y qué factores no tienen dato.
- **Dos listas:** 10 con cobertura 1,0 y 59 con 0,4. La puntuación solo se compara dentro de cada una.
- **Las demás pantallas siguen con las 12 campañas de octubre**, y cada lista lo dice. Sus enlaces llevan al incidente actual: 11 de 12 tienen equivalente. La segunda campaña de SCRANTON (03:10) ya no se detecta, y su enlace abre la lista con un aviso.
- **Los 16 falsos no se marcan en la lista.** Se dice en Notas, junto con que no está demostrado que este orden sea mejor que el de la severidad.
- **De una alerta a su incidente**, y también al revés: `/alertas?incidente=<id>` enseña solo sus filas.
- **Sin la API** se enseña una copia fechada de los 69 (`python -m api.exportar_portal`).
- **Cambia el guion del modo presentación:** el paso de incidentes decía 12 campañas y ahora dice 69.
- **Comprobado:** la copia y la API dan lo mismo en el orden, los resúmenes y los 69 desgloses. Pasan 529 pruebas del portal y el recorrido en navegador a tres anchos.
- **No se ha tocado** la memoria, la puntuación ni la API.
- **Siguiente en F8:** la ruta de ataque en el detalle (MVF, punto 3) y los indicadores de Situación (punto 4).
- **Archivos tocados:** `api/exportar_portal.py`, `eval/portal/incidentes.jsonl`, `frontend/src/api/{prioridad,contrato,copia,alertas}.ts`, `frontend/src/paginas/{incidentes,alertas}/`, textos de las demás pantallas, `docs/ROADMAP.md`.

### 2026-12-20 (11) — Demo Lab, D3: pantalla del ataque y mando rehechos para la defensa
- **Con qué/quién:** Javier (pidió un diseño más limpio, pensado para su uso, y animaciones suaves); Codex (primera versión del mando y de la pantalla); Claude Code (rediseño, comprobación y esta entrada).
- **Pantalla:** mapa a todo el ancho y debajo una sola idea por hito: qué pasa, cómo lo sabemos y por qué importa. Letra para verse de lejos, 2D o 3D, claro u oscuro.
- **Mando:** lo que hay en pantalla, lo que viene después y un botón grande. Empieza en avance manual.
- **Animaciones:** de una sola pasada y en el orden del ataque. Volver atrás tarda menos de 0,4 s. Con movimiento reducido no se mueve nada.
- **Excepción de color:** la demo usa un fondo más claro que el portal, porque se ve en proyector y en vídeo.
- **Cambios en piezas comunes del portal:** iconos de activos en un fichero propio, tamaños relativos en la ficha del activo, y maqueta 3D con modo de solo lectura y modo ligero sin tarjeta gráfica.
- **Comprobado:** pruebas del servidor, del mando y de la pantalla compilada, y 104 unitarias. Recorrido del portal en navegador: 89 bien y 4 omitidas, con límites de tiempo ampliados porque el portátil iba lento.
- **No se ha tocado** la puntuación, la API ni la memoria.
- **Pendiente:** ensayo con un móvil y otro portátil reales en la red de la defensa.
- **Siguiente:** la ruta de ataque en el detalle del incidente (MVF, punto 3), con el visto bueno de Javier.
- **Archivos tocados:** `demo/remote/`, `frontend/src/paginas/demo/`, `frontend/src/paginas/conciencia/{iconos,webgl}.ts`, `frontend/src/paginas/conciencia/{GrafoOrganizacion,Maqueta3D}.tsx`, `docs/demo/{d2,README,recordly}.md`, `docs/ROADMAP.md`.

### 2026-12-20 (12) — F8: la ruta de ataque en el detalle del incidente (MVF, punto 3)
- **Con qué/quién:** Javier (aprobó el paso); Claude Code (código, comprobación y esta entrada).
- **Hecho:** el detalle enseña hasta dónde puede llegar el ataque: una ruta por activo, con sus pasos en palabras. Cada paso está confirmado por una detección, con enlace a su incidente, o es solo posible. Los que usan la vulnerabilidad sintética lo dicen.
- **Alcance real:** solo 10 de los 69 incidentes tienen grafo (los dos días de APT29). En los otros 59 la página lo dice. Las rutas son de todo el ataque, no de un incidente. La campaña falsa de NASHUA no confirma ningún paso.
- **Si falta Neo4j pero no ClickHouse:** solo las rutas vienen de la copia, con un aviso.
- **Arreglado de paso:** el detalle era más alto que la pantalla y había que bajar toda la lista para verlo entero. Ahora se desplaza solo.
- **Comprobado:** con la API, sin ella y con Neo4j inaccesible. 644 pruebas unitarias del portal, 22 de la API y recorrido en navegador a tres anchos.
- **Visto y no tocado:** en móvil la página de Incidentes se sale unos 105 px a lo ancho, por la cabecera y los filtros. Ya pasaba antes.
- **No se ha tocado** la puntuación, las reglas del grafo, la API ni la memoria.
- **Siguiente en F8:** los indicadores de Situación desde `/api/stats/overview` (MVF, punto 4), con el visto bueno de Javier.
- **Archivos tocados:** `api/exportar_portal.py`, `eval/portal/`, `frontend/src/api/{rutas,contrato}.ts`, `frontend/src/paginas/incidentes/`, `frontend/e2e/portal.spec.ts`, `docs/ROADMAP.md`.

### 2026-12-20 (13) — F8: los indicadores de Situación, desde la API (MVF, punto 4)
- **Con qué/quién:** Javier (aprobó el paso); Claude Code (código, comprobación y esta entrada).
- **Hecho:** la fila de arriba de Situación enseña toda la detección actual: 69 incidentes en 50 capturas, 6.927 alertas (609 son evidencia de algún incidente) y 3.560.644 eventos guardados. También, cuántos incidentes son de severidad alta o crítica (63), cuántos tienen grafo (10) y el reparto por patrón. Sin la API sale una copia y se dice.
- **Antes** esa fila tenía cifras de octubre (12 campañas, 530.401 eventos, reducción del 99,1 % solo en P1). La reducción y las variantes de LSASS siguen en Evaluación; las técnicas observadas, en la matriz ATT&CK.
- **No se calcula una «reducción» nueva:** la mayoría de las alertas no acaba en ningún incidente, así que 6.927 → 69 no mediría eso. Tampoco se dividen alertas entre eventos, porque los eventos de las capturas atómicas no se guardaron.
- **Siguen con octubre** los paneles de APT29 day1, debajo. Ahora tienen su propio título y lo dicen.
- **Comprobado:** con la API y sin ella. 650 pruebas unitarias del portal, 22 de la API y 92 en navegador (4 omitidas). Todo el contenido cabe en 1440 × 900.
- **Visto y no tocado:** la página Proyecto tiene las fases a 23-09 y da por pendientes F5 y F6. En móvil, Situación se sale unos 275 px a lo ancho; ya pasaba antes.
- **Siguiente:** F7, la evaluación, que es lo que falta para el punto 5 del MVF. Paso a paso y con el visto bueno de Javier.
- **Archivos tocados:** `api/exportar_portal.py`, `eval/portal/`, `frontend/src/api/{resumen,situacion}.ts`, `frontend/src/paginas/situacion/`, `frontend/src/componentes/shell/`, `docs/ROADMAP.md`.

### 2026-12-20 (14) — F7, paso 1: el protocolo de evaluación
- **Con qué/quién:** Javier (aprobó el paso); Claude Code (redacción, contraste de cifras y esta entrada).
- **Hecho:** `docs/evaluation-protocol.md`. Son diez preguntas con su medida, sus datos y lo que no pueden demostrar. Separa lo ya medido de lo que falta: exhaustividad por técnica, ML-1 frente a las reglas, y capacidad y latencia. **No se ha ejecutado ningún experimento.**
- **Encontrado al prepararlo:**
  - El AUC de 0,995 de ML-1 mide el acuerdo con las reglas, porque su etiqueta son las alertas de Sigma. No sirve para decir qué añade.
  - La única verdad ajena a las reglas, el laboratorio propio, solo cubre 4 ventanas de 5 minutos. La comparación B2 queda como caso de estudio.
  - No hay cadena continua hasta la campaña: un paso intermedio va por lotes. Se medirá la latencia hasta la alerta.
- **Decidido en el protocolo, a falta del visto bueno de Javier:** B4 pasa a ser ML-3 frente a la popularidad; no se calcula precisión por técnica; la frase que se escribirá de ML-1 queda fijada antes de medir.
- **Para la memoria, más adelante:** el capítulo de resultados describe todavía la B4 antigua y las métricas del plan inicial. La sección de ML-1 debería decir en el texto principal que la etiqueta son las alertas de las reglas; ahora solo lo dice el anexo.
- **Siguiente:** que Javier lea el protocolo. Después, paso 2: reunir lo ya medido en un comando.
- **Archivos tocados:** `docs/evaluation-protocol.md`, `docs/ROADMAP.md`.

### 2026-12-24 — Zenit y consolidación de F7
- **Con qué/quién:** Javier y Codex.
- **Objetivo:** revisar el protocolo y reproducir los resultados de partida. Renovar la identidad visual sin interferir en las correcciones del portal.
- **Hecho:** P1–P3 y verificación de ML-1 histórico, ML-2, ML-3, Datalog y prioridad de campañas. Repetición con la misma huella. En las 110 capturas comunes la precisión estricta pasa de 36/55 a 43/58. La reducción global pasa del 12,23 % al 7,91 %. De las 1.622 alertas nuevas, 1.605 corresponden a una regla de antivirus y ninguna se agrupa en campaña.
- **Decisiones:** separar la v2 ampliada (53/69) de las 110 capturas de F3. Los once errores de patrón con actividad maliciosa siguen penalizando la precisión principal. COMISET mide volumen observado. La herramienta se llama Zenit, con Z plegada en el portal y la demo.
- **Comprobado:** 99 pruebas de Python, 126 del portal, compilación del portal y de la demo, prueba del mando con la pantalla 2D y 3D. Sin cambios en la detección ni en las tablas.
- **Problemas / pendiente:** el inventario de APT3 encuentra 223.563 líneas JSON y 79 sin el campo principal del segundo formato. Su uso como reserva aún está por validar. Faltan siete confirmaciones y la revisión independiente. El segundo revisor está por confirmar.
- **Siguiente paso:** revisar la consolidación y fijar las etiquetas de referencia antes de medir P4, ML-1, la prioridad por presupuesto y el rendimiento.
- **Archivos tocados:** `docs/{evaluation-protocol,f7-consolidacion,ROADMAP}.md`, programas y resultados en `eval/`, marca en `frontend/` y títulos de `demo/remote/`, más esta bitácora.

### 2026-12-24 — F7, paso 3 y marca de Zenit
- **Objetivo.** Evaluar cobertura por acción observable y preparar la revisión de etiquetas con las predicciones ocultas.
- **Referencia.** Se fijaron los 140 subpasos de MITRE antes del cruce en `be8b155`. Seis están omitidos por inconsistencias de ejecución. Las ventanas y criterios se adaptaron a los originales de OTRF. Son datos retrospectivos usados en diseño y ajuste.
- **Resultado.** De 134 candidatos, 51 tienen evidencia directa en origen, 49 se normalizan y 13 tienen alerta sobre el mismo registro. En nueve coincide la técnica padre. Cuatro llegan a campaña por alerta y otro por un registro de PowerShell. Retirar siete reglas del ejercicio no cambia los 13. En las 104 capturas del análisis complementario se cubren 102 de 190 pares captura y técnica padre.
- **Revisión.** Contraste técnico de las 69 campañas con 28 compatibles, siete con señales de otro patrón y 34 dudosas. Seis de las siete ya tenían etiqueta M. Revisar la posible coexistencia de P1 y P2 en `e29e7a29b5`. De 48 alertas de COMISET, 39 son cambios de registro de tareas. Las etiquetas históricas y la precisión 53/69 se conservan.
- **Validación.** Dos ejecuciones coincidentes. 139 pruebas de Python superadas, 21 de ellas de evaluación. El formulario local de 117 casos oculta predicciones, permite guardar y reanudar y calcula acuerdo después de recoger las respuestas. Faltan cinco referencias de dos campañas. No se publican datos originales ni la clave del lote.
- **Marca.** La nueva Z de Zenit tiene una silueta plana con corte central y colores para fondo claro y oscuro. Se verificaron portal, demo, navegación y favicon.
- **Pendiente.** Recoger las revisiones humanas por separado y adjudicar tras medir el acuerdo si hay dos personas. P5, P9 por presupuesto y P10 siguen fuera de este paso. APT3 permanece en reserva provisional.
- **Archivos.** En el repositorio de código, `docs/f7-subpasos.md`, `docs/ROADMAP.md`, `eval/` y `frontend/`. Esta entrada actualiza también el estado del apartado 4.

### 2026-12-24 — F7, paso 4 · ML-1 y prioridad por presupuesto

- **Objetivo.** Comprobar si ML-1 añade detecciones a igualdad de carga y qué orden de la cola permite ver más hitos de APT29 con el mismo número de filas.
- **P5.** Se calibró la unión con Sigma en 440 ventanas de COMISET de 15 equipos, puntuando cada equipo por separado con los demás. El ajuste principal usa todos. El filtro adicional de indicios de F2 solo deja 36 ventanas de 11 equipos y se informa aparte. Se usaron 200 árboles y diez semillas por modelo, con control de volumen.
- **Resultado.** En la VM, con nivel medio, Sigma y la combinación con ML-1 avisan en 4/4 ventanas de prueba. Entre las 65 de referencia se pasa de 3 a 58. Con nivel alto se pasa de 1 a 57 y se ganan dos ventanas de APT29 del segundo día. Ninguna mejora se sostiene al exigir el mismo coste externo. Se mantiene ML-1 como señal experimental.
- **Matiz.** En la ventana de T1055 las tres alertas de nivel medio o superior se refieren a otra técnica y llegan después del intento bloqueado. Solo tres de las cuatro técnicas presentan alarma con técnica padre coincidente dentro de los intervalos del manifiesto. El 4/4 mide coincidencia por ventana.
- **P9.** Sobre las 67 y 74 filas se comparó la esperanza de hitos distintos al revisar 5, 10, 20 o 50 filas por día. La severidad supera a la variedad en seis de ocho cortes. La variedad gana con 10 y 50 filas del primer día. Los presupuestos se solapan y solo hay dos escenarios.
- **Comprobado.** Tres ejecuciones idénticas con cinco, cuatro y seis procesos, 148 pruebas superadas y verificación de las salidas históricas de consolidación y P4. Las figuras y los CSV se regeneran con `.venv/bin/python -m eval.budgets` y se verifican con `--check`. Sin cambios en la detección, las tablas, el portal ni el trabajo de D4.
- **Documentación.** `docs/f7-presupuestos.md`, `docs/f7-presupuestos-metodo.md`, `docs/ROADMAP.md`, programas y resultados en `eval/`. La revisión humana y APT3 quedan abiertas en el paso 3. P10 requiere un ensayo aislado y acordar previamente las tolerancias de tiempo y acumulación.

### 2026-12-24 — F7, paso 5 · P10 de Zenit

- **Objetivo.** Medir la capacidad de cada etapa y el tiempo de detección con el ritmo de las dos capturas de APT29. Se fijaron antes del ensayo los límites del emisor (p99 de 250 ms y máximo de 1 s) y la acumulación sostenida (tres minutos consecutivos de crecimiento por partición sin vaciarse).
- **Tiempo real.** Tres repeticiones por día, 2.350.101 registros enviados en total. Las seis cumplieron los límites, reprodujeron las mismas 742 y 360 alertas por día y terminaron sin cola. En una ráfaga llegaron a quedar pendientes 18.863 registros en detección. El p99 medio hasta publicación fue de 9,20 y 14,69 s. Hasta consulta en ClickHouse fue de 10,62 y 15,71 s.
- **Cobertura.** Se conserva la referencia de P4. Las 13 acciones con alerta sobre 51 confirmadas tardaron como máximo 2,62 s hasta su primera alerta. Las otras 38 quedan sin tiempo asignado. Las 83 de ejecución desconocida y las seis omitidas se cuentan aparte.
- **Capacidad.** En el día 1 con entradas cerradas, Sigma pasó de 178 a 836 eventos/s al pasar de uno a seis procesos. El factor medio fue de 4,69. Flink reprodujo las cuatro campañas. Los nueve trabajos de los seis ficheros SQL sumaron 20,61 s de media y 103,64 s incluyendo los clientes. Se conservaron las series de CPU y memoria por proceso y contenedor.
- **Portal y modelos.** Nueve consultas con 20 llamadas de calentamiento y 200 medidas por repetición. Se conservó la primera serie con descriptor y se añadió un control por TCP tras detectar una diferencia de transporte. Con el arranque habitual, el resumen tuvo un p99 medio de 113 ms. ML-1 tardó 1,28 s en ajustar diez bosques y ML-3 tardó 0,42 ms en preparar vecinos y popularidad. ML-2 analizó 137 frases en 754 ms con tres modelos cargados. El coste de entrenamiento procede de F4.3.
- **Incidencias.** Se corrigieron la confirmación de desplazamientos del piloto y el recuento de trabajos SQL en el primer intento de capacidad. Se repitieron desde cero. El muestreo de colas tuvo 64 lecturas adelantadas. Incluso tratándolas todas como pendientes, ninguna partición alcanzó 37 muestras seguidas sin un cero inequívoco.
- **Verificación.** Pasaron 296 pruebas de Python y 67 subpruebas. Las 13 pruebas de P10 y los tres comandos de comprobación funcionaron también en una copia limpia sin los datos locales. Los tiempos pueden variar al medir otra vez. La carga actual no permite extrapolar a organizaciones mayores ni estimar la latencia hasta campaña o respuesta.
- **Documentación.** [Informe y reproducción](https://github.com/javiersaguar/TFG-Ciberconciencia/blob/b933be2f10666c51c3e3637079ab3ba4af899d8e/docs/f7-rendimiento.md), condiciones en `docs/f7-p10-metodo.md`, `docs/ROADMAP.md`, programas en `eval/perf/` y resultados en `eval/resultados/p10*`. Quedan abiertas la revisión humana, la decisión sobre APT3 y el paso 6 de F7.

### 2026-12-25 — F8 · Zenit, portal rehecho sin perder funciones

- **Objetivo.** Un portal menos cargado y más fácil de usar antes de seguir con F7, a petición de Javier. Una primera versión reducía las catorce entradas a cinco pantallas y quitaba partes del trabajo. Javier la paró. Se volvió al portal anterior y se unió lo redundante sin quitar funciones.
- **Estructura.** Cinco secciones con submenú en la barra superior y diecisiete apartados. Situación (Resumen, Red y Mundo), Investigación (Incidentes, Alertas, Grafo y Cronología), Respuesta (Plan y Copiloto), Amenazas (Matriz, Actores, Informes e Indicadores) y Plataforma (Flujo de datos, Observabilidad, Evaluación y Proyecto). Las direcciones antiguas siguen valiendo.
- **Datos.** Todas las pantallas leen la API. Se añadieron las evidencias de cada incidente, la situación de cada día de APT29 en el tiempo, la cobertura de las reglas, los cuadros de observabilidad y los grupos, informes e indicadores. Sin API se usa una copia exportada con el mismo código, y la barra lo dice. Un error de la API se enseña y no se tapa con la copia.
- **Red en 3D.** Muestra el ataque real a su ritmo. Se puede probar a aislar un equipo, restablecer una cuenta o corregir una vulnerabilidad y ver qué le queda al atacante. El navegador aplica las reglas de `graph/datalog/contencion.dl`. Una prueba compara el resultado con Soufflé en 2.118 casos. Propone y no ejecuta.
- **Nuevo.** Comparación en 3D de las técnicas vistas con las de cada grupo de ATT&CK, sin atribuir el ataque. Reglas disponibles para cada informe. Consulta de un indicador. Plan de contención con la ruta que corta cada medida. Modo de presentación de ocho pasos.
- **Evaluación.** Seis preguntas con las cifras publicadas de F7, reunidas por `python -m api.exportar_evaluacion`. No se ha ejecutado ningún experimento ni se ha tocado un detector.
- **Diseño.** Paleta más clara, un único acento azul y dos temas con el contraste AA comprobado. Animaciones por debajo de 300 ms, salvo los trazos que explican algo, y desactivables. Sin Recharts.
- **Comprobado.** 932 pruebas del portal y 343 de Python superadas. En navegador, 90 escenas sin la API y 9 con ella, a 1280, 1440 y 1920 px. La revisión sin API descubrió que el modo de presentación perdía el resalte al llegar los datos, y se corrigió. Pantallas miradas una a una en los dos temas, y varias en móvil y tableta.
- **La demo.** `/demo` conserva su paleta en un fichero propio. Con la versión publicada coinciden la posición y el estilo de sus 216 elementos en el paso comparado. En 52 capturas, la mayor diferencia es de 7 niveles sobre 255 en 51 píxeles, por el suavizado de bordes.
- **Cambios en los datos.** Tabla `tfg.rules` nueva en ClickHouse. En Neo4j, un nodo `:Situation` por día y la primera hora de cada tipo de sesión en `LOGGED_ON`. Se regeneran con `detection.cargar_reglas` y `graph.pipeline`.
- **Pendiente.** Ensayo con el móvil y el portátil de la defensa, vídeo de respaldo y la sección del portal en la memoria. F7 sigue con la revisión humana, la decisión sobre APT3 y el informe final.
- **Archivos.** En el repositorio de código, `frontend/`, `api/`, `graph/`, `detection/cargar_reglas.py`, `infra/clickhouse/init/07_rules.sql`, `eval/portal/`, `README.md` y `docs/ROADMAP.md`. En la memoria, la figura de arquitectura, la interfaz de consulta del Pilar C y las licencias.

### 2026-12-25 — F7 · Prueba independiente APT3

- **Referencia previa.** Se cerraron el adaptador y los criterios en [0648f4d](https://github.com/javiersaguar/TFG-Ciberconciencia/commit/0648f4dc27f4b761fd439501d87cc021e8c6322c). Los 136 pares de subpaso y técnica de MITRE se reducen a 104 identificadores. Se vincularon 130 registros a 23 acciones de CALDERA y 45 de Empire antes de cruzarlas con Sigma.
- **Alcance.** Las fechas quedan fuera del corpus de desarrollo y de la tabla de entrada de ML-1. No hubo ajustes del detector. La revisión de la referencia es única y favorece operaciones con rastro claro. APT3 queda separada de APT29 y se considera consumida como reserva.
- **Resultados.** Sobre 223.563 líneas, 198.828 normalizadas. Hubo alerta exacta en 10/23 y 15/45 acciones documentadas, con técnica padre coincidente en 4/23 y 7/44 comparables. Ninguna llegó a una campaña por esas evidencias. La única campaña publicada con la configuración habitual, de Empire, queda sin adjudicar.
- **Incidencias.** Dos reglas concentran el 98,96 % de CALDERA. Una regla de Application se aplica a otros canales. Una campaña P1 de 3.306.151 bytes supera el límite de 1.048.576 del productor. Al ampliar el transporte solo en el banco se publica con 18.154 evidencias, sin vínculos a los registros anotados.
- **Reproducción.** Dos series idénticas con Sigma y Flink aislado. Pasaron 352 pruebas de Python y 67 subpruebas. [Informe e instrucciones](https://github.com/javiersaguar/TFG-Ciberconciencia/blob/d1ffb03c1cf050c29f9e8eaad964d5283c8c66b0/docs/f7-apt3.md). Comprobación local con `.venv/bin/python -m eval.reserve.report --check` y ensayo completo con `bash eval/reserve/run.sh`.
- **Pendiente de F7.** Revisión humana y adjudicación de las etiquetas históricas, informe final y traslado a la memoria. Estudiar el filtrado por canal y la publicación de evidencias voluminosas en una versión posterior.

### 2026-12-25 — Extra FC · Aviso por correo de la situación

- **Objetivo.** Dejar planificada, sin programarla, la idea de Javier de enviar por correo la situación de la amenaza, lo urgente y lo ya hecho.
- **Decisiones.** Tres niveles independientes: redactar con plantilla y copiar, redactar con un modelo y enviar con un botón. Se empieza por el primero, que no necesita cuentas ni conexión. Las reglas siguen decidiendo las medidas y ningún correo sale sin que una persona lo vea. Javier autoriza a usar las claves de API de otro proyecto. No se han copiado ni consultado.
- **Siguiente paso.** Ninguno antes del MVP.
- **Archivos tocados.** `docs/ROADMAP.md` (fase FC), `BITACORA.md`.

### 2026-12-25 — Memoria · Sección del portal y plan para F7

- **Portal.** Nueva sección 3.18, «Zenit: el portal del analista» (`sections/portal.tex`), con el modelo de conciencia situacional de Endsley, la simulación de medidas, dos figuras y sus límites. El principal: no se ha evaluado con analistas. Tres referencias nuevas. Javier había revisado antes el portal.
- **F7.** Leídos los informes publicados. La propuesta de qué incluir, y seis frases de la memoria que F7 contradice, están en `AnotacionesMemoria.md`. No se ha redactado el capítulo de Resultados.
- **Modelos por API.** Decisión anotada en §2 y en el ROADMAP. No se ha programado nada.
- **Comprobado.** La memoria compila sin citas ni referencias rotas: 102 páginas, 50 de cuerpo. Páginas nuevas revisadas a la vista.
- **Para la próxima reunión con la tutora.** Equipo para probar modelos locales (GPT-OSS-20B ocupa unos 15 GB y la GPU propia tiene 8), uso de API cerradas en los extras y visto bueno de los márgenes.

### 2026-12-25 — F7 · Cierre de la v3 y capítulo de Resultados

- **v3.** Terminadas las dos series de v2 y v3 sobre APT3 y la reserva de Splunk Attack Data. Informe en `docs/v3-resultados.md`. Recoge más acciones en campañas, pero el P1 estricto pierde 13 de sus 32 campañas correctas y el P4 abre 105 campañas en la línea base sin ataque del laboratorio.
- **Decisión.** No se adopta. La v2 queda como versión validada y del portal. El filtro por servicio es lo único que conviene incorporar: quita 1.647 alertas y no toca ninguna campaña.
- **Medida añadida después de ver la primera serie.** `eval/v3/operation.py` separa el efecto de cada cambio en el corte histórico. Es descriptiva y así consta en el informe.
- **Memoria.** Capítulo de Resultados nuevo, conclusiones por objetivo, limitaciones, trabajo futuro, los dos resúmenes y Anexo K. Corregidas las frases que F7 contradecía: cobertura ATT&CK, etiquetas del detector de anomalías, rendimiento, latencia y orden de las alertas en Windows. Cuerpo: 55 páginas de 60.
- **Modelos por API.** Javier aclara que todos los datos son abiertos: sirven para los cuatro usos.
- **Una sola orden.** `./scripts/evaluar.sh` recalcula y compara todas las cifras publicadas, y `docs/results.md` las resume.
- **Siguiente paso.** Queda poco código en el núcleo: revisión humana de etiquetas, huecos de la memoria (presupuesto y estado del arte), ensayo físico, vídeo, presentación y envío a la tutora.

### 2026-12-25 — Memoria · Estado del arte completo

- **Hecho.** Cerrados los cuatro huecos del capítulo: estudios sobre fatiga de alertas, extensiones de MulVAL y grafos sacados de informes, IA neurosimbólica en seguridad y tabla comparativa con seis trabajos próximos. Catorce referencias nuevas, comprobadas en Crossref, OpenAlex, arXiv o Semantic Scholar.
- **A destacar.** Se cita el trabajo de la tutora sobre ontologías y riesgo en tiempo real (Sánchez-Zas et al., 2023), que faltaba. Las reglas de MulVAL cubren el 20 % de ATT&CK, y su ampliación de 2026 se prueba con el mismo ejercicio de APT29.
- **Límite.** La tabla compara alcance, no acierto: cada sistema se evaluó con datos distintos. De los trabajos nuevos se han leído los resúmenes publicados, no los artículos completos. Conviene leer HOLMES, RapSheet y Sánchez-Zas antes de la defensa.
- **Comprobado.** Compila sin referencias rotas. El cuerpo sigue en 55 páginas.
- **Siguiente paso.** Presentación: guion, identidad y escenas propuestos, pendientes de aprobación.
- **Archivos tocados.** `Memoria/sections/estadoarte.tex`, `Memoria/ref.bib`, `BITACORA.md`.

### 2026-12-26 — Presentación de la defensa y cierre de la memoria

- **Presentación.** Dos versiones, de 20 y 15 minutos, en `presentacion/`, con guion y tiempos. Cada una es un HTML que funciona sin conexión. Las cifras se han cotejado con la memoria.
- **Presupuesto (Anexo B).** 9.750,01 € con IVA. Son 360 horas (12 ECTS a 30 horas) a 17,70 €/h, según el convenio de consultoría y la cotización de 2026, más ocho meses de amortización del portátil. Todo con fuente publicada. **Dos datos son supuestos:** el precio es el de la tienda del fabricante (2.899 €), no el pagado, y el reparto de horas por tarea es una estimación.
- **Ética (Anexo A).** Corregidas cuatro frases que ya no eran ciertas. La principal: decía que ningún dato venía de una red real, y COMISET sí. Añadidos los sesgos medidos y una cota del consumo del desarrollo.
- **Coherencia.** El 741 y el 742 del primer día de APT29 son correctos los dos: v1 y v2 del evaluador. Ahora se explica, igual que los 290 y 360 del segundo. De las 292 alertas de una sola regla, 286 saltan en menos de nueve segundos, y no en ocho minutos. Ajustados el papel de los pesos aprendidos, la caducidad de los indicadores y las licencias de componentes que no se usan.
- **Cobertura ATT&CK corregida.** La tabla contaba 2.301 reglas cargadas, pero el detector ejecuta 2.093: las 208 de PowerShell nunca se cargaron. Queda en 292 técnicas y un 11,6 % de activación. Explica parte de la pérdida: nueve de las 36 acciones sin alerta son de PowerShell.
- **Comprobado.** Las cifras publicadas de APT3, v3 y rendimiento se recalculan iguales. Compila sin citas ni referencias rotas: 113 páginas, 55 de cuerpo. Páginas nuevas revisadas a la vista.
- **Para la tutora.** La normativa llama «capítulos obligatorios» a los de impacto y presupuesto, y aquí son los anexos A y B. Si los quiere en el cuerpo, ocupan cinco páginas y se llega justo a 60.
- **Queda a mano.** Revisión a ciegas de los 117 casos, precio real del portátil si se quiere poner, y ensayo.
- **Siguiente paso.** E0.1 del plan de extras (`docs/plan-extras.md`, `docs/ROADMAP.md` §5).
- **Archivos tocados.** `Memoria/sections/` (aspectos, presupuesto, desarrollo, pilarA, pilarB, cti, validacion, resultados, conclusiones), `Memoria/anexos/` (implementacion, licencias), `Memoria/ref.bib`.

### 2026-12-26 — Datos en el disco externo y decisiones de los extras (E0.3)

- **Datos.** Unos 70 GB pasan a `D:\TFG-datos`. Los 2.387 ficheros copiados se releyeron enteros y sus SHA-256 coinciden; solo entonces se borraron los originales. En `data/` quedan enlaces, así que el código no cambia.
- **En el equipo se queda** lo que hace falta sin el disco: APT29, APT3, las capturas sueltas y el historial de git de OTRF, el laboratorio propio y los resultados. Las capturas sueltas y el historial volvieron desde el disco porque tres comprobaciones los piden.
- **Comprobado.** Las 11 comprobaciones de `scripts/evaluar.sh` salen correctas con el disco desmontado. Los 194 tests y las diez fuentes de la demo, con el disco conectado.
- **Decisión: el modelo también verá resúmenes de proceso sin alerta**, como señal débil. No puede abrir una campaña solo. Cambia lo fijado en FB.1.
- **Modelos de E3.** Jev no tiene nivel gratuito. Se empieza por dos abiertos que, según sus autores, caben en 8 GB: Laya y Rizzo Flow. Jev queda como referencia de pago, de unos céntimos. Ninguno se ha probado aún.
- **Reserva de Windows.** En disco no queda ninguna: las 98 capturas sueltas de OTRF ya se usaron, y las etiquetas de COMISET LAB las pone otro sistema de reglas. Se propone un sorteo de Splunk Attack Data sobre metadatos.
- **Pendiente.** Compactar el disco virtual de WSL para que `C:` recupere el espacio. Aprobar la descarga de la reserva.
- **Siguiente paso.** E0.1.
- **Archivos tocados (código).** `docs/datos-en-disco.md`, `docs/plan-extras.md`, `docs/ROADMAP.md`.

### 2026-12-26 — Sorteo de la reserva de Windows (E0.2)

- **Hecho.** Sorteadas 120 capturas de Splunk Attack Data: 95 técnicas y 25 familias, 637 MB. Solo se han leído fichas, tamaños y SHA-256; no se ha descargado ni abierto ninguna captura.
- **Sin elegir a mano.** Los criterios se subieron antes del sorteo (`ff04979`) y la semilla es el propio commit de Splunk.
- **Por qué 120.** La v2 ya alertaba nueve de las diez pruebas sueltas de F7. Con 80 capturas útiles, una mejora del 10 % se ve el 82 % de las veces; con 40, el 21 %.
- **Límite.** La mitad ocupa menos de 28 kB: miden acciones sueltas, no campañas ni falsos positivos.
- **Pendiente.** Que Javier apruebe la descarga. Para campañas completas hace falta otra sesión de laboratorio.
- **Siguiente paso.** Descargar y sellar la reserva, y después E0.1.
- **Archivos tocados (código).** `eval/windows_reserve/`, `docs/reserva-windows.md`, `docs/plan-extras.md`, `docs/datos-en-disco.md`, `scripts/evaluar.sh`.

### 2026-12-26 — Reserva descargada y propuesta de usar COMISET entero

- **Reserva (E0.2).** 118 de las 120 capturas están en `D:\TFG-datos\reserva-windows`, con su SHA-256 comprobado y sin abrir hasta E7. Windows Defender bloqueó las otras dos; se cuentan como descartes y no se ha tocado el antivirus.
- **COMISET.** No hay nada más que descargar: el fichero real completo ya está en el disco, con 202,3 millones de registros y 1.792 horas de equipo. Solo se habían usado 110.
- **Propuesta (E0.4).** Partirlo por fecha: una parte para quitar falsas alarmas y aprender lo normal, y otra solo para comprobar. No sube por sí solo las acciones detectadas, porque es actividad normal.
- **Corregido el plan de escalabilidad.** Cada equipo activo emite de media 31 registros por segundo, no 9: la muestra recortaba las horas cargadas. Los 836 registros/s de hoy cubren unos 27 equipos, no 90. La cifra errónea solo estaba en `docs/plan-extras.md`.
- **Siguiente paso.** Que Javier apruebe E0.4; E0.1 sigue pendiente.
- **Archivos tocados (código).** `docs/plan-extras.md`, `docs/reserva-windows.md`, `docs/datos-en-disco.md`.

### 2026-12-26 — Por qué se detectan 13 de 51 acciones de APT29 y plan para subirlo

- **Hecho.** Revisadas una a una las 38 acciones que no dan alerta, y evaluadas todas las reglas de Windows de Sigma con sus campos originales sobre los dos días de APT29. No se ha cambiado nada del sistema. Plan detallado en `docs/plan-extras.md`, E1.
- **Error encontrado en la traducción de Sigma a OCSF.** 340 de las 2.093 reglas cargadas no pueden saltar, porque la traducción pierde campos que piden. Y las de borrado del registro saltan también con escrituras: 39 de las 48 alertas publicadas como ruido en COMISET son ese error.
- **Escalera medida.** Hoy, 13. Con la traducción arreglada, 16. Con el resto de reglas y mapeadores, 18. Con las de caza, 22. Las otras 29 no las cubre ninguna regla pública de Sigma.
- **Objetivo, sin medir:** de 33 a 38 con reglas propias de comportamiento y secuencias. Dos acciones no se distinguen de un uso normal.
- **Detección mixta.** Ayuda, pero por el contexto antes que por un modelo: 15 de esas 29 acciones las hace un proceso que también tiene una alerta de nivel medio o superior.
- **Contra el sobreajuste.** Cinco condiciones por regla, y dos cifras siempre: APT29 como caso conocido y la reserva sellada como generalización.
- **COMISET entero (E0.4), aprobado.** Extracción en marcha, solo hacia el disco externo: el programa se niega a escribir en el interno. El resultado irá en otra entrada.
- **Pendiente de decidir.** Empezar por E1.0. Descargar evtx-baseline y DEDALE. Corregir en la memoria «2.093 reglas» y el origen del ruido de COMISET.
- **Corrección.** En el plan de extras ponía 15 de 51. La cifra correcta es 13, que es la que ya daba la memoria.
- **Siguiente paso.** E1.0, si Javier lo aprueba. E0.1 sigue pendiente.
- **Archivos tocados (código).** `docs/plan-extras.md`, `docs/datos-en-disco.md`, `detection/evaluation/fa_comiset_completo.py` y su prueba.

### 2026-12-26 — COMISET REAL entero en el disco externo (E0.4)

- **Hecho.** Leídos los 202.304.794 registros sin fallos, en 2 h 3 min. Partidos por fecha: 1.269 horas de equipo para ajustar y 519 para comprobar. El equipo con Atomic Red Team queda apartado.
- **Guardado.** 2.404.211 registros en 1.782 ficheros, 0,95 GB comprimidos, todo en `D:\TFG-datos\external\comiset\real-completo`. De los accesos entre procesos solo se guardan los que van a LSASS; el resto está contado por hora.
- **Comprobado.** Las líneas de cada fichero coinciden con el manifiesto. Hay 226 registros repetidos, copias exactas, que se quitan al cargar. Huellas en `SHA256SUMS`. En el disco interno no se ha escrito ningún dato.
- **Lo que enseña.** El 99,3 % de COMISET son accesos entre procesos. Solo hay procesos nuevos en 816 de las 1.788 horas de las dos partes, 34.307 en total. El ruido de las reglas de procesos se dará también por hora con procesos nuevos, para no hacerlo parecer menor.
- **Límite.** No hay registros de Security ni de PowerShell, ni servicios instalados. Para esas reglas siguen haciendo falta evtx-baseline o DEDALE.
- **Corrección.** El plan estimaba 6 millones de registros y dos horas para pasarlo por el sistema. Son 2,3 millones y unos 47 minutos a 836 registros/s. Aún no se ha pasado.
- **Siguiente paso.** E1.0, si Javier lo aprueba. E0.1 sigue pendiente.
- **Archivos tocados (código).** `docs/plan-extras.md`, `docs/datos-en-disco.md`.

### 2026-12-26 — Traducción de Sigma rehecha (E1.0) y propuesta de reglas nuevas

- **Hecho (E1.0).** Las mismas reglas de Sigma, bien traducidas: **16 de 51 acciones de APT29** en lugar de 13, sin perder ninguna, y las 53 campañas correctas de la v2 conservadas. La v2 no se ha tocado; esto es el primer paso de la v4.
- **Corrección importante.** Las reglas de la v2 que no podían saltar son **497 de 2.093, no 340**: 16 críticas y 235 altas. La primera cuenta solo miraba los campos que faltaban. Pueden saltar 1.596, no 1.753. En la memoria sigue poniendo «2.093 reglas» sin matizar.
- **Cómo se sabe que ahora está bien.** Dos pruebas automáticas: cada una de las 2.086 reglas cargadas salta con un registro fabricado para ella, y la traducida coincide con la original en 4,9 millones de registros. Además pasa los 186 casos de regresión de SigmaHQ; la v2 pasaba 159.
- **Diseño.** Una sola tabla que leen el normalizador y las reglas, en vez de dos listas que podían contradecirse. Se retiran 7 reglas que no pueden saltar en ningún sistema.
- **Ruido.** 0,57 alertas por equipo y hora en 1.269 horas de COMISET, frente a 2,59 de la v2. El 59 % es Deep Freeze, un programa del aula.
- **Efecto no buscado.** Aparecen 25 campañas nuevas y 13 son falsas: el agente de Azure abre LSASS y Windows lo anota dos veces. Contar la pareja una vez las quita sin perder nada. Va a E1.1.
- **¿Una versión más nueva de Sigma?** Comparada con la del 22-12-2026: trae 30 reglas nuevas y corrige 159, pero **no detecta ni una acción más**. Conviene actualizar por mantenimiento, dentro de E1.2. 26 acciones no las cubre ninguna regla pública.
- **Propuesta de reglas propias (E1.4), sin implementar.** 16 borradores medidos, que añadirían hasta 21 acciones. Cinco reglas están listas para un primer bloque: llevarían de 16 a 21. Con todo, el techo es 41, y once de esas acciones dependen de reglas que solo han cazado algo en APT29.
- **Límite.** La v4 lee ficheros, aún no está conectada a Redpanda. El ruido de las reglas de Security y PowerShell sigue sin medir.
- **Siguiente paso.** Que Javier decida si se empieza por el primer bloque de reglas nuevas o por E1.1. E0.1 sigue pendiente.
- **Archivos tocados (código).** `detection/v4/`, `eval/v4/`, `eval/resultados/v4/`, `docs/v4-traduccion.md`, `docs/plan-extras.md`.

### 2026-12-27 — Primer bloque de reglas propias (E1.4)

- **Hecho.** Cinco reglas nuevas en formato Sigma (a1, a2, a3, c1 y f2), solo en la v4. **23 de 51 acciones de APT29**, frente a 16 en E1.0 y 13 en la v2, sin perder ninguna. La v2 sigue intacta.
- **Lo que no ha empeorado.** Mismo ruido (0,57 alertas por equipo y hora; ninguna es de las reglas propias), ninguna alerta propia en las 74 capturas benignas y las mismas campañas que en E1.0.
- **Orden.** Las condiciones y los umbrales se confirmaron en la rama antes de la medida final. Los borradores ya se habían probado con esos datos, así que es un filtro, no una prueba de que generalicen.
- **Fuera de APT29.** 118 alertas revisadas una a una: 110 son del ataque y 8 de programas normales (Winlogbeat y un guion del plan de energía).
- **Decisión.** f2 y c1 ya no miran la extensión, porque cambiarla era una evasión gratis. Por eso f2 ve también 9.A.1 y 9.A.2, aunque solo porque el programa del ataque se llama `python.exe`. Con otro nombre serían 21.
- **Decisión.** a1 da una alerta por hora para el mismo proceso y destino. Un programa de APT29 daba 348 iguales.
- **Límite.** COMISET solo tiene 44 consolas y 11 órdenes de PowerShell, así que el ruido cero dice poco de a2, a3 y f2. f2 es la que más puede molestar en una empresa.
- **Pruebas.** 56 nuevas: por cada regla, un ataque, casos normales y evasiones. Pasan las 463 del proyecto.
- **Siguiente paso.** E1.1: contar una vez la pareja de avisos de Windows, que quita las 13 campañas falsas. Pendiente de aprobación.
- **Archivos tocados (código).** `detection/rules/`, `detection/v4/`, `eval/v4/medir.py`, `eval/resultados/v4/`, `docs/v4-reglas-propias.md`, `docs/plan-extras.md`.

### 2026-12-27 — Una apertura cuenta una vez (E1.1)

- **Hecho.** Windows anota cada acceso a un objeto dos veces, al pedirlo (4656) y al usarlo (4663). La v4 cuenta ya una sola alerta por regla y apertura. **Desaparecen las 13 campañas falsas del agente de Azure**, siguen las 53 correctas y no se pierde ninguna campaña de un ataque. APT29 sigue en 23 de 51.
- **Decisión.** Se une por el identificador de apertura (`HandleId`), el proceso y el objeto, como indica Microsoft, y no por cercanía en el tiempo, que era la prueba anterior. Sin identificador no se une nada.
- **Comprobado.** Las 43 alertas quitadas tienen su pareja en los registros crudos, con un programa distinto. 0 diferencias entre la regla traducida y la original.
- **El filtro por servicio de la v3 no hacía falta.** Desde E1.0 cada regla mira solo su registro: las 1.647 alertas de antivirus ya no salen.
- **Límite.** Queda una campaña falsa, la abre Sysmon con cuatro aperturas distintas. COMISET no trae registros de Security, así que el efecto en uso normal está sin medir.
- **Pruebas.** 23 nuevas. Pasan las 486 del proyecto.
- **Siguiente paso.** E1.2: cargar las reglas públicas que ya existen (PowerShell, caza y otras) y decidir cuáles son alerta y cuáles señal. Pendiente de aprobación.
- **Archivos tocados (código).** `detection/v4/`, `eval/v4/medir.py`, `eval/resultados/v4/`, `docs/v4-aperturas.md`, `docs/v4-traduccion.md`, `docs/plan-extras.md`.

### 2026-12-27 — Reglas públicas que faltaban, y alertas separadas de señales (E1.2)

- **Hecho.** La v4 carga 2.801 reglas de Sigma, en la versión de diciembre: las de PowerShell, las de caza y las de amenazas emergentes que la v2 no leía. **26 de 51 acciones de APT29 con alerta**, frente a 23, y **31 contando señales**. Ninguna se pierde.
- **Lo que no ha empeorado.** Ruido de 0,58 alertas por equipo y hora (límite, 1), las 53 campañas correctas y ninguna nueva en actividad normal. Hay 6 campañas más por revisar, todas en capturas de ataque.
- **Decisión.** Una regla nueva es alerta o señal según su nivel y su ruido medido, no según su carpeta. Una señal se guarda aparte: no sale en la bandeja ni abre campañas. Son 91 reglas.
- **Orden.** Condiciones confirmadas en la rama antes de medir. Después de la primera medida se pasó a señal una regla de caza que saltaba con el agente de Azure y reabría cinco campañas falsas. Ese cambio solo podía bajar las cifras, está anotado, y se repitió la medida entera.
- **Límite.** 76 reglas nuevas que avisan miran registros que ninguna captura normal trae, y su ruido está sin medir. Una de ellas da 7.A.2. Sin esa acción serían 25.
- **Límite.** Las reglas que ya avisaban en la v2 conservan su trato. Con la misma vara para todas serían 24 de 51. Queda como decisión aparte.
- **Corrección.** La cobertura de ATT&CK de la v2 es de 2.093 reglas y 292 técnicas, no 2.301 y 300: contaba reglas que no carga.
- **Pruebas.** Pasan las 504 del proyecto, y los 43 ficheros sellados de la v2 no han cambiado.
- **Siguiente paso.** E1.3: los mapeadores que faltan (servicios, WMI, DNS, tuberías, controladores). Pendiente de aprobación. DEDALE (63 GB) es lo que haría falta para medir el ruido de PowerShell y Security.
- **Archivos tocados (código).** `detection/v4/`, `eval/v4/medir.py`, `eval/resultados/v4/`, `docs/v4-reglas-publicas.md`, `docs/plan-extras.md`, `docs/datos-en-disco.md`, `README.md`.

### 2026-12-27 — La memoria, también en inglés
- **Qué hay.** `Memoria/en/` es la memoria completa en inglés británico: 111 páginas, con los mismos capítulos, anexos, tablas y figuras. Se compila con `make ingles`.
- **Qué comparte con la española.** El formato (`preambulo.tex`, sacado de `main.tex`), las imágenes, la bibliografía y los dos resúmenes. El PDF español sale con el mismo texto y la misma bibliografía que antes.
- **Cómo van a la par.** `Memoria/en/comprobar.py` guarda qué versión española tradujo cada fichero y compara etiquetas, citas, referencias, tablas y **todas las cifras**. El hook `pre-commit` no deja guardar un cambio en español sin su traducción. Se salta con `SIN_INGLES=1`.
- **Qué no comprueba.** Si la traducción es buena. Eso hay que leerlo.
- **En español a propósito.** Las dos capturas del portal, los textos que escribe la herramienta y los títulos de las leyes. Los nombres de la escuela y del departamento son los oficiales. El del grado, «Bachelor of Science in Data Engineering and Systems», es el que usa la web de la ETSIT; no consta como traducción oficial.
- **Archivos tocados.** `Memoria/en/`, `Memoria/{main,preambulo}.tex`, `Memoria/{ref,textos}.bib`, `Memoria/Makefile`, `.githooks/pre-commit`, `.gitignore`, `README.md`, §3.

### 2026-12-27 — Registros que faltaban y la misma vara para todas las reglas (E1.3)

- **Hecho.** La v4 lee los registros de Windows que ningún mapeador recogía: DNS, tuberías, suscripciones de WMI, controladores, flujos, borrados, servicios y los avisos del propio Sysmon. Entran las 59 reglas que esperaban: **2.860** en total.
- **Decisión de Javier: las reglas antiguas se miden como las nuevas.** Una regla de nivel bajo o ruidosa deja señal aunque ya avisara en la v2. APT29 queda en **25 de 51 con alerta** (eran 26) y **32 con señales** (eran 31). Baja a propósito: dos acciones pasan a señal y entra 15.A.2.
- **Ruido.** De 0,58 a **0,06** alertas por equipo y hora en COMISET. Se descartan tres programas legítimos concretos (Deep Freeze, la directiva de grupo y Sysmon) con filtros en el formato de Sigma.
- **DEDALE, descargado al disco externo.** Son 27 GB de registros de 30 equipos Windows, con la huella correcta. En 20 horas de sus semanas normales, 18 millones de registros, no queda **ninguna alerta**. Las semanas 3 y 4 no se han abierto: son la prueba de E1.9.
- **Corrección.** DEDALE no trae PowerShell ni accesos a objetos de Security. El plan decía que serviría para medir ese ruido, y no es así.
- **Campañas.** Siguen las 53 correctas y ninguna nueva en actividad normal. Quedan 18 nuevas en capturas de ataque, las mismas que en E1.2, por revisar a mano. P3 no es del todo repetible: una campaña perdió su primer paso al repetir la medida.
- **Orden.** Condiciones confirmadas en la rama antes de medir. La primera medida incumplía dos. Una regla abría una campaña falsa en la línea base: se añadió un criterio igual para todas (la que abra una campaña en actividad normal, deja señal) y se repitió todo. Otra daba 4.023 alertas en DEDALE y pasó a señal por el límite de ruido.
- **Motor.** Recuerda los registros ya evaluados que son iguales en todos los campos que miran las reglas. Las alertas son idénticas. Un proceso evalúa unos 5.000 registros por segundo.
- **Límite.** 491 reglas que avisan miran registros que ni COMISET ni DEDALE traen, sobre todo de PowerShell y Security.
- **Pruebas.** Pasan las 536 del proyecto, y los 43 ficheros sellados de la v2 no han cambiado.
- **Siguiente paso.** E1.6, llevar la v4 al sistema completo, o el segundo bloque de reglas propias (E1.4). Pendiente de que Javier elija.
- **Archivos tocados (código).** `detection/v4/`, `detection/rules/filtros/`, `eval/v4/`, `eval/resultados/v4/`, `docs/v4-registros.md`, `docs/plan-extras.md`, `docs/datos-en-disco.md`, `docs/datasets-externos.md`.

### 2026-12-27 — La v4 funciona como servicio (E1.6)

- **Hecho.** La v4 lee de Redpanda, normaliza y detecta en un solo servicio, y se guarda en ClickHouse en temas y tablas propios, a la vez que la v2. **Da las mismas alertas, una a una, que leyendo los ficheros** (14.732 alertas, 13.025 señales y 3.647.403 eventos), también matando 12 procesos a mitad de la carga.
- **Decisión.** Todo lo que sale de un lote se publica en una transacción junto con la posición de lectura. La memoria de aperturas ya contadas vive en Redpanda y la hereda el proceso que toma la partición.
- **Velocidad.** Una alerta se puede consultar en 1,1 s como mucho en el minuto y en la ráfaga más cargados de APT29. Un proceso admite 2.960 registros por segundo, y cuatro, 5.475. Con seis no mejora, porque una partición lleva el 49 % de los registros. La v2 tardó hasta 21,10 s reproduciendo el día entero: no es la misma prueba.
- **Motor.** Los arranques de proceso eran el 4 % de los registros y el 62 % del tiempo. Ahora se miran juntas las alternativas de un mismo campo: entre 1,8 y 3 veces más rápido, con las mismas alertas y los mismos campos.
- **RSigma, descartado.** Las reglas son la mitad del trabajo del servicio. Un motor infinitamente rápido como mucho lo doblaría.
- **P3 ya es repetible.** Cuando dos evidencias llevan el mismo milisegundo, la v2 las ordena según llegan, y la campaña podía cambiar de identificador. En la v4 el orden es fijo. Salen las mismas 84 campañas con llegadas en distinto orden. Una empieza 61 segundos antes que en E1.3.
- **Encontrado en la v2, sin tocar.** Si un equipo vuelve a un estado anterior y repite números de registro, el evento nuevo tapa al antiguo en la tabla `events`. Pasa 543 veces en 400.000 registros de COMISET. La tabla de la v4 no tiene ese problema.
- **Orden.** Condiciones confirmadas en la rama antes de medir. El orden de los empates y la mejora del motor son posteriores a la primera medida. Después se repitieron las pruebas de caídas, ritmo y capacidad.
- **Límite.** Los tiempos se midieron con la prueba de carga de E5 corriendo en el mismo equipo. Flink sigue por lotes. El portal sigue con la v2.
- **Pruebas.** Pasan las 544 del proyecto, y los 43 ficheros sellados de la v2 no han cambiado.
- **Siguiente paso.** El segundo bloque de reglas propias (E1.4), y decidir si E5 repite su prueba con la v4. Pendiente de Javier.
- **Archivos tocados (código).** `detection/v4/`, `eval/v4/sistema.py`, `eval/resultados/v4/e1.6.json`, `infra/clickhouse/init/08_v4.sql`, `docs/v4-sistema.md`, `docs/plan-extras.md`, `README.md`.

### 2026-12-27 — Todo E1 en `main` y ramas antiguas borradas

- **Hecho.** `main` del código avanza de `c5d4c57` a `0d9ff69`: entran E1.0, el primer bloque de E1.4, E1.1, E1.2, E1.3 y E1.6. Es un avance directo, sin mezclas. La v2 y el portal no cambian.
- **Ramas borradas en el código.** Las seis de E1, `frontend`, `fa-datasets` y `portal-v2`. Todas estaban enteras en `main`. Queda `feat/e5-kubernetes`, en uso.
- **Rama borrada en este repositorio.** `frontend` (`ad5e949`), de octubre. Tenía tres entradas de esta bitácora que nunca llegaron a `main`. Se han añadido tal cual en su fecha (24-10-2026, ronda 4 del portal).
- **Sin tocar.** Lo que hay sin guardar en `main` sobre la demo (D4), y las carpetas `tfg-fa-datasets` y `tfg-portal-v2`, que ya no tienen rama propia.
- **Pruebas.** Pasan las 544 sobre `main`, y los 43 ficheros sellados de la v2 no han cambiado. E5 se puede fusionar después sin conflictos con lo que tiene hoy.
- **Siguiente paso.** El segundo bloque de reglas propias (E1.4), en una rama nueva desde `main`. Pendiente de Javier.

### 2026-12-28 — Segundo bloque de reglas propias (E1.4)

- **Hecho.** Las otras once reglas propias, en la v4 y en `main`. **38 de 51 acciones de APT29 con alerta**, frente a 25, y **45 contando señales**, frente a 32. La v4 carga 2.871 reglas. La v2 y el portal no cambian.
- **Cómo leer el 38.** Son 34 sin las cuatro acciones que solo dan reglas vistas en APT29, y 32 si tampoco se cuenta la regla confirmada con registros escritos a mano. Las once se han escrito mirando estas acciones: no es una cifra de generalización.
- **Lo que no ha empeorado.** Mismo ruido (0,06 alertas por equipo y hora en COMISET y ninguna en DEDALE), las 53 campañas correctas y ninguna campaña nueva respecto a E1.3.
- **Tres reglas son secuencias:** un fichero que llega y se instala como servicio, que llega y arranca como servicio, y una herramienta que se copia, se ejecuta y se borra. Usan el formato de Sigma y la memoria que ya tenía el servicio.
- **Decisión.** Una regla que solo ha saltado en APT29 se carga si cumple lo demás, pero sus acciones se cuentan aparte. El plan era grabarlas en el laboratorio, y la máquina virtual ya no existe. Condiciones confirmadas en la rama antes de medir.
- **Corrección.** e1 no estaba confirmada fuera de APT29, como decía la propuesta: aquellas 13 capturas eran programas borrando sus propios temporales.
- **Límite.** El ruido de cuatro reglas (b1, b2, d2 y m1) está sin medir: ninguna captura normal trae esos registros de PowerShell y de servicios. Cambiar el nombre del fichero esquiva las tres secuencias.
- **Pruebas.** Pasan las 677 del proyecto, y los 43 ficheros sellados de la v2 no han cambiado.
- **Pendiente de Javier.** Revisar las 18 campañas que la v4 abre y la v2 no.
- **Archivos tocados (código).** `detection/rules/`, `detection/v4/`, `eval/v4/`, `eval/resultados/v4/e1.4-2.json`, `docs/v4-reglas-propias.md`, `docs/plan-extras.md`.

### 2026-12-28 — La v4 aguanta en Kubernetes la carga que satura a la v2

- **Hecho.** Todo lo necesario para repetir con la v4 la prueba de carga de E5, en el mismo nodo y con los mismos registros que la v2. Está en la rama `feat/e5-v4`, que lleva dentro `main` y el estudio de E5.2d. Guía en `docs/e5-v4.md`.
- **Cinco minutos de la hora 06, la misma entrada.** Llegan 1.605 registros por segundo. La v2 procesa 666 y tarda 423 segundos más en vaciar la cola. **La v4 procesa 1.602 y la vacía en 0,6 segundos**, con 1,3 núcleos en vez de 6,7.
- **APT29 entero con el doble de actividad normal.** Procesa 3.202 de los 3.204 registros por segundo que le llegan. Una alerta de APT29 se puede consultar en 0,7 segundos de mediana y 2,4 como mucho. Salen las mismas alertas, señales y campañas que leyendo los ficheros.
- **Encontrado.** Windows anota cada arranque en dos registros, y una secuencia avisa con el primero que llega. Con la carga, 4 de las 2.123 alertas citan el otro. Es el mismo hecho, y la comprobación ya lo tiene en cuenta.
- **Límite.** Hay una corrida de cada prueba. Falta la hora entera, repetir tres veces para dar una mediana, y encontrar el límite de la v4.
- **Estudio de E5.2d revisado.** Es del otro agente y está cerrado en `feat/e5-kubernetes` (`a3d2bba`). Las cifras salen de sus informes en bruto y no se pierde ninguna alerta. Todo es de la v2.
- **Pruebas.** Pasan las del proyecto y las de Kubernetes, y las dos ramas entran en `main` sin choques.
- **Archivos tocados (código).** `infra/k8s/v4.sh`, `infra/k8s/v4_informe.py`, `infra/k8s/v4_referencia.py`, `infra/k8s/zenit/v4/`, `infra/k8s/zenit/templates/v4.yaml`, `docs/e5-v4.md`.

### 2026-12-28 — Qué cerrar antes de probar la detección mixta

- **Hecho.** Plan de lo previo a combinar el motor con un modelo rápido y un agente revisor: diez puntos, en `docs/deteccion-mixta.md`. Es una propuesta. No se ha descargado ningún modelo ni creado ninguna clave. Cómo se mide cada pieza está en el protocolo de E3 (`docs/e3-deteccion-mixta.md`), del otro agente y aún sin guardar en `main`.
- **Lo que más condiciona es con qué datos se decide.** APT29 ya casi no deja margen, y las capturas previstas son de Linux, que la v4 no lee. Se propone guardar las semanas 3 y 4 de DEDALE para una sola prueba final, con las reglas y los modelos a la vez.
- **Medido.** Un equipo abre 14,7 procesos por hora en COMISET y 122,2 en DEDALE. Si el modelo los leyera todos, para no pasar del ruido de la v4 solo podría equivocarse en uno de cada 245 y uno de cada 2.000. Por eso se propone que lea solo los que ya tienen una señal o son raros.
- **Orden propuesto.** Lo del motor (fijar la v4, rareza y riesgo, y las secuencias que faltan) hasta el 7 de enero. La revisión humana en enero. Los modelos, después del MVP.
- **Pendiente de Javier.** Las cinco decisiones que están al final del plan.
- **Siguiente paso.** Fijar la v4 y un comparador de una sola orden (E0.1). Pendiente de aprobación.
- **Archivos tocados (código).** `docs/deteccion-mixta.md`, `docs/plan-extras.md`, `docs/v4-reglas-propias.md`.

### 2026-12-28 — Detección mixta: del hueco a la regla (plan de E3)

- **Hecho.** Revisado el plan de E3 que había escrito otro agente y rehecho con otro enfoque, con libertad para cambiarlo (Javier, 28-12-2026). Está en `docs/e3-deteccion-mixta.md` y absorbe `docs/deteccion-mixta.md`. La versión anterior se guarda entera en el commit `634f1dd`. Es una propuesta: no se ha descargado ningún modelo ni creado ninguna clave.
- **Qué cambia.** El modelo ya no deja una opinión en una lista: un agente escribe una regla Sigma a partir de un ataque que el motor no vio, y el propio motor la prueba y se la devuelve si falla. Entra la que apruebe Javier. Así, lo que salga bien mejora la detección y el modelo no tiene que estar en marcha.
- **Por qué.** El protocolo medía bien, pero con lo que hay no podía concluir: quedan seis acciones de APT29 sin nada, y para ver una mejora de cinco puntos en la investigación de casos harían falta unos 626 y hay unos 135.
- **Cómo se mide.** Se apaga una regla, se enseña un ataque y se mira si la nueva ve los demás. Salen 83 huecos con 98 capturas, 55 de ellos con actividad normal en COMISET y en DEDALE.
- **Medido, sin modelos.** Copiar el ataque ve el 9 % de los demás. **Un programa de unas veinte líneas, sin modelo, ve el 63 %, y el 46 % si además no puede hacer ruido en DEDALE.** Eso es lo que tiene que superar el agente.
- **Error evitado.** Ese programa llegaba más alto porque usaba `AccountName`, un campo que solo añade el recolector de las capturas: reconocía el laboratorio, no el ataque. El plan lo prohíbe para todos.
- **Mejora sin modelos (E1.10, propuesta).** El 51 % de las reglas de proceso que saltan en ataques calla si la orden se reescribe con trucos sencillos. Mirando también la orden limpia baja al 17 %, sin alertas nuevas en COMISET. Falta medirlo en DEDALE.
- **Novedad, con cautela.** No se ha encontrado un trabajo que haga esto con registros de Windows. Lo más parecido es de redes (Yamamoto y Katsurai, CIKM 2026) y deja las variantes del ataque para el futuro. La búsqueda no es exhaustiva.
- **Límite.** Son pruebas sueltas: E0.1 las convierte en órdenes que se puedan repetir. Los huecos fabricados son ataques que alguien ya sabía ver. DEDALE son guiones y su ruido es optimista.
- **Pendiente de Javier.** Las seis decisiones del final del plan. La primera cambia lo aprobado el 26-12-2026.
- **Siguiente paso.** E0.1, fijar la v4 y construir el juez. No necesita modelos. Pendiente de aprobación.
- **Archivos tocados (código).** `docs/e3-deteccion-mixta.md`, `docs/plan-extras.md`, `docs/ROADMAP.md` (FB.1), `docs/deteccion-mixta.md` (borrado).

### 2026-12-28 — Detección mixta en directo: dos modelos junto al motor (plan de E3)

- **Hecho.** Rehecho el plan de E3 con la idea original de Javier como línea principal, que el anterior había dejado como opcional. Un modelo rápido tipo Jev, el vigía, mira lo que el motor no marca y pasa lo sospechoso a uno grande tipo GPT-OSS-20B, el analista. Este dice si es un ataque, con qué registros lo prueba y qué medida tomaría, y decide una persona. Está en `docs/e3-deteccion-mixta.md`. Es una propuesta: no se ha descargado ningún modelo, ni creado claves, ni enviado datos.
- **Lo anterior no se pierde.** «Del hueco a la regla» pasa a ser el complemento, E3.5, en `docs/e3-del-hueco-a-la-regla.md`.
- **Es viable.** Medido sin modelos: preguntando solo por los procesos que traen algo nuevo salen 3,7 fichas por equipo y hora en COMISET y 39 en DEDALE. Caben el retraso y el coste.
- **Lo difícil es el ruido.** Para no pasar de las 0,06 alertas por equipo y hora de la v4, solo puede acabar en aviso una ficha normal de cada 61 en COMISET y una de cada 652 en DEDALE. Con los errores publicados, en la primera cabría y en la segunda se pasaría tres veces.
- **Lo que llegaría a los modelos.** La ficha de 12 de las 13 acciones de APT29 sin alerta y la de entre el 74 % y el 83 % de los ataques de prueba. Con fichas propias para PowerShell, entre el 91 % y el 99 %, pero ninguna de las dos redes trae PowerShell normal con el que medir su ruido: haría falta evtx-baseline. Es un techo, no una detección.
- **Trabajos parecidos.** El más cercano es el agente de Microsoft (arXiv:2605.20896), ya en producción, que parte de un incidente abierto. Datadog y Elastic tienen algo del mismo tipo. No se ha encontrado un trabajo que mida, con registros de Windows, qué añade cada etapa junto a un motor Sigma. La búsqueda no es exhaustiva.
- **Decisión de diseño.** Los modelos solo suman: nunca cierran ni ocultan una alerta. En una simulación publicada (arXiv:2611.33470), un modelo que filtraba alertas borraba entre el 31 % y el 44 % de los ataques.
- **Límite.** Son pruebas sueltas, guardadas en `data/e3/pruebas-2026-12-28/`. E0.1 y E3.1 las convierten en órdenes que se puedan repetir.
- **Pendiente de Javier.** Las siete decisiones del final del plan.
- **Siguiente paso.** E0.1, fijar la v4 y construir el banco de pruebas. No necesita modelos. Pendiente de aprobación.
- **Archivos tocados (código).** `docs/e3-deteccion-mixta.md`, `docs/e3-del-hueco-a-la-regla.md`, `docs/plan-extras.md`, `docs/ROADMAP.md` (FB.1).

### 2026-12-28 — E3 · Datos, modelos y equipo para la detección mixta

- **Hecho.** Revisados los trabajos parecidos: citas, si están publicados, código y datos. Comparados los conjuntos de datos, los proveedores de API de TrazIA-3D y los modelos rápidos. Está en `docs/e3-datos-y-modelos.md`. Solo lectura: no se ha descargado, probado ni pagado nada.
- **Decisión de Javier.** El modelo grande va por API, con sus proveedores de TrazIA-3D. El rápido se compara: Jev de pago, otros más baratos y locales. «Del hueco a la regla» queda como trabajo extra.
- **Datos.** Se recomiendan SOCBED (78 MB, MIT) y evtx-baseline (621 MB, Apache-2.0) para medir el ruido de PowerShell. ATLASv2, con personas trabajando de verdad, después. Falta el visto bueno para descargarlos.
- **Coste calculado.** Unos 3 dólares el grande (GPT-OSS-20B en OpenRouter) y unos 6 Jev, por el ensayo entero. Topes propuestos: 15 y 10 dólares.
- **Corregido.** El plan decía que evtx-baseline era lo único público con PowerShell normal: SOCBED también lo trae. Y el precio de Jev 1.16, 0,021 dólares, es una oferta que acaba el 31-12-2026; el normal es 0,042.
- **Límite.** Casi todos los trabajos de 2026 son *preprints*. Las puntuaciones de los modelos son de tareas generales, no de seguridad, y ninguno se ha probado en la GPU.
- **Para la próxima reunión con la tutora.** Una GPU de 24 GB o más para los modelos; un servidor de unos 32 núcleos y 1 TB, o tres máquinas virtuales, para las tandas largas de E5 y la escalabilidad; si se pueden instalar Docker y Kubernetes; y si ve bien comparar con Jev, que es cerrado.
- **Siguiente paso.** E0.1, fijar la v4 y construir el banco de pruebas, cuando Javier lo diga.
- **Archivos tocados (código).** `docs/e3-datos-y-modelos.md` (nuevo), `docs/e3-deteccion-mixta.md`, `docs/e3-del-hueco-a-la-regla.md`, `docs/plan-extras.md`, `docs/ROADMAP.md`, `docs/datos-en-disco.md`. Commit `b113fc8`.

### 2026-12-28 — SOCBED, evtx-baseline y ATLASv2, descargados y legibles por la v4

- **Hecho.** Descargados los tres conjuntos que pidió Javier, en el disco externo y comprobados. Los tres se leen con la v4. Guía en `docs/datos-en-disco.md`.
- **ATLASv2, partido.** Son 12 GB y 172 abiertos, pero el 62 % son registros internos de Firefox. Se han sacado Sysmon, Security, alertas y etiquetas en una sola pasada, sin descomprimir el resto. Convertidos ocupan 0,53 GB. El original se guarda entero.
- **Un solo lector** para el XML de Windows: sirve para ATLASv2, para lo que exporta el Visor de eventos y para cualquier `.evtx`. No ha hecho falta instalar nada.
- **Corregido: el ruido de PowerShell sigue sin poder medirse.** SOCBED y evtx-baseline se recomendaron en parte para eso, y casi no lo traen: 7 guiones distintos el primero, 6 de ellos de preparar el laboratorio, y 109 el segundo. Hace falta una sesión propia con administración normal.
- **Primer vistazo a ATLASv2, sin ajustar nada.** Con dos personas trabajando de verdad, la v4 da 48 alertas en 197 horas de Sysmon: 0,24 por equipo y hora, cuatro veces las de COMISET, todas de nivel medio. Parte viene de las herramientas del propio laboratorio. No es una medida, es un aviso.
- **Trampas encontradas en los datos.** Los ficheros de ATLASv2 van del registro más nuevo al más antiguo y los de Sysmon normal se repiten entre sí. Algunos `.evtx` de evtx-baseline tienen la cabecera atrasada y Windows no ve sus registros. Las tres están resueltas.
- **Arreglado en la v4.** El 4103 de PowerShell perdía su contenido al leerlo de Winlogbeat. DEDALE no trae PowerShell, así que ninguna medida anterior cambia.
- **Sin abrir.** Las reglas no se han pasado por los días de ataque de ATLASv2 ni por los de SOCBED: pueden servir de prueba.
- **Pruebas.** Pasan las 679 del proyecto, con dos nuevas: el lector de XML y la partición de ATLASv2.
- **Pendiente de Javier.** La sesión de laboratorio con PowerShell normal, después del MVP.
- **Siguiente paso.** E0.1, fijar la v4 y construir el banco de pruebas, cuando Javier lo diga.
- **Archivos tocados (código).** `detection/v4/xml_windows.py` y `scripts/atlasv2_parte.py`, `scripts/evtx_cabecera.py` (nuevos), `detection/v4/winlogbeat.py`, `docs/datos-en-disco.md`, `docs/e3-datos-y-modelos.md`, `docs/e3-deteccion-mixta.md`, `docs/plan-extras.md`. Commit `18c8986`.

### 2026-12-28 — E0.1: la v4 queda fijada y un marcador compara cualquier cambio con ella

- **Hecho.** Una sola orden mide acciones de APT29, campañas, ruido en COMISET y DEDALE y velocidad, y dice qué empeora. También apaga reglas: es el banco de pruebas de E3. Guía en `docs/v4-marcador.md`.
- **Versiones etiquetadas.** `v2.0` en los dos repositorios y `v4.0` en el del código. Las medidas de la v4 están en `data/marcador/v4.0`, con la huella de cada fichero.
- **Se mide solo lo que cambia.** Apagar una regla tarda unos 2 minutos y añadir una, unos 7. En DEDALE se saltan los registros que ninguna regla mira: cuenta lo mismo.
- **Comprobado.** Cambiando una regla por su copia salen iguales las 14.777 alertas, las señales y las 84 campañas. Midiendo todo desde cero, como si hubiera cambiado el motor, también salen iguales las alertas, los eventos, las campañas y el ruido de las dos redes: 17 minutos.
- **Corregido: el motor no se quedaba ciego.** De los 486 casos de ataque de prueba, en 191 otra regla avisaba en el mismo registro. Apagándolas también, en 252 sigue avisando de otra cosa en el mismo proceso. El examen de los modelos son los otros 234, de 61 huecos.
- **Baja lo que se espera de los modelos.** Les llegaría entre el 61 % y el 69 % de esos casos, no entre el 74 % y el 83 %. Lo que recuperarían baja de 31–43 % a 25–36 %. Sigue siendo una estimación con cifras ajenas.
- **Corregido: las capturas que nadie ve son 6,** no «unas 15». Era una estimación.
- **Pruebas.** Pasan las 691 del proyecto, 12 de ellas nuevas.
- **Límite.** Los casos en los que el registro no dice de qué proceso es, 62, se cuentan en el examen con esa duda.
- **Pendiente de Javier.** Lo que ya había: el tope de ruido y la prueba final única de la detección mixta.
- **Siguiente paso.** E1.10, que el motor mire también las órdenes ya limpias de disfraces, cuando Javier lo diga.
- **Archivos tocados (código).** `eval/v4/marcador.py`, `eval/v4/test_marcador.py`, `eval/resultados/v4/referencia.json`, `eval/resultados/v4/huecos.json` y `docs/v4-marcador.md` (nuevos), `eval/v4/medir.py`, `detection/v4/motor.py`, `detection/v4/correlacion.py`, `docs/e3-deteccion-mixta.md`, `docs/e3-del-hueco-a-la-regla.md`, `docs/plan-extras.md`. Commit `6e971c7`.

### 2026-12-29 — E1.10: el motor mira también las órdenes sin disfraces

- **Hecho.** La v4 mira cada orden tal como llega y, además, sin comillas ni espacios de más, `^`, letras raras ni Base64, y con `-` y `/` cambiados. No usa modelos. Guía en `docs/v4-ordenes.md`.
- **Solo añade.** Primero se mira la orden original, igual que antes. En la segunda pasada, una excepción de la regla se cumple con cualquiera de las formas: sin eso, los servicios normales de Windows daban 303 alertas falsas en COMISET.
- **Resultado del examen.** De 1.209 órdenes de ataque con hasta tres disfraces, 392 pasaban sin ninguna alerta. Ahora no pasa ninguna. Cada disfraz se prueba solo con los programas que lo aceptan, según ArgFuscator.
- **Medido todo otra vez.** 195 alertas más, todas en grabaciones de ataque. Siguen las 53 campañas correctas y entran 2 nuevas. El mismo ruido en COMISET y en DEDALE. Va un 5 % más despacio. En 14 de los 234 ataques de prueba ya avisa otra regla.
- **APT29 sigue en 38 de 51.** Lo que falta no se arregla limpiando la orden.
- **Dos campañas de APT29 se unen en una,** porque ahora se ve lo que pasa entre las dos.
- **Quinto filtro.** Reconoce la orden con la que Python abre sus propios procesos, que es siempre la misma. En DEDALE quita 8.436 alertas del guion que imita a los usuarios.
- **Pruebas.** Pasan las 723 del proyecto.
- **Límite.** El examen mide los trucos publicados. No se deshacen variables, textos cortados ni opciones abreviadas de PowerShell.
- **Pendiente de Javier.** Las 2 campañas nuevas se suman a las 18 de la revisión a ciegas de enero.
- **Siguiente paso.** E3.0, la lista de huecos reales. Antes conviene fijar esta versión como `v4.1`: hasta entonces, cada medida tarda 20 minutos porque el motor ya no es el de la referencia.
- **Archivos tocados (código).** `detection/v4/orden.py`, `detection/v4/test_orden.py`, `eval/v4/disfraces.py`, `eval/v4/test_disfraces.py`, `eval/resultados/v4/disfraces.json`, `detection/rules/filtros/python_multiproceso.yml` y `docs/v4-ordenes.md` (nuevos), `detection/v4/motor.py`, `detection/v4/test_motor.py`, `eval/v4/marcador.py`, `docs/v4-registros.md`, `docs/plan-extras.md`, `docs/e3-deteccion-mixta.md`, `docs/e3-del-hueco-a-la-regla.md`. Commit `384db42`.

### 2027-01-01 — E2, primera parte: la v4 lee Linux, y ocho conjuntos nuevos en el disco

- **Hecho.** Dos lectores nuevos, auditd y syslog (sshd, sudo, cron), y 248 reglas públicas de Linux con el compilador de la v4. No se ha escrito ni ajustado ninguna regla. Guía en `docs/v4-linux.md`.
- **Resultado en CAM-LDS, escenario 1.** De 27 pasos del ataque, 20 dejan rastro en el registro, 9 dan alguna alerta y solo 3 la dan de su misma técnica: la explotación web, el terminal con Python y linpeas.
- **El 9 engaña.** Seis vienen de una regla de CVE-2024-3094 que salta con cualquier orden enviada por SSH como administrador.
- **Lo que se escapa.** Leer `/etc/shadow`, subir a administrador con `sudo dmesg` y el guion que deja la clave SSH.
- **Ruido sin medir en los procesos.** AIT da cero en 848 horas de equipo, pero su auditd no guarda procesos: solo vale para las reglas de texto. Una regla crítica de la web salta con todo lo que ejecuta `www-data`.
- **Descargas.** Ocho conjuntos de Linux, nube y macOS, 3,8 GB y 1.127 ficheros con huella. El reparto entre ajuste y evaluación se fijó antes de mirar resultados, en `eval/resultados/reparto-e4.csv`. Falta un fichero de macOS que Windows no dejó guardar.
- **Hallazgo: CasinoLimit.** Partidas con atacantes humanos, con auditd etiquetado suceso a suceso. El lector nuevo lo entiende sin perder una línea en la partida mirada.
- **Sin abrir.** El escenario 3 de CAM-LDS y las cuatro capturas de AttackMate.
- **Pruebas.** Pasan las 744 del proyecto, 21 de ellas nuevas. El motor de Windows no se ha tocado.
- **Siguiente paso.** E2.3, los patrones P1 y P3 en Linux, y E2.5, CasinoLimit, cuando Javier lo diga.
- **Archivos tocados (código).** `pipeline/normalize/auditd.py`, `pipeline/normalize/syslog.py`, `pipeline/normalize/test_linux.py`, `detection/linux/`, `eval/linux/`, `eval/reparto.py`, `eval/resultados/reparto-e4.csv` y `docs/v4-linux.md` (nuevos), `docs/plan-extras.md`, `docs/datos-en-disco.md`. Commit `5e58569`.

### 2027-01-01 — E2.3 y E2.5: Linux con atacantes humanos, y P1 y P3 en Linux

- **Hecho.** Las reglas de Linux, medidas con las 75 partidas de ajuste de CasinoLimit, y P1 y P3 pasados por CAM-LDS y por esas partidas. Guía en `docs/v4-linux.md`.
- **Las reglas públicas ven poco.** De 2.218 acciones etiquetadas por personas, 205 tienen alguna alerta y solo 11 la de su técnica. Contando también lo que etiquetó un programa son 11 de 4.938.
- **Qué falta.** Cambios de usuario con `su` y `sudo -i`, fallos para subir a administrador, túneles y cambios de contraseña o de grupo.
- **Los patrones valen sin cambiar las consultas.** P3 da 4 campañas, pero solo una sale de una escalada real: las otras tres vienen de `getcap`. P1 da 5 al añadir una regla propia para `/etc/shadow`, y ninguna sin ella.
- **El límite son las pruebas, no los patrones.** Hay escalada etiquetada en 46 partidas y a P3 solo le llegan 4 pruebas de escalada.
- **Una regla propia.** La de leer `/etc/shadow`, hecha mirando CAM-LDS: ahí su acierto no demuestra nada.
- **Comprobado.** Las campañas de Flink coinciden con un cálculo aparte en Python. El motor de Linux descarta antes las reglas que no pueden saltar y va 14 veces más rápido, con las mismas 9.725 alertas en la prueba.
- **Sin abrir.** Las 65 partidas de evaluación, el escenario 3 de CAM-LDS y AttackMate.
- **Acceso remoto.** Guiones y guía en el disco, `TFG-migracion/remoto`, para usar este equipo desde el otro portátil. Falta que Javier entre en Tailscale en los dos y autorice la clave.
- **Pruebas.** Pasan las 759 del proyecto, 15 de ellas nuevas.
- **Siguiente paso.** E2.6, reglas de escalada, credenciales y túneles con las 75 partidas de ajuste, cuando Javier lo diga.
- **Archivos tocados (código).** `eval/linux/casino.py`, `eval/linux/patrones.py`, `eval/linux/test_linux_casino.py` y `detection/rules/linux/` (nuevos), `detection/linux/motor.py`, `eval/linux/medir.py`, `docs/v4-linux.md`, `docs/plan-extras.md`. Commit `d20e60f`.

### 2027-01-01 — E2.6: detección en Linux y método para integrar datos nuevos
- **Hecho:** lector de auditd corregido, lectores de Sysmon para Linux y Tracee, 63 reglas propias de Linux y un diagnóstico que sirve para
  cualquier conjunto (`eval/embudo.py`). El método está en `docs/integrar-datos.md`.
- **Resultado:** en CasinoLimit, las acciones con alerta de su técnica pasan de 13 a 178 de 2.218 (4 a 115 en ajuste, 9 a 63 en comprobación). En
  Tracee, sin mirar y medido una vez, de 5 a 37 de 205. P3 pasa de 3 a 27 partidas; P1, de 0 a 30.
- **Corrección:** el lector partía los sucesos muy entrelazados. Los 27,3 millones de sucesos publicados antes son 21,9 millones.
- **Problemas:** 24 de las 27 partidas de P3 son el mismo fallo del núcleo. La comprobación de CasinoLimit no es del todo limpia. El ruido en equipos
  Linux de uso normal sigue sin medir. Una campaña con avisos repetidos paró Flink: hay que agruparlos en el servicio (E2.8).
- **Siguiente:** decidir si se abren las 65 partidas de evaluación (E2.7). Solo se puede una vez.

### 2027-01-02 — E2.7: evaluación única de Linux
- **Hecho:** abiertas las 65 partidas de evaluación de CasinoLimit, una vez, con las reglas cerradas en `8748da7`.
- **Resultado:** de 2 a 190 de 1.965 acciones con alerta de su técnica (9,7 %, intervalo del 95 %: 6,9 a 13,1). En ajuste era un 8 %: no hay sobreajuste. P3
  sale en 25 de las 32 partidas con escalada, y P1 en 7 de las 9 con robo de credenciales.
- **Límites:** es el mismo concurso con otras personas. 63 de los 190 aciertos son de linpeas, y en 22 de las 28 partidas de P3 aparece el mismo fallo.
- **Siguiente:** E2.8, agrupar los avisos repetidos en el servicio y contar intentos de fuerza bruta. CasinoLimit ya no vale como prueba.

### 2027-01-02 — E2.8: servicio de Linux, avisos agrupados y fuerza bruta
- **Hecho:** servicio que lee los registros de Linux de Redpanda y publica en los temas de la v4. Agrupa los avisos repetidos y trae dos reglas que
  cuentan intentos fallidos, de `su` y de SSH, con el número de las reglas públicas de Elastic. Commit `cbd7dba`.
- **Resultado:** en las 63 partidas de ajuste, 356.498 avisos quedan en 142.705, y los patrones leen 19.027 como mucho. P1 y P3 dan las mismas
  campañas. La fuerza bruta salta en 12 partidas, 8 de ellas por ataques desde Internet. Las acciones detectadas no cambian: 178 de 2.218.
- **Comprobado en vivo:** 678.483 sucesos con Redpanda, Flink y ClickHouse, matando un proceso a mitad. No falta ni sobra ninguna alerta.
- **Problema resuelto:** los sucesos de Linux habrían parado el guardado en ClickHouse, también el de Windows.
- **Límites:** falta el agente que envíe los registros. Un ataque lento no llega al mínimo de intentos. Las partidas de evaluación no se han vuelto a medir.
- **Siguiente:** nube (AWS, Microsoft 365 y Azure), cuando Javier lo diga.

### 2027-01-02 — E4.1, paso 1: datos y protocolo de denegación de servicio
- **Hecho:** lector de Orion 2026, perfil de los días de ajuste y protocolo con los límites fijados antes de abrir la evaluación. Todo en `docs/e4-dos.md`.
- **Resultado:** el volumen no basta, porque el ataque UDP mueve menos paquetes que un pico normal. Las conexiones nuevas sí separan: unas 330 por segundo frente a un
  máximo normal de 38. En ICMP hay que contar paquetes.
- **Problemas de los datos:** los días 1 y 2 usan otros nombres de columna, y los flujos se cortan a los 120 segundos cambiando a veces el sentido.
- **Sin abrir:** los días 1, 4 y 5 de Orion y BOUN DDoS.
- **Siguiente:** paso 2, elegir y calibrar el detector, cuando Javier lo diga.
