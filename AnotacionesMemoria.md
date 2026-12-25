24-07-2026

El particionado por hostname —que elegimos deliberadamente para garantizar el orden de eventos por máquina, requisito del CEP— tiene como efecto colateral que, con un único host, dos de las tres particiones quedan vacías. Como Flink calcula el watermark global como el mínimo de todas sus fuentes, esas particiones inactivas congelan el reloj de eventos e impiden que se emita cualquier resultado basado en tiempo. La solución es configurar table.exec.source.idle-timeout.


25-07-2026

Una nota importante de arquitectura, para ser honesto contigo: este job usa confluent-kafka directamente, no PyFlink. Es la opción C que te planteé antes (normalizar en un servicio, correlacionar en Flink). Lo hago así a propósito por dos razones: te da resultado funcionando ya, y la lógica de mapeo (pipeline/normalize/) es idéntica en ambos casos — así que envolverla luego en PyFlink es trivial. Lo que ganamos ahora es velocidad; lo que dejamos pendiente es el checkpointing de Flink en esta etapa. Cuando lleguemos a F2/F3, Flink entra de lleno para Sigma y CEP, que es donde su estado sí es imprescindible.

25-07-2026

ORDER BY (device_hostname, time) — la clave de ordenación. El 90 % de tus consultas serán "qué pasó en este host en esta ventana temporal", y esto las hace casi instantáneas.
PARTITION BY toYYYYMM(time) — particiona por mes; útil para gestionar y purgar datos por rangos.
LowCardinality(String) — para campos con pocos valores distintos (hostnames, nombres de clase). ClickHouse los comprime muchísimo.
CODEC(Delta, ZSTD) en time — los timestamps consecutivos se parecen; guardar solo la diferencia comprime muy bien.
Las signal_* como columnas propias — así podrás hacer WHERE signal_lsass_access directamente, sin tocar el JSON. Es lo que hará tus consultas de detección triviales.
raw conserva el evento OCSF íntegro por si necesitas un campo que no promocionaste a columna.


25-07-2026

ClickHouse en contenedor no acepta conexiones desde el host aunque el puerto esté publicado: por defecto solo escucha en la interfaz de loopback interna. El síntoma engaña, porque `wget` funciona dentro del contenedor con `localhost` pero falla contra su propia IP de red Docker, y desde fuera da "connection reset by peer" (no "connection refused"), lo que sugiere erróneamente un problema de red o de proxy de puertos. La solución es declarar `<listen_host>0.0.0.0</listen_host>` en la configuración del servidor.


25-07-2026

Sincronización temporal entre fuentes de telemetría. Sysmon y el canal Security de Windows exponen campos de tiempo distintos: Sysmon incluye `UtcTime` además de `TimeCreated`, mientras que Security solo aporta `TimeCreated`. Priorizar `UtcTime` cuando existe introduce un desfase entre canales (16 horas en los datasets utilizados), que reordena los eventos de forma incoherente y rompería la correlación multi-etapa: la última etapa del ataque aparecía como la primera. La normalización debe apoyarse en el campo común y coherente entre fuentes (`TimeCreated`), no en el aparentemente más preciso. El error es silencioso —no produce ningún fallo ni rechazo— y solo se detecta al inspeccionar la secuencia reconstruida.


27-07-2026

El detector alcanza un AUC de 0,995 empleando el conjunto completo de características. Un control basado únicamente en el volumen de eventos obtiene 0,941, mientras que un modelo que emplea exclusivamente características relativas —independientes del volumen por construcción— alcanza 0,867. Ambas fuentes de información resultan por tanto discriminantes de forma independiente, y su combinación las supera, lo que justifica el enfoque multivariante frente a una regla de umbral. La comparación entre las estrategias con datos limpios (0,867) y contaminados (0,533) sobre el mismo conjunto de características evidencia además la sensibilidad del método a la pureza del conjunto de entrenamiento.


25-12-2026

**Qué llevar de F7 a la memoria.** ✅ Aplicado el 25-12-2026, con una sección más para la v3. Se conserva la propuesta. Fuentes: los informes `docs/f7-*.md` del código. El cuerpo está en 50 páginas de 60. Con unas 6 de Resultados (hoy 2) y unas 2 de conclusiones, quedaría en torno a 56.

*Capítulo de Resultados*

1. **Protocolo y datos (media página).** Sustituye al texto actual, que está en futuro. Tabla con cada conjunto y si intervino en el diseño. APT29 sí; APT3, no.
2. **Detección (una página y media).** Figura de embudo con los 140 subpasos de APT29: 51 confirmados en los registros, 49 normalizados, 13 con alerta exacta y 9 con la técnica correcta. Al lado, APT3: 10 de 23 y 15 de 45. Es el resultado principal.
3. **Correlación (una página).** Precisión de 36/55 a 43/58 al pasar de v1 a v2 sobre las mismas 110 capturas, y 53/69 en total. P2 acierta sus 9 campañas, pero cubre 7 de los 31 casos esperados. **En APT3, ninguna acción documentada llega a una campaña.** Contar también el mensaje de 3,3 MB que superó el límite del productor.
4. **Con el mismo tiempo de revisión (tres cuartos de página).** Añadir ML-1 a Sigma encuentra las mismas 4 ventanas y sube los avisos sobre actividad normal de 3 a 58. La severidad muestra más hitos que la variedad en 6 de 8 comparaciones.
5. **Rendimiento (una página).** Sigma es el cuello de botella: de 178 a 836 eventos/s con seis procesos. A velocidad real, 1,9 s de mediana hasta poder consultar una alerta y p99 de 10,6 y 15,7 s. Figura de colas (`p10-colas.svg`).
6. **Discusión (una página).** Qué demuestra cada línea base, B1 a B4, y los límites.

*Al anexo:* tabla de APT3, recursos, tiempos de la API, coste de los modelos y órdenes para reproducirlo. *Fuera:* las incidencias del banco de pruebas y el detalle del descriptor de Uvicorn.

*Frases actuales que F7 contradice y hay que corregir*

- `desarrollo.tex`, cobertura ATT&CK: «la baja tasa de activación no indica una limitación del sistema». F7 encuentra 36 subpasos normalizados sin ninguna alerta. Sí hay limitación.
- `desarrollo.tex`, anomalías: el AUC de 0,995 mide el acuerdo con las reglas Sigma, que ponen la etiqueta. Con etiquetas independientes no hay mejora al mismo coste.
- `pilarC.tex`, orden de las alertas: la variedad gana en AIT (Linux), pero no en APT29 (Windows con Sigma) si se revisan pocas filas. El portal ordena por variedad de partida: decidir si se cambia.
- `desarrollo.tex`, rendimiento: 78 eventos/s es la primera versión. Hoy son 178 con un proceso.
- `pilarA.tex`: «no se ha medido la latencia de detección». Ya está medida hasta la alerta, no hasta la campaña.
- `introduccion.tex`, objetivo general: dice «en tiempo real». Está demostrado para las alertas. En la prueba de rendimiento, la correlación se midió por lotes. Precisarlo en las conclusiones.

*Antes de redactarlo falta:* la revisión humana de etiquetas (puede mover el 53/69) y saber si entra la v3 del detector, que el 25-12 está en pruebas. Recomendación: la versión evaluada es la v2. La v3 va aparte, como corrección posterior a APT3, y solo con lo que mida en su propia reserva.
