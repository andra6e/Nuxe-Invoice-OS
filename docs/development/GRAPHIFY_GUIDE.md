# Guía de Graphify en este proyecto

## 1. Instalación y configuración
- Paquete `graphifyy` 0.9.132 con el extra `sql`: `uv tool install "graphifyy[sql]==0.9.132"`. **Sin ese extra las migraciones no entran al grafo.**
- Configuración de Claude Code solo en este proyecto: `graphify claude install --project`, que escribe:
  - la sección `## graphify` de `AGENTS.md` (fuera de los bloques que reescribe Next);
  - hooks no bloqueantes en `.claude/settings.json` (recuerdan consultar el grafo);
  - la skill en `.claude/skills/graphify/`.
- Exclusiones propias: `.graphifyignore` (archivos `.env*`, herramientas, datos reales y fichas de fases sin empezar).
- En otra PC: instalar `uv`, el paquete anterior y listo; el resto ya está en el repositorio.

## 2. Archivos
| Archivo | Qué es | Git |
|---|---|---|
| `graphify-out/graph.json` | El grafo | Se versiona |
| `graphify-out/GRAPH_REPORT.md` | Informe: nodos centrales, comunidades, conexiones | Se versiona |
| `graphify-out/graph.html` | Vista interactiva (abrir en el navegador) | Local |
| `graphify-out/<AAAA-MM-DD>/` | Copias automáticas que hace Graphify antes de sobrescribir un grafo etiquetado | Local |
| `graphify-out/cache`, `manifest.json`, `cost.json` | Caché e historial de ejecuciones | Local |

No se editan a mano.

## 3. Consultar
```bash
graphify query "¿cómo se guarda un cliente?"   # pregunta amplia
graphify explain "public.save_client()"         # un nodo y sus vecinos
graphify affected "createClient"                # qué se ve afectado si cambia
graphify path "A" "B"                           # camino entre dos nodos
graphify outline src/server/queries.ts          # símbolos de un archivo
graphify god-nodes --top 10                     # puntos centrales
graphify cycles                                 # dependencias circulares
```

## 4. Actualizar (al cerrar cada fase, después de verificar los cambios)
1. **Código:** `graphify update .` (análisis local, sin IA). Si se borró código: `graphify update . --force`.
2. **Documentos e imágenes:** en Claude Code, `/graphify . --update`.
3. Comprobar en `GRAPH_REPORT.md` que aparecen los módulos nuevos y sus conexiones.
4. Comprobar que no queda información obsoleta (archivos renombrados o borrados).
5. Ficha de la fase: anotar la actualización. Si algo falla, registrarlo en `DEVELOPMENT_LOG.md` y **no** dar el grafo por actualizado.

Las comunidades nuevas pueden quedar como «Community N»; se nombran al hacer `/graphify . --update`.

## 5. Privacidad
Esta PC tiene una clave de Gemini en las variables de entorno. Algunos comandos la usarían **solos** y enviarían contenido del proyecto a Google:
- No ejecutar `graphify extract` ni `graphify label`.
- `cluster-only` solo con `--no-label`.
- En `/graphify`, pedir que no use Gemini.

`graphify update`, `query`, `explain`, `path` y `cycles` son locales.

## 6. Límites conocidos (verificados el 2026-12-25)
- **El análisis de código no une TypeScript con SQL.** Las llamadas `.rpc('…')` no se detectan. El puente está en [`ARCHITECTURE_MAP.md`](ARCHITECTURE_MAP.md) §3 y entra al grafo como aristas `shares_data_with` desde ese documento (las `references` entre lenguajes se descartan). Al cambiar una RPC: actualizar la tabla y volver a extraer el documento con `/graphify . --update`, pidiendo esa relación y verificando cada par contra el código.
- El parser de SQL crea algunos nodos falsos a partir de variables (por ejemplo `r`, `v_hits`) y no llega a columnas. Ante una duda, leer la migración.
- Los archivos de prueba formados solo por `describe`/`it` casi no aportan símbolos, así que `graphify tests` puede omitirlos.
- Ciclos de importación: **ninguno detectado**.

## 7. Git
Los hooks de git de Graphify (`graphify hook install`) **no** están instalados: el repositorio aún no tiene commits. Se pueden instalar después del primero si se quiere actualizar el grafo en cada commit.

Referencia oficial: <https://docs.graphify.com/open-source/quickstart>
