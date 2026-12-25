import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// Todo (código, estilos, fuentes, imágenes y datos) dentro de un único index.html que se abre con
// doble clic, sin servidor ni conexión. «npm run html» lo copia a la ruta de entrega.
export default defineConfig({ base: "./",
  // Los registros y ATT&CK viajan en binario dentro del propio HTML.
  assetsInclude: ["**/*.bin"], plugins: [react(), viteSingleFile()] });
