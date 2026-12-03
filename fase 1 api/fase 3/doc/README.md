# Documentación de la fase 3

Esta documentación describe el alcance aprobado y las decisiones iniciales del aplicativo. No es el informe académico final ni certifica funcionalidades implementadas.

**Actualización de alcance:** el [plan de jornadas y datos](09_PLAN_JORNADAS_DATOS.md) recoge acuerdos posteriores y prevalece sobre las propuestas anteriores cuando difieran. Las funcionalidades nuevas siguen pendientes hasta implementarse y probarse.

| Documento | Contenido |
|---|---|
| [01 — Alcance y requisitos](01_ALCANCE_REQUISITOS.md) | Ocho requisitos, permisos y criterios de aceptación |
| [02 — Arquitectura](02_ARQUITECTURA.md) | Componentes, persistencia y proveedores de distancia |
| [03 — Datos y validación](03_DATOS_VALIDACION.md) | Importaciones, esquema y versiones de datasets |
| [04 — Ciclo de IA](04_CICLO_IA.md) | Particiones, entrenamiento, evaluación y publicación |
| [05 — API](05_API.md) | Contratos propuestos, roles y errores |
| [06 — Interfaz y mapa](06_INTERFAZ_MAPA.md) | Pantallas, interacción territorial y límites del mapa |
| [07 — Plan de implementación](07_PLAN_IMPLEMENTACION.md) | Bloques de entrega, dependencias y riesgos |
| [08 — Pruebas y ejecución](08_PRUEBAS_EJECUCION.md) | Verificación funcional, seguridad y reproducibilidad |
| [09 — Jornadas, territorio y datos de IA](09_PLAN_JORNADAS_DATOS.md) | Catálogo nacional, bases, jornadas multibase, distancias, plantillas y evaluación |
| [10 — Auditoría geográfica](10_AUDITORIA_GEOGRAFICA.md) | Fuentes, geometrías y validación territorial |
| [11 — Auditoría de etiqueta](11_AUDITORIA_ETIQUETA.md) | Cálculo histórico y adaptación operativa anual |
| [12 — Revisión rápida](12_REVISION_RAPIDA.md) | Reparaciones de consultas y pruebas de interacción |
| [13 — Protocolo temporal propuesto](13_PROTOCOLO_EVALUACION_TEMPORAL.md) | Contaminación detectada, insumos necesarios y evaluación con referencias congeladas |

## Reglas de mantenimiento

1. Diferenciar siempre una propuesta de una función implementada y probada.
2. Registrar aquí los cambios de alcance y sus consecuencias.
3. Actualizar contratos y criterios de aceptación junto con el código que los implementa.
4. No incorporar credenciales, contraseñas ni datasets completos en los documentos.
5. Mantener intactos los informes y resultados históricos de las fases 1 y 2.

## Decisiones pendientes

- Fecha de entrega y capacidad disponible del equipo.
- Fuente, edición, licencia y descarga exacta de las geometrías oficiales.
- Condiciones vigentes y disponibilidad del servicio de mapa base.
- Versiones de dependencias verificadas en el entorno de implementación.
- Nombres definitivos del producto y sus elementos visuales.

Ninguno de estos puntos autoriza a ampliar el alcance automáticamente.
