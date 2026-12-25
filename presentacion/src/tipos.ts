import type { ReactNode } from "react";
import type { Plano } from "./motor/particulas";

export interface Lamina {
  id: string;
  titulo: string;
  capitulo: string;
  /** Rótulo pequeño de arriba a la izquierda. */
  rotulo?: string;
  portada?: boolean;
  /** Clics dentro de la diapositiva, sin contar la entrada. */
  pasos?: number;
  plano: (paso: number) => Plano;
  contenido: (paso: number) => ReactNode;
}
