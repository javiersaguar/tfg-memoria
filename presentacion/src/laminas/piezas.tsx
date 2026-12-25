import type { CSSProperties, ReactNode } from "react";
/** Bloque colocado en píxeles del lienzo: las partículas usan las mismas medidas. */
export function Caja({ x, y, w, h, className, style, children }: { x: number; y: number; w?: number; h?: number; className?: string; style?: CSSProperties; children?: ReactNode }) {
  return <div className={`caja ${className ?? ""}`} style={{ left: x, top: y, width: w, height: h, ...style }}>{children}</div>;
}
