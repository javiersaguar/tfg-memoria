import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./fuentes.css";
import "./estilos.css";

// Las letras van incrustadas. Se esperan porque hay cifras dibujadas con partículas a partir de ellas.
Promise.all(['400 40px "Fraunces Variable"', 'italic 400 40px "Fraunces Variable"', '400 20px "Geist Variable"', '400 20px "JetBrains Mono Variable"'].map((f) => document.fonts.load(f, "Zenit 0,995"))).finally(() => {
  createRoot(document.getElementById("raiz")!).render(<App />);
});
