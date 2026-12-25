// Saca las dos versiones de la defensa de una misma compilación: solo cambia la marca de versión.
// Uso: npm run html  → ../defensa-20min.html y ../defensa-15min.html
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(AQUI, "..", "dist", "index.html"), "utf8");
const MARCA = 'data-version="20"';
if (!html.includes(MARCA)) throw new Error("No está la marca de versión en dist/index.html");
for (const v of [20, 15]) {
  const salida = resolve(process.argv[2] ?? join(AQUI, "..", "dist"), `defensa-${v}min.html`);
  writeFileSync(salida, html.replace(MARCA, `data-version="${v}"`));
  console.log(`${salida} (${Math.round(statSync(salida).size / 1024)} kB)`);
}
