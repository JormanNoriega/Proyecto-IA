# Fase 3 — Aplicativo de priorización de brigadas de salud

Aplicación web de apoyo a la planificación territorial que integra gestión de datos, desarrollo de modelos de IA y asignación de brigadas.

## Estado actual

**Prototipo local en desarrollo.** Incluye acceso por roles, exploración territorial, registro e importación operativa con vista previa, versiones de datos, entrenamiento, evaluación y publicación de modelos, predicción manual y planificación con MILP. Consulta las limitaciones abajo antes de interpretar los resultados.

La pantalla de Gestión de datos permite descargar plantillas Excel y CSV y un diccionario, validar y confirmar filas, consultar registros operativos separados y corregirlos con historial. El formulario individual ofrece los mismos 31 campos que la plantilla. En Vista territorial y Jornadas se puede elegir explícitamente entre datos históricos y registros operativos completos, sin mezclarlos. Las estimaciones operativas son exploratorias y no están validadas temporalmente. Los planes guardan una instantánea de los candidatos, fuente, valores y huella del modelo; los planes anteriores no se modifican. Los registros completos también permiten ejecutar explícitamente una **prueba exploratoria** individual con el modelo activo. Se requiere instalar las dependencias actualizadas del backend (`pip install -r requirements.txt`).

En Laboratorio IA, el administrador selecciona registros operativos completos con consultas para crear una versión del dataset. La etiqueta se calcula automáticamente por año con la cohorte operativa disponible: se necesitan al menos 30 registros con consultas y población por cada una de las cinco bandas; se limita la tasa al percentil 99 anual, se calcula la brecha respecto a la mediana de su banda, se excluyen hubs (tasa al menos tres veces la mediana) y se aplica el percentil 2/3 de brecha de ese año. Esta regla anual es una adaptación, no idéntica al umbral global histórico. La versión congela las referencias usadas, etiquetas y huellas. También se rechazan municipios con clasificación histórica de hub no inequívoca. Sin cohorte suficiente no se crea la versión con esa selección. Después se debe entrenar, evaluar y publicar expresamente. Los archivos `../../data/municipios_prueba.csv` y `.xlsx` contienen 150 registros sintéticos, no aptos para decisiones reales.

Este directorio reutiliza los datos y modelos de las fases anteriores. Las secciones de estado y ejecución describen la aplicación actual; los documentos de alcance y planificación incluyen propuestas pendientes.

## Alcance aprobado

- Ejecución inicial local con SQLite y persistencia.
- Frontend React + TypeScript.
- Backend FastAPI.
- Mapa implementado con Leaflet y teselas de OpenStreetMap; consulta de establecimientos mediante Overpass. El diseño inicial proponía MapLibre/OpenFreeMap.
- Datos e importación para municipios de toda Colombia; vista inicial centrada en Cesar.
- Dos perfiles con inicio de sesión y sin registro público.
- Datasets y modelos versionados; importar datos no cambia el modelo publicado.
- Reutilización y adaptación de los modelos y el optimizador MILP existentes.
- Planificación multibase con elección entre Haversine y OSRM; este último usa un servidor público de demostración.
- Mapa básico desde las primeras etapas.
- Los ocho requisitos funcionales son obligatorios. Escenarios y mapa no los sustituyen.
- El informe académico existente queda fuera de esta tarea.

## Estructura

```text
fase 3/
├── README.md
├── .gitignore
├── doc/                      # Especificaciones y guía de implementación
├── backend/
│   ├── app/
│   │   ├── api/              # Endpoints y dependencias de acceso
│   │   ├── core/             # Configuración, autenticación y permisos
│   │   ├── db/               # Persistencia y migraciones
│   │   ├── schemas/          # Contratos y validación
│   │   ├── services/         # Casos de uso
│   │   ├── ml/               # Preprocesamiento, entrenamiento e inferencia
│   │   └── geo/              # Geometrías, distancias y optimización
│   └── tests/
├── frontend/
│   ├── public/
│   └── src/
│       ├── app/              # Rutas, sesión y composición
│       ├── components/       # Componentes compartidos
│       ├── features/         # Módulos funcionales
│       ├── services/         # Cliente de API
│       └── styles/
├── storage/
│   ├── database/
│   ├── datasets/
│   ├── models/
│   ├── geography/
│   ├── exports/
│   └── logs/
└── scripts/                  # Inicialización y ejecución local
```

Los archivos `.gitkeep` únicamente conservan directorios vacíos en Git.

## Documentación

Empezar por [el índice de documentación](doc/README.md).

Los acuerdos y el plan de implementación están en [Jornadas, territorio y datos de IA](doc/09_PLAN_JORNADAS_DATOS.md). La interfaz actual incluye un asistente multibase con selección de proveedor de distancias, propuesta y guardado tras revisión. La [revisión rápida](doc/12_REVISION_RAPIDA.md) registra las reparaciones y comprobaciones recientes.

El catálogo se inicializa en SQLite desde `../data/processed/dim_municipio.csv`, copia procesada en fase 1 de [DIVIPOLA gdxc-w37w, DANE](https://www.datos.gov.co/d/gdxc-w37w), licencia CC BY-SA 4.0. Contiene 1.122 entidades, incluidas áreas no municipalizadas e islas; la fecha de corte exacta de la copia local no está verificada. Se conservan el hash y la fecha de importación. No se actualiza automáticamente.

Para registrar una base, puedes introducir coordenadas o seleccionar un punto y confirmarlo. El servidor comprueba departamento y municipio con el MGN 2025 original; las ubicaciones a 100 metros o menos de un límite quedan bloqueadas para revisión. El umbral es provisional y no sustituye una evaluación de precisión. Las bases anteriores aparecen pendientes de revisión sin cambiar sus datos. NIT, dirección, teléfono y contacto son opcionales y visibles para usuarios de la aplicación. El mapa base requiere internet; la geometría y la validación son locales.

El asistente de jornadas selecciona automáticamente el último año disponible en el conjunto asociado al modelo activo y lo identifica como histórico. Permite revisar candidatos, elegir Haversine o el servidor de demostración OSRM, calcular una propuesta y guardarla tras revisión. OSRM requiere internet, envía coordenadas al servicio público y no garantiza disponibilidad ni transitabilidad. La función objetivo es provisional y no está validada para distancias viales. Los puntos del mapa no son rutas ni lugares de atención confirmados.

Los archivos originales del DANE deben permanecer en `data/geography/mgn_2025/originals/`. Para regenerar la auditoría y contornos simplificados, ejecutar desde `backend`: `python -m app.mgn_import`. La aplicación verifica los hashes de los ZIP frente al informe antes de validar. Los metadatos de ambos archivos restringen modificación y distribución sin autorización; permiten productos derivados con citación. No redistribuir los archivos ni derivados sin aclarar las condiciones aplicables con el DANE. Fuente: Departamento Administrativo Nacional de Estadística - DANE, www.dane.gov.co.

En **Planificar brigadas**, seleccionar fecha, territorio, fuente de datos y bases registradas con su capacidad. El asistente permite elegir Haversine u OSRM, generar la propuesta y guardarla tras revisión. El límite es de distancia de ida según el proveedor: Haversine es línea recta; OSRM estima distancia vial y no garantiza acceso real. El objetivo reutiliza provisionalmente la fórmula histórica y no está validado. Los indicadores siguen vinculados a la fuente seleccionada; no representan necesariamente la situación actual. La API anterior `/plans` sigue disponible para compatibilidad y utiliza una sola base.

## Activos de referencia

Rutas relativas a este directorio:

- Dataset inicial: `../data/modelo/municipio_anio.csv` y `.parquet`.
- Modelos existentes: `../fase 2/modelos/`.
- Entrenamiento: `../fase 2/src/modelado.py`.
- Consulta: `../fase 2/src/probar_ia.py`.
- Optimización: `../fase 2/src/optimizacion_milp.py`.
- Construcción del dataset: `../fase 1/src/build_tabla_modelo.py`.

Los activos se deben incorporar mediante un proceso explícito de inicialización, sin sobrescribir sus originales.

## Iniciar en Windows

Desde PowerShell, dentro de `fase 3/`:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
python scripts\crear_admin.py
```

Introduce un usuario y contraseña propios. El script solo crea el primer administrador y no establece credenciales predeterminadas. Después inicia el backend:

```powershell
cd backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

En otra terminal, desde `fase 3/`:

```powershell
cd frontend
npm install
npm run dev
```

Abre la dirección local que muestre Vite, normalmente `http://localhost:5173`. La documentación interactiva de la API está en `http://127.0.0.1:8000/docs`. Desde el panel de administración puedes crear una cuenta operativa.

Para pruebas:

```powershell
cd backend
python -m pytest tests -q
```

Para compilar el frontend y ejecutar pruebas de interacción en Chromium, desde `fase 3/frontend/`:

```powershell
npm ci
npx playwright install chromium
npm run build
npm run test:e2e
```

Las pruebas abren la aplicación real con React y Leaflet en el puerto 4173, y simulan las respuestas de la API y las teselas. Comprueban consultas demoradas/fallidas, actualización de establecimientos, cambios de departamento, visibilidad de la capa y respuestas fuera de orden al cambiar filtros. No necesitan iniciar el backend ni utilizar credenciales o datos locales. El puerto 4173 debe estar libre; Playwright inicia y detiene su propio servidor.

Los datos locales se guardan en `storage/`, que está excluido de Git. El mapa base necesita conexión a internet; los datos y el modelo se leen de las fases anteriores.

## Limitaciones conocidas de esta versión

- La vista territorial y el registro de bases muestran contornos simplificados del departamento y del municipio seleccionado; son referencias geoestadísticas, no un deslinde jurídico. La vista territorial incluye todas las bases registradas, aunque las de otros departamentos pueden quedar fuera del encuadre.
- La importación operativa ofrece previsualización y confirmación explícita, valida contra el catálogo territorial local y conserva registros e historial. La vigencia de las fuentes declaradas requiere revisión.
- Los registros adicionales se conservan separados hasta crear una versión del dataset; solo se usan para entrenar si cuentan con etiqueta válida y al menos 20 variables predictoras. Las estadísticas de la pantalla de datos siguen siendo del histórico.
- Las etiquetas históricas y operativas anuales se calculan antes de la partición por municipio: las métricas **pueden contener contaminación** y no constituyen una prueba ciega rigurosa. Además, los perfiles de diagnóstico históricos agregan varios años. El [protocolo propuesto de evaluación temporal](doc/13_PROTOCOLO_EVALUACION_TEMPORAL.md) detalla los insumos que deben reconstruirse y la separación de referencias.
- Inicialmente se utiliza el modelo heredado de fase 2, cuya demo reemplaza faltantes por cero. Un administrador puede publicar un modelo nuevo con imputación ajustada solo en entrenamiento. Las probabilidades no están calibradas y no son diagnóstico clínico.
- Las pruebas automatizadas cubren los flujos descritos, pero los ocho requisitos todavía necesitan verificación integral con datos y servicios reales.
- La planificación multibase dispone de Haversine y OSRM. Las distancias, el objetivo y la disponibilidad real de las brigadas requieren validación operativa.
- El prototipo está diseñado para uso local, no para exposición pública en internet.

La documentación en `doc/` es el plan objetivo; puede describir funciones aún pendientes.
