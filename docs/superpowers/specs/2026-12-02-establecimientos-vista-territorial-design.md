# Establecimientos de salud en Vista territorial

## Objetivo

Mostrar en el mapa los establecimientos encontrados en OpenStreetMap para el departamento seleccionado, distinguiéndolos de las bases operativas ya registradas. La información puede ser incompleta o estar desactualizada y no demuestra habilitación sanitaria.

## Consulta y caché

Al mostrar la capa, consultar el backend para el departamento seleccionado. El backend reutiliza la copia local cuando tenga menos de 24 horas; si no existe o venció, consulta Overpass. Una acción explícita permite solicitar una actualización sin usar la copia vigente. Si la consulta remota falla se conserva la última copia disponible con su fecha y un aviso; si no existe, se comunica el error sin bloquear el mapa. La fecha y el estado de la copia deben distinguir los datos recientes de una copia vencida.

La capa refleja únicamente las categorías y el límite disponibles en la integración existente; si la respuesta puede estar truncada, debe indicarse. No se afirma que represente todos los establecimientos existentes.

## Mapa y deduplicación

Las bases registradas conservan su icono azul. Los establecimientos de OpenStreetMap se muestran con un icono diferente, leyenda y opción para ocultarlos. Cada marcador ofrece nombre, tipo, fuente y aviso de que no es una base registrada ni una ubicación validada.

Para bases guardadas con referencia `OpenStreetMap tipo/id`, se omite el marcador del mismo elemento y se conserva la base azul. No se deduplica por proximidad ni nombre: una base manual puede coincidir sin identificador verificable. Se mantienen la selección municipal, las bases y los puntos existentes.

## Robustez y pruebas

Ignorar respuestas de departamentos anteriores tras cambios rápidos de selección; retirar marcadores y escuchas al cambiar o desmontar la vista. Representar sin interpretar como HTML los nombres externos. Mostrar carga, lista vacía, error, copia vencida y posible truncamiento sin ocultar el resto de la interfaz.

Probar caché vigente, vencida, actualización forzada y falla con y sin copia; verificar permisos y departamento. Probar deduplicación exacta, cambio de departamento, visibilidad de capa, leyenda e interacción con marcadores. Compilar el frontend y realizar una revisión en navegador sin registrar bases ni modificar datos del usuario.
