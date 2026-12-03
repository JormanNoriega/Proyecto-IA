# Revisión rápida del proyecto

## Vista general

- **Fase 1:** extracción y transformación de fuentes públicas, catálogo territorial y tabla municipio-año (`fase 1/src/`).
- **Fase 2:** entrenamiento, evaluación y optimización de brigadas (`fase 2/src/`).
- **Fase 3:** aplicación React/TypeScript con Leaflet, API FastAPI, SQLite, gestión de datos, modelos versionados y planificación.

Revisión focalizada en el flujo de establecimientos y en el código/documentación de la aplicación. No equivale a una auditoría completa de las fuentes ni de los resultados científicos.

## Reparado: desaparición de establecimientos al actualizar

En `frontend/src/main.tsx`, el efecto de consulta ejecutaba `setFacilities([])` antes de obtener la respuesta. Los marcadores desaparecían durante todos los reintentos; ante un error de red, seguían vacíos.

- Se conservan los marcadores del departamento actual mientras se consulta y ante errores.
- Se limpia la lista al cambiar de departamento para no mezclar territorios.
- El botón indica que está actualizando y evita consultas repetidas mientras hay una en curso.
- Se mantiene la cancelación/invalidación de respuestas de consultas anteriores.

En `backend/app/main.py`, Overpass podía responder HTTP 200 con `remark` de error y una lista vacía o parcial. Ahora se rechazan esas respuestas, se reintenta y se devuelve la copia anterior como desactualizada si no se logra actualizar. No se sobrescribe la caché con esos errores. Una respuesta válida sin establecimientos sigue siendo aceptada.

## Seguimiento de reparaciones

### Reparado — Respuestas fuera de orden al cambiar filtros

**Evidencia:** efecto que consulta `/priorities` y `/operational-priorities` en `frontend/src/main.tsx`.

Antes no cancelaba ni invalidaba peticiones anteriores. Al cambiar rápidamente departamento, año o fuente, una respuesta antigua podía reemplazar los municipios del filtro actual o desactivar el indicador de carga antes de tiempo.

**Reparación aplicada:** `AbortController` y marca de vigencia para proteger resultados, errores y finalización de carga. Al cambiar filtros se vacían los resultados anteriores y la selección. Las pruebas comprueban respuestas fuera de orden incluso simulando un transporte que ignora la cancelación.

### Pendiente — Evaluación de IA con etiquetas calculadas antes de la partición

**Evidencia:** `train_experiment` en `backend/app/main.py` y `README.md`, limitaciones conocidas.

El entrenamiento separa municipios y ajusta la imputación en entrenamiento, pero recibe etiquetas precalculadas. El propio resultado del experimento advierte posible contaminación de la evaluación.

**Avance:** se revisaron también `annual_labels`, el ETL de diagnósticos y la construcción de la tabla histórica. Los perfiles de diagnóstico agregan 2017–2021 y se copian a todos los años; un corte temporal del CSV no elimina información posterior.

El [protocolo propuesto](13_PROTOCOLO_EVALUACION_TEMPORAL.md) concreta particiones temporales, referencias de etiqueta congeladas, compatibilidad de inferencia y pruebas de independencia. **Bloqueo:** reconstruir predictores por año y acreditar fechas de disponibilidad, o definir una variante con menos predictores. El modelo actual aún no tiene evaluación temporal independiente.

### Reparado — Documentación contradictoria

**Evidencia:** `fase 3/README.md`.

- Se identifica Leaflet/OpenStreetMap como implementación actual y MapLibre/OpenFreeMap como propuesta inicial.
- Se documenta la previsualización/confirmación operativa y su validación contra el catálogo local.
- Se describe el asistente multibase, la selección Haversine/OSRM y el guardado tras revisión.
- Se actualiza la auditoría de etiquetas: las operativas seleccionadas usan cálculo automático anual, no una etiqueta manual.

Se actualizaron el README, la auditoría de etiqueta y el índice de documentación.

### Reparado — Pruebas automatizadas de interacción del frontend

Se añadió Playwright con Chromium, comprobación TypeScript de las pruebas y `npm run test:e2e`.

Las siete pruebas cubren actualización con red lenta/fallida, reemplazo por datos nuevos y vacíos válidos, cambio de departamento durante una consulta, ocultar/mostrar la capa y respuestas fuera de orden al cambiar año, departamento o fuente.

## Verificación realizada

- `python -m pytest tests -q`, desde `fase 3/backend`: **41 pruebas aprobadas**.
- Regresiones nuevas: HTTP 200 con error Overpass y elementos vacíos o parciales; conservación del contenido y fecha de caché; error 503 cuando no existe copia.
- `npm run build`, desde `fase 3/frontend`: **TypeScript y compilación de producción correctos**.
- `npm run test:e2e`, desde `fase 3/frontend`: **7 pruebas de interacción en Chromium aprobadas**.
- Advertencia del entorno de pruebas: deprecación de la integración de `httpx` con `starlette.testclient`.
- Las pruebas de navegador ejecutan React y Leaflet reales con API y teselas simuladas. Pendiente: consulta real contra Overpass y validación integral con servicios/datos reales.
