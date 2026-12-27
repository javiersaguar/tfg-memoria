#!/usr/bin/env python3
"""Comprueba que la versión inglesa (Memoria/en) va a la par de la española (Memoria).

  python3 Memoria/en/comprobar.py                    comprueba los ficheros del disco
  python3 Memoria/en/comprobar.py --indice           comprueba lo que se va a guardar en el commit (lo usa el hook)
  python3 Memoria/en/comprobar.py --cambios          enseña qué ha cambiado en español desde que se tradujo
  python3 Memoria/en/comprobar.py --marcar [RUTA …]  da por traducida la versión española actual (todas o esas)

Cada fichero español tiene su traducción en la misma ruta dentro de en/. En origen.json queda el identificador de
Git de la versión española que se tradujo: si cambia una coma, la comprobación falla hasta que se revisa el inglés.
Además se comparan etiquetas, referencias, citas, tablas, figuras y todas las cifras. No juzga la redacción.
"""
from collections import Counter
import difflib
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

EN = Path(__file__).resolve().parent
ES, REPO = EN.parent, EN.parents[1]
ORIGEN = EN/"origen.json"
# Los comparten las dos versiones, o no se compilan.
SIN_TRADUCCION = {"preambulo.tex", "sections/resumen.tex", "sections/summary.tex", "sections/dedicatoria.tex"}
# Textos de main.tex, las portadas y las palabras de la bibliografía: cambian de forma, y solo se vigila que el español no cambie.
SOLO_VERSION = {"main.tex", "textos.bib", "intro/author.tex", "intro/cover.tex", "intro/cover_orange.tex"}

ORDEN = re.compile(r"\\(label|begin|end|chapter|section|subsection|subsubsection|includegraphics|input)\*?"
                   r"(?:\[[^\]]*\])?(?:\{([^{}]*)\})?")
CITA = re.compile(r"\\(ref|cite|url|href)\{([^{}]*)\}")
CIFRA = re.compile(r"\d(?:[\d.,]*\d)?")
HORA = re.compile(r"\d\d:\d\d:\d\d(?:\.\d+)?")
PUNTO = re.compile(r"\(-?[\d.]+,-?[\d.]+\)")   # Coordenada de un dibujo
EN_ESPANOL = re.compile("Consultad|Versi|Licencia|Prepublicaci|Revisi|Descrito|descargad|texto consolidado|Disponible")
MILES_ES, MILES_EN = re.compile(r"[1-9]\d{0,2}(\.\d{3})+(,\d+)?"), re.compile(r"[1-9]\d{0,2}(,\d{3})+(\.\d+)?")


def leer(ruta, indice=False):
    """Contenido de una ruta, en el disco o en el índice de Git. None si no existe."""
    if not indice:
        return ruta.read_bytes() if ruta.is_file() else None
    r = subprocess.run(["git", "show", f":{ruta.relative_to(REPO).as_posix()}"], cwd=REPO, capture_output=True)
    return r.stdout if r.returncode == 0 else None


def version(datos):
    """El identificador que Git da a este contenido. Con él se puede recuperar el texto que se tradujo."""
    return hashlib.sha1(b"blob %d\0" % len(datos)+datos).hexdigest()


def pares(indice=False):
    """Rutas que deben tener traducción, y las que la tienen."""
    if indice:
        r = subprocess.run(["git", "ls-files", "--", "Memoria"], cwd=REPO, capture_output=True, text=True, check=True)
        todas = [Path(f).relative_to("Memoria") for f in r.stdout.splitlines()]
    else:
        todas = [f.relative_to(ES) for f in ES.rglob("*") if f.is_file()]
    todas = [f.as_posix() for f in todas if f.suffix == ".tex" or f.name == "textos.bib"]
    return ({f for f in todas if not f.startswith("en/")} - SIN_TRADUCCION,
            {f.removeprefix("en/") for f in todas if f.startswith("en/")})


def cifras(texto, ingles):
    """Todas las cifras, escritas igual: 1.234,5 en español y 1,234.5 en inglés son 1234.5."""
    texto = re.sub(r"\\begin\{tikzpicture\}.*?\\end\{tikzpicture\}", lambda d: PUNTO.sub(" ", d[0]), texto, flags=re.S)
    texto = HORA.sub(lambda d: re.sub(r"\D", "", d[0]), texto)   # 03:09:23.801 no son veintitrés mil
    texto = re.sub(r"\\(label|ref|cite|url|href|input|includegraphics)(\[[^\]]*\])?\{[^{}]*\}", " ", texto).replace("{,}", ",")
    salen = Counter()
    for n in CIFRA.findall(texto):
        if ingles:
            n = n.replace(",", "") if MILES_EN.fullmatch(n) else n
        elif MILES_ES.fullmatch(n):
            n = n.replace(".", "").replace(",", ".")
        elif re.fullmatch(r"\d+,\d+", n):
            n = n.replace(",", ".")
        salen[n] += 1
    return salen


def sin_comentarios(texto):
    return re.sub(r"(?<!\\)%.*", "", texto)


def diferencias(es, en):
    """En qué no coincide la traducción con el original."""
    es, en = sin_comentarios(es), sin_comentarios(en)
    estructura = [[(o, "" if o.startswith(("chapter", "section", "sub")) else a) for o, a in ORDEN.findall(t)] for t in (es, en)]
    for paso, i, j, k, m in difflib.SequenceMatcher(None, *estructura, autojunk=False).get_opcodes():
        if paso != "equal":
            yield f"estructura: en español {estructura[0][i:j] or 'nada'}, en inglés {estructura[1][k:m] or 'nada'}"
    for nombre, a, b in (("referencias y citas", Counter(CITA.findall(es)), Counter(CITA.findall(en))),
                         ("cifras", cifras(es, False), cifras(en, True))):
        if a != b:
            yield f"{nombre}: faltan {sorted((a-b).elements())}, sobran {sorted((b-a).elements())}"


def comprobar(indice=False):
    """Lista de problemas. Vacía si las dos versiones van a la par."""
    esperadas, hechas = pares(indice)
    origen = json.loads(leer(ORIGEN, indice) or b"{}")
    problemas = [f"{f}: no tiene traducción en Memoria/en/{f}" for f in sorted(esperadas - hechas)]
    problemas += [f"en/{f}: ya no existe la versión española" for f in sorted(hechas - esperadas)]
    for f in sorted(esperadas & hechas):
        es, en = leer(ES/f, indice), leer(EN/f, indice)
        if origen.get(f) != version(es):
            problemas.append(f"{f}: el español ha cambiado desde que se tradujo")
        if f not in SOLO_VERSION:
            problemas += [f"{f}: {d}" for d in diferencias(es.decode(), en.decode())]
    # Las palabras de la bibliografía van por nombre, para que ref.bib sirva en los dos idiomas.
    for n, linea in enumerate((leer(ES/"ref.bib", indice) or b"").decode().splitlines(), 1):
        if re.match(r"\s*(note|howpublished)\s*=", linea) and EN_ESPANOL.search(re.sub(r"\\url\{[^{}]*\}", "", linea)):
            problemas.append(f"ref.bib:{n}: texto en español; ponlo en textos.bib y en/textos.bib")
    return problemas


def cambios():
    origen = json.loads(leer(ORIGEN) or b"{}")
    for f in sorted(set.intersection(*pares())):
        ahora = leer(ES/f)
        if origen.get(f) == version(ahora):
            continue
        antes = subprocess.run(["git", "cat-file", "-p", origen.get(f, "")], cwd=REPO, capture_output=True).stdout.decode()
        yield from difflib.unified_diff(antes.splitlines(), ahora.decode().splitlines(), f"{f} (traducido)", f"{f} (ahora)", "", "", 1, "")


def marcar(rutas):
    """Anota la versión española actual como traducida, salvo que la estructura o las cifras no coincidan."""
    esperadas, hechas = pares()
    origen = json.loads(leer(ORIGEN) or b"{}")
    elegidas = {r.replace("\\", "/").removeprefix("Memoria/").removeprefix("en/") for r in rutas} or esperadas & hechas
    if raras := elegidas - (esperadas & hechas):
        raise SystemExit(f"Sin las dos versiones: {', '.join(sorted(raras))}")
    malas = [f"{f}: {d}" for f in sorted(elegidas - SOLO_VERSION) for d in diferencias(leer(ES/f).decode(), leer(EN/f).decode())]
    if malas:
        raise SystemExit("\n".join(malas))
    nuevo = {f: version(leer(ES/f)) if f in elegidas else origen[f] for f in sorted((esperadas & hechas) & (elegidas | origen.keys()))}
    ORIGEN.write_text(json.dumps(nuevo, indent=1)+"\n", encoding="utf-8", newline="\n")
    print(f"{len(elegidas)} ficheros marcados como traducidos")


def main():
    if sys.argv[1:2] == ["--marcar"]:
        return marcar(sys.argv[2:])
    if sys.argv[1:] == ["--cambios"]:
        return print("\n".join(cambios()))
    if sys.argv[1:] not in ([], ["--indice"]):
        raise SystemExit(__doc__)
    if problemas := comprobar(indice=bool(sys.argv[1:])):
        raise SystemExit("La versión inglesa no va a la par de la española:\n  "+"\n  ".join(problemas))
    print("La versión inglesa va a la par de la española")


if __name__ == "__main__":
    main()
