// Ventana del presentador (P): notas del paso actual, qué viene después y el tiempo frente al previsto.
// Se abre aparte para dejarla en el portátil mientras el proyector enseña las diapositivas.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { Lamina } from "./tipos";
import { GUION, VERSION, minutos, segundosHasta, tiempoDe } from "./guion";

export function abrirPresentador() {
  const v = open("", "zenit-presentador", "popup,width=1100,height=760");
  if (!v) return null;
  v.document.title = "Zenit · Presentador";
  v.document.documentElement.lang = "es";
  if (!v.document.getElementById("estilos")) document.querySelectorAll("style").forEach((s) => { const c = v.document.importNode(s, true); c.id = "estilos"; v.document.head.append(c); });
  v.document.body.className = "presentador";
  return v;
}

export function Notas({ lamina, paso }: { lamina: Lamina; paso: number }) {
  const n = GUION[lamina.id]?.notas ?? [];
  if (!n.length) return <p>Diapositiva de apoyo: solo si preguntan.</p>;
  return <>{n.map((t, k) => <p key={k} className={k === Math.min(paso, n.length - 1) ? "ahora" : k < paso ? "dicho" : ""}>{t}</p>)}</>;
}

export function Presentador({ ventana, laminas, i, paso }: { ventana: Window; laminas: Lamina[]; i: number; paso: number }) {
  const [inicio, setInicio] = useState<number | null>(null);
  const [ahora, setAhora] = useState(0);
  // El reloj arranca solo al pasar de la portada.
  useEffect(() => { if (i > 0 && inicio === null) setInicio(Date.now() - segundosHasta(laminas, i) * 1000); }, [i, inicio, laminas]);
  useEffect(() => { const id = setInterval(() => setAhora(Date.now()), 500); return () => clearInterval(id); }, []);
  const van = inicio === null ? 0 : Math.max(0, Math.round((ahora - inicio) / 1000));
  const meta = segundosHasta(laminas, i) + tiempoDe(laminas[i]), retraso = van - meta;
  const sig = laminas[i + 1];
  return createPortal(
    <main>
      <header>
        <b className={retraso > 15 ? "tarde" : ""}>{minutos(van)}</b>
        <span>de {VERSION}:00. Esta acaba en {minutos(meta)}{retraso > 15 ? `. Vas ${minutos(retraso)} tarde` : ""}</span>
        <button type="button" onClick={() => setInicio(Date.now())}>Poner a cero</button>
      </header>
      <h1>{laminas[i].titulo} <small>{i + 1} de {laminas.length}{laminas[i].pasos ? `, paso ${paso + 1} de ${laminas[i].pasos! + 1}` : ""}</small></h1>
      <section><Notas lamina={laminas[i]} paso={paso} /></section>
      <footer>{sig ? <>Después: <b>{sig.titulo}</b></> : "Última diapositiva"}</footer>
    </main>,
    ventana.document.body,
  );
}
