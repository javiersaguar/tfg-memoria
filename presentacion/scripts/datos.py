"""Prepara los datos que dibuja la presentación. Todo sale de los datos del trabajo; aquí no se inventa ningún punto.

    cd tfg-ciberconciencia && PYTHONPATH=. .venv/bin/python ../tfg-memoria/presentacion/scripts/datos.py

Necesita ClickHouse con las capturas cargadas, la captura original del día 1 de APT29 y el paquete de ATT&CK.
Deja en `src/datos/`:
  registros.bin  los 196.081 registros del día 1: dos bytes cada uno, tiempo desde el anterior y equipo + familia + alerta
  attack.bin     el grafo de ATT&CK (4.823 nodos con su posición y 22.352 relaciones)
  datos.json     las 742 alertas, las capturas de la red real y los diez incidentes de APT29 con sus factores
"""
import collections
import datetime
import json
import pathlib
import struct
import sys
import urllib.request

import clickhouse_connect
import numpy as np

from api.datos import conexiones

SALIDA = pathlib.Path(__file__).resolve().parents[1] / "src" / "datos"
CRUDO = "data/samples/apt29/apt29_evals_day1_manual_2020-05-01225525.json"
ATTACK = "data/cti/attack/enterprise-attack-19.2.json"
DIA1 = "SDWIN-200501225525"
API = "http://localhost:8000/api/incidents"
EQUIPOS = ["SCRANTON", "NASHUA", "NEWYORK", "UTICA"]
NIVELES = {"informational": 0, "low": 0, "medium": 1, "high": 2, "critical": 2}
RAFAGA = "Potential Binary Or Script Dropper Via PowerShell"
# Familia de cada tipo de registro: proceso, acceso a proceso, red, registro de Windows, fichero, módulo, PowerShell y otros.
FAMILIA = {1: 0, 5: 0, 4688: 0, 4689: 0, 10: 1, 8: 1, 3: 2, 5156: 2, 5158: 2, 22: 2, 12: 3, 13: 3, 14: 3, 4656: 3, 4657: 3,
           4658: 3, 4663: 3, 4690: 3, 11: 4, 2: 4, 15: 4, 23: 4, 7: 5, 4103: 6, 4104: 6, 4105: 6, 4106: 6, 800: 6}

cliente = clickhouse_connect.get_client(**conexiones()["clickhouse"], username="tfg", password="tfg", database="tfg")


def filas(sql):
    r = cliente.query(sql)
    return [dict(zip(r.column_names, f)) for f in r.result_rows]


def leer_crudo():
    """(segundo UTC, equipo, número de evento, familia) de cada registro. La hora original está en UTC-4."""
    out = []
    with open(CRUDO, encoding="utf-8", errors="replace") as f:
        for linea in f:
            r = json.loads(linea)
            t = datetime.datetime.fromisoformat(r["EventTime"]).replace(tzinfo=datetime.timezone.utc).timestamp() + 4 * 3600
            e = int(r.get("EventID") or 0)
            out.append((t, EQUIPOS.index(r["Hostname"].split(".")[0].upper()), e, FAMILIA.get(e, 7)))
    return out


def leer_alertas():
    a = filas(f"""SELECT alert_id, any(toUnixTimestamp64Milli(time)) / 1000 t, any(device_hostname) h, any(rule_title) r,
                         any(rule_level) l, any(src_event_id) e FROM tfg.alerts_v2 WHERE dataset_id = '{DIA1}'
                         GROUP BY alert_id ORDER BY t, alert_id""")
    campanas = filas(f"SELECT * FROM tfg.campaigns_v2 FINAL WHERE dataset_id = '{DIA1}' ORDER BY first_seen")
    de = {}
    for i, c in enumerate(campanas):
        for uid in c["related_event_uids"]:
            de.setdefault(uid, i)
    return a, campanas, de


def registros(crudo, alertas):
    """Une cada alerta con el registro del que salió: mismo equipo, mismo tipo y el instante más cercano sin usar."""
    por = collections.defaultdict(list)
    for i, (t, h, e, _) in enumerate(crudo):
        por[h, e].append((t, i))
    usado, lejos = {}, 0
    for k, a in enumerate(alertas):
        h = EQUIPOS.index(a["h"].split(".")[0])
        candidatos = [(abs(t - a["t"]), i) for t, i in por[h, a["e"]] if i not in usado]
        if not candidatos:                                   # dos reglas sobre el mismo registro: se toma uno cercano del equipo
            candidatos = [(abs(t - a["t"]), i) for (hh, _), v in por.items() if hh == h for t, i in v if i not in usado]
        d, i = min(candidatos)
        lejos += d > 2
        usado[i] = k
    orden = sorted(range(len(crudo)), key=lambda i: (crudo[i][0], i))
    t0, t1 = crudo[orden[0]][0], crudo[orden[-1]][0]
    b, previo, orden_alertas = bytearray(), 0, []
    for i in orden:
        t, h, _, f = crudo[i]
        # El original trae segundos enteros: se reparte dentro del segundo con un desfase estable para no dibujar rayas.
        v = round((t - t0 + (i * 0.6180339887 % 1)) / (t1 - t0 + 1) * 65535)
        d, previo = max(v - previo, 0), max(v, previo)
        while d >= 255:
            b.append(255)
            d -= 255
        b += bytes([d, h | f << 2 | (i in usado) << 5])
        if i in usado:
            orden_alertas.append(usado[i])
    print(len(crudo), "registros,", len(orden_alertas), "con alerta,", lejos, "a más de 2 s;", len(b), "bytes")
    return bytes(b), orden_alertas, t0, t1


def attack():
    """El grafo completo de ATT&CK con una posición 3D por nodo: muelles entre vecinos y repulsión por muestreo."""
    tipos = {"attack-pattern": 0, "intrusion-set": 1, "campaign": 1, "malware": 2, "tool": 2, "course-of-action": 3, "x-mitre-tactic": 4}
    obj = json.load(open(ATTACK, encoding="utf-8"))["objects"]
    nodos = [x for x in obj if x["type"] not in ("relationship", "x-mitre-collection")]
    ix = {x["id"]: i for i, x in enumerate(nodos)}
    aristas = [(ix[x["source_ref"]], ix[x["target_ref"]]) for x in obj if x["type"] == "relationship" and x["source_ref"] in ix and x["target_ref"] in ix]
    tacticas = {x["x_mitre_shortname"]: ix[x["id"]] for x in obj if x["type"] == "x-mitre-tactic"}
    aristas += [(ix[x["id"]], tacticas[k["phase_name"]]) for x in nodos if x["type"] == "attack-pattern"
                for k in x.get("kill_chain_phases", []) if k["kill_chain_name"] == "mitre-attack" and k["phase_name"] in tacticas]
    n, e, r = len(nodos), np.array(aristas), np.random.default_rng(7)
    p, grado, paso = r.normal(size=(n, 3)), np.bincount(e.ravel(), minlength=n), 0.25
    peso = 0.35 / np.sqrt(np.maximum(1, np.minimum(grado[e[:, 0]], grado[e[:, 1]])))[:, None]
    for _ in range(420):
        f, d = np.zeros_like(p), p[e[:, 1]] - p[e[:, 0]]
        np.add.at(f, e[:, 0], d * peso)
        np.add.at(f, e[:, 1], -d * peso)
        for _ in range(6):
            dd = p - p[r.permutation(n)]
            f += dd / ((dd ** 2).sum(1, keepdims=True) + 0.02) * 2.2
        f -= p * 0.12
        largo = np.linalg.norm(f, axis=1, keepdims=True) + 1e-9
        p += f / largo * np.minimum(largo, 1) * paso
        paso *= 0.988
    p -= p.mean(0)
    p = np.clip(p / np.percentile(np.linalg.norm(p, axis=1), 97), -1.6, 1.6)
    b = struct.pack("<HH", n, len(e)) + (p * 20000).astype("<i2").tobytes() + np.array([tipos.get(x["type"], 5) for x in nodos], "u1").tobytes()
    b += (b"\0" if len(b) % 2 else b"") + e.astype("<u2").tobytes()
    buscados = {"APT29": "intrusion-set", "Mimikatz": "tool", "LSASS Memory": "attack-pattern", "PowerShell": "attack-pattern", "Credential Access": "x-mitre-tactic", "PsExec": "tool"}
    rotulos = [[k, *(round(float(v), 3) for v in p[i])] for k, t in buscados.items() for i, x in enumerate(nodos) if x.get("name") == k and x["type"] == t]
    print(n, "nodos y", len(e), "relaciones;", len(b), "bytes;", rotulos)
    return b, rotulos


def red_real():
    """Los 15 equipos de COMISET sin ataque conocido: horas observadas y minuto de cada alerta."""
    donde = "dataset_id LIKE 'COMISET-REAL-v2%' AND dataset_id NOT LIKE '%fed53%'"
    f = filas(f"SELECT dataset_id d, any(device_hostname) h, toUnixTimestamp(min(time)) a, toUnixTimestamp(max(time)) b FROM tfg.events WHERE {donde} GROUP BY d ORDER BY a")
    a = filas(f"SELECT dataset_id d, toUnixTimestamp64Milli(time) / 1000 t FROM tfg.alerts_v2 WHERE {donde}")
    equipos = collections.defaultdict(lambda: [0.0, []])
    for x in f:
        e = equipos[x["h"]]
        e[1] += [round((e[0] + y["t"] - x["a"]) / 3600, 3) for y in a if y["d"] == x["d"]]
        e[0] += x["b"] - x["a"]
    r = sorted(([round(s / 3600, 3), sorted(m)] for s, m in equipos.values()), key=lambda x: -x[0])
    print(len(r), "equipos,", round(sum(x[0] for x in r), 1), "h,", sum(len(x[1]) for x in r), "alertas")
    return r


def incidentes():
    lista = [x for x in json.load(urllib.request.urlopen(f"{API}?limit=100"))["items"] if x["attack_group"]]
    salida = []
    for x in lista:
        d = json.load(urllib.request.urlopen(f"{API}/{x['incident_id']}"))
        salida.append({"titulo": d["title"].replace(".dmevals.local", ""), "dia": int(d["attack_group"].split("day")[1][0]), "total": d["score"],
                       "factores": {f["name"]: [round(f["contribution"], 4), f["origin"]] for f in d["factors"]}})
    return salida


crudo = leer_crudo()
alertas, campanas, de = leer_alertas()
binario, orden, t0, t1 = registros(crudo, alertas)
grafo, rotulos = attack()
SALIDA.mkdir(parents=True, exist_ok=True)
(SALIDA / "registros.bin").write_bytes(binario)
(SALIDA / "attack.bin").write_bytes(grafo)
datos = {
    "inicio": t0, "fin": t1,
    # Una fila por alerta, en el orden de los registros: segundo desde el inicio, nivel, campaña (−1 si ninguna) y si es de la ráfaga.
    "alertas": [[round(alertas[k]["t"] - t0, 2), NIVELES[alertas[k]["l"]], de.get(alertas[k]["alert_id"], -1), int(alertas[k]["r"] == RAFAGA)] for k in orden],
    "campanas": [[c["pattern_id"], round(c["first_seen"].replace(tzinfo=datetime.timezone.utc).timestamp() - t0, 1), round(c["last_seen"].replace(tzinfo=datetime.timezone.utc).timestamp() - t0, 1)] for c in campanas],
    "rotulos": rotulos, "comiset": red_real(), "incidentes": incidentes(),
}
(SALIDA / "datos.json").write_text(json.dumps(datos, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(datos["campanas"], collections.Counter(a[2] for a in datos["alertas"]), sum(a[3] for a in datos["alertas"]), file=sys.stderr)
