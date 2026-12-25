# Presentación de la defensa

Una sola aplicación (React, Vite y Motion) de la que salen las dos versiones, de 20 y de 15 minutos. Cada una
es un único HTML que se abre con doble clic y sin conexión.

```bash
npm ci
npm run dev      # mientras se edita; con ?v=15 se ve la versión corta
npm run html     # deja dist/defensa-20min.html y dist/defensa-15min.html
```

- El texto que se dice y los tiempos están en `src/guion.ts`. `node scripts/guion.mjs` comprueba que cada
  versión suma lo suyo y que ningún tramo obliga a hablar deprisa.
- Las diapositivas están en `src/laminas/` y el motor de partículas en `src/motor/`.
- `scripts/datos.py` genera `src/datos/` a partir de los resultados del sistema: los 196 081 registros y las
  742 alertas del primer día, el grafo de ATT&CK y los incidentes. No hay cifras inventadas en las escenas.

| Tecla | Acción |
|---|---|
| → Espacio Intro / ← | Paso siguiente / anterior |
| ↓ / ↑ | Diapositiva siguiente / anterior, sin pasos |
| P | Ventana del presentador, con notas y reloj |
| N | Notas sobre la diapositiva |
| G | Índice, con las siete diapositivas de apoyo para las preguntas |
| R / F | Repite la diapositiva / pantalla completa |
| Inicio / Fin | Portada / última |

`?fx=0` deja las escenas quietas, por si el ordenador del aula va justo. `?imprimir` las pone todas seguidas para
sacar un PDF.
