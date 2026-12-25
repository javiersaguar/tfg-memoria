// Orden de la charla. Cada versión lleva solo las diapositivas que tienen guion; las de apoyo van
// detrás en las dos y no cuentan en el tiempo.
import { GUION } from "./guion";
import { ARQUITECTURA, PILARES } from "./laminas/pilares";
import { APOYO, CONCLUSIONES, RESPALDO } from "./laminas/conclusiones";
import { PROBLEMA, PROPUESTA } from "./laminas/problema";
import { DEMOSTRACION, RESULTADOS } from "./laminas/resultados";
import type { Lamina } from "./tipos";

const CHARLA: Lamina[] = [...PROBLEMA, ...PROPUESTA, ARQUITECTURA, ...PILARES, ...DEMOSTRACION, ...RESULTADOS, ...CONCLUSIONES].filter((d) => GUION[d.id]);
export const PRINCIPALES = CHARLA.length;
export const DIAPOSITIVAS: Lamina[] = [...CHARLA, ...RESPALDO];
export const CAPITULOS = [...new Set(CHARLA.map((d) => d.capitulo).filter(Boolean))];
export { APOYO };
