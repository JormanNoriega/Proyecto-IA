# Paginación y elegibilidad de registros operativos

## Objetivo

Permitir revisar todos los registros operativos en Gestión de datos y seleccionar registros para Laboratorio IA sin el límite de 500 visibles. Aclarar los motivos que impiden incluir registros en una versión, sin cambiar la metodología de etiquetas ni modificar datos existentes.

## Consulta

La API ofrece paginación y filtros en el servidor por municipio o código, año, departamento y estado de elegibilidad cuando corresponda. La respuesta informa elementos, total filtrado, página y tamaño. Los límites del servidor impiden solicitudes ilimitadas. Se mantiene la compatibilidad con las llamadas existentes que necesitan el listado anterior.

Gestión de datos y Laboratorio IA muestran el total de resultados filtrados, el rango visible y controles de página. Al cambiar un filtro se vuelve a la primera página; las respuestas antiguas no deben sustituir resultados de filtros más recientes.

## Selección y elegibilidad

En el laboratorio la selección persiste al cambiar página o filtros. Se muestra siempre el número total seleccionado, incluidos elementos que no están visibles, y se permite limpiar toda la selección. «Seleccionar elegibles de esta página» solo agrega los registros elegibles visibles; no selecciona los de otras páginas. Se respeta el máximo de 2.000 entradas de una versión.

Para cada registro se muestran motivos concretos cuando apliquen: predictores faltantes o inválidos, consultas faltantes o inválidas, cohorte anual insuficiente por banda, clasificación histórica de hub o ambigua y clasificación de hub según la cohorte. Una cohorte inválida por mediana cero u otra condición de cálculo se explica sin calificar el registro como apto. La etiqueta se calcula automáticamente; se elimina la instrucción incorrecta de introducirla manualmente.

La elegibilidad mostrada es orientativa y puede cambiar si cambian los datos. El servidor conserva la validación autoritativa al crear la versión, comprueba las huellas de los registros seleccionados y rechaza cambios o datos no elegibles. La selección entre páginas conserva identificadores y huellas, no solo filas actualmente visibles. Los fallos de consulta y registros eliminados o corregidos se muestran claramente sin confirmar ni modificar datos.

## Verificación

Probar filtros y totales, permisos, límites y paginación con más de 500 registros. Probar cada motivo de inelegibilidad, coherencia con la creación de versiones, selección de solo la página, persistencia al filtrar, límite de 2.000 y conflicto por cambios. Ejecutar compilación del frontend y pruebas del backend; verificar en navegador el flujo sin alterar datos de usuario.
