# Diseño: mapa Leaflet y hospitales de OpenStreetMap

## Objetivo y alcance

Sustituir los mapas MapLibre/OpenFreeMap existentes por Leaflet con un fondo compatible con OpenStreetMap, conservando las funciones actuales de visualización territorial, bases, prioridades y rutas. Incorporar una búsqueda en línea de hospitales y centros de salud de OpenStreetMap por departamento para que el usuario pueda seleccionar y confirmar un establecimiento como origen de una jornada.

## Datos y arquitectura

- Leaflet presenta el fondo, marcadores, polígonos y rutas. El proveedor de teselas debe mostrar la atribución obligatoria y utilizarse conforme a sus políticas; su disponibilidad no está garantizada.
- El backend consulta un servicio OpenStreetMap compatible con Overpass por el área del departamento seleccionado, usando geometría territorial existente. La consulta admite los tipos de establecimiento sanitarios definidos en la implementación y limita la cantidad de resultados y el tiempo de espera.
- Cada resultado presenta nombre cuando esté disponible, coordenadas, tipo y referencia de OpenStreetMap. La ausencia de nombre o una ubicación dudosa se muestra explícitamente; no se afirma que la lista sea completa, actual o validada.
- El usuario revisa y confirma el hospital elegido antes de utilizarlo como origen. Se reutiliza el mecanismo de bases existente cuando sea compatible, conservando procedencia y validación geográfica sin crear registros silenciosamente.
- Los RIPS se usan en su nivel agregado existente por municipio y año para mostrar y priorizar destinos. Una asociación municipal no implica que un hospital haya reportado esas atenciones; no se transmiten datos individuales al proveedor cartográfico.
- El cálculo de rutas continúa usando la integración OSRM existente; el mapa no modifica por sí solo la metodología de priorización ni garantiza transitabilidad.

## Errores y límites

Si falla el mapa o la consulta de hospitales, mostrar una explicación y permitir reintentar sin ocultar los datos y las tablas disponibles. No inventar establecimientos ni rutas. Mostrar avisos cuando no existan resultados, falten coordenadas válidas o no se encuentre una ruta. La búsqueda en línea requiere internet y está sujeta a los límites y condiciones del servicio seleccionado.

## Verificación

Probar las vistas migradas, selección y confirmación de establecimientos, límites y polígonos, marcadores, representación de rutas y estados de error. Añadir pruebas del backend para resultados válidos, vacíos, inválidos y fallos del servicio externo, sin depender de la red. Verificar que la planificación utilice el hospital confirmado y que el cruce se mantenga agregado por municipio y año. Ejecutar las pruebas existentes y la compilación del frontend.
