// La figura de colas en inglés, a partir del SVG publicado en el repositorio de código.
//   node Memoria/en/img/res-colas.mjs
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const CODIGO = '/home/javier/proyectos/tfg-ciberconciencia';
const { chromium } = createRequire(`${CODIGO}/frontend/package.json`)('@playwright/test');
const TEXTOS = [
  ['Registros pendientes de detección', 'Records waiting for detection'],
  ['Máximo observado de', 'Observed maximum of'],
  [' registros<', ' records<'],
  ['Repetición ', 'Repetition '],
  ['Minutos desde el inicio de la reproducción · Muestras cada 5 s', 'Minutes since the start of the replay · Samples every 5 s'],
  ['detection en APT29', 'detection in APT29'],
  ['Dos días. Cada línea representa una repetición. Las seis colas terminan vacías.', 'Two days. Each line is one repetition. All six queues end empty.'],
  ['>Día ', '>Day '],
];

let svg = readFileSync(`${CODIGO}/eval/resultados/p10-colas.svg`, 'utf8');
for (const [es, en] of TEXTOS) {
  if (!svg.includes(es)) throw new Error(`El SVG ya no dice «${es}»`);
  svg = svg.replaceAll(es, en);
}
svg = svg.replace(/(>|of )(\d{1,3})\.(\d{3})(?=<| records)/g, '$1$2,$3');
if (/[áéíóúñ]/.test(svg)) throw new Error('Queda texto en español');

const navegador = await chromium.launch();
const pagina = await navegador.newPage();
await pagina.setContent(`<style>body { margin: 0 } svg { display: block; width: 980px }</style>${svg}`);
await pagina.pdf({ path: fileURLToPath(new URL('res-colas.pdf', import.meta.url)), width: '980px', height: '607px', printBackground: true });
await navegador.close();
