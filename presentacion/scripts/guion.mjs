// Comprueba el guion: que cada versión sume su duración y que se pueda decir a un ritmo cómodo.
// Uso: node scripts/guion.mjs
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ts = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "src", "guion.ts"), "utf8");
const trozo = (n) => { const a = ts.indexOf(`const ${n}`), i = ts.indexOf("= {", a) + 2; return new Function(`return ${ts.slice(i, ts.indexOf("\n};", i) + 2)}`)(); };
// Las cifras se dicen con más palabras de las que se escriben: 196.081 son siete.
const dichas = (t) => t.replace(/\([^)]*\)/g, "").split(/\s+/).filter(Boolean).reduce((s, p) => s + (/\d/.test(p) ? Math.max(1, p.replace(/\D/g, "").length) : 1), 0);
let mal = 0;
for (const [n, total] of [["VEINTE", 1200], ["QUINCE", 900]]) {
  const g = trozo(n), t = Object.values(g).reduce((s, x) => s + x.t, 0);
  console.log(`\n${n}: ${Object.keys(g).length} diapositivas, ${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`);
  if (t !== total) mal++;
  for (const [id, x] of Object.entries(g)) {
    const p = dichas(x.notas.join(" ")), ritmo = Math.round((p / x.t) * 60);
    console.log(`  ${id.padEnd(14)}${String(x.t).padStart(4)} s ${String(p).padStart(4)} palabras ${String(ritmo).padStart(4)}/min${id !== "demo" && ritmo > 155 ? "  <- rápido" : ""}`);
  }
}
process.exit(mal);
