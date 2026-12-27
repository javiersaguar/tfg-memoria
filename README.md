# TFG — Memoria y documentación

Memoria en LaTeX, bitácora de trabajo y anotaciones del Trabajo Fin de Grado
*Diseño y desarrollo de una plataforma de conciencia cibersituacional para la detección de ataques multi-etapa y priorización de incidentes*.

Código del proyecto: repositorio `tfg-ciberconciencia`.

## Compilar la memoria

```bash
cd Memoria && make pdf      # español: Memoria/main.pdf
cd Memoria && make ingles   # inglés: Memoria/en/main.pdf
```

## La versión inglesa

`Memoria/en/` es la misma memoria en inglés, fichero a fichero y con los mismos nombres. Comparte con la española el formato
(`preambulo.tex`), las imágenes, la bibliografía (`ref.bib`) y los dos resúmenes. Las palabras de la bibliografía que cambian con el
idioma están en `textos.bib` y `en/textos.bib`.

**Las dos van siempre a la par: un cambio en español se guarda con su traducción en el mismo commit.** Un hook lo comprueba.

```bash
python3 Memoria/en/comprobar.py             # ¿van a la par? También compara etiquetas, citas, tablas y cifras
python3 Memoria/en/comprobar.py --cambios   # qué ha cambiado en español desde que se tradujo
python3 Memoria/en/comprobar.py --marcar    # tras traducirlo
```

Para dejar el inglés para otro momento: `SIN_INGLES=1 git commit …`. Los hooks se activan una vez tras clonar, con
`git config core.hooksPath .githooks`.

## Contenido

- `Memoria/` — memoria en LaTeX (plantilla oficial ETSIT-UPM)
- `Memoria/en/` — la misma memoria en inglés
- `BITACORA.md` — registro de sesiones, decisiones de diseño y estado del proyecto
- `AnotacionesMemoria.md` — hallazgos técnicos pendientes de redactar

**Autor:** Javier Saguar Antona — ETSIT-UPM
