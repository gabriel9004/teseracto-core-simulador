# Teseracto Core · Simulador de rack

Visor interactivo de un rack cúbico en Three.js. Permite asignar equipos a 13 posiciones, comprobar dimensiones, ver trayectorias aproximadas de aire y comparar el índice de flujo entre montajes. La configuración se guarda en el navegador o se comparte mediante un enlace.

**[Abrir el simulador](https://teseracto-core-simulador.breathtakingraccoon1024.chatgpt.site)**

## Ejecutar en local

Con Node.js y npm, desde la raíz del repositorio:

```sh
npm ci
npm run build
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Abre `http://127.0.0.1:8000`. En Windows, usa `py -3` en lugar de `python3` si corresponde. La carpeta `dist/` ya incluye una versión compilada: si solo quieres verla, basta el comando de Python. No abras `index.html` con doble clic: el modelo se carga mediante HTTP.

## Qué hay en el repositorio

- `model.mjs`: posiciones, límites de montaje y estimación comparativa del flujo.
- `view.js` y `main.js`: escena Three.js, controles y estado del simulador.
- `dist/`: interfaz HTML/CSS, JavaScript compilado y modelo GLB.
- `npm test`: pruebas de dimensiones, posición, flujo y restauración de enlaces.

El índice **no mide caudal ni temperatura reales**. El montaje y sus anclajes son conceptuales; no son planos de corte ni una validación estructural. Three.js se distribuye bajo MIT (véase el aviso en este repositorio).
