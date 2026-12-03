# Diseño: lista compacta de bases para jornadas

## Alcance

Mejorar únicamente la sección «Bases y brigadas» del asistente de jornadas, conservando la selección de bases, validación geográfica y cantidad de brigadas sin alterar la API ni el cálculo de planes.

## Diseño aprobado

Presentar las bases en una lista compacta. Cada fila muestra la casilla de selección junto al nombre, con municipio y departamento debajo; el estado de la ubicación aparece claramente identificado. En bases seleccionadas se muestra a la derecha el control de brigadas con su etiqueta. La fila seleccionada utiliza un fondo y borde verdes discretos. Los nombres largos pueden ocupar el espacio disponible sin desbordar.

En pantallas estrechas, las filas se adaptan y el control de brigadas pasa debajo de los datos. La interfaz debe conservar etiquetas accesibles, foco visible y estados deshabilitados para bases no elegibles. El mensaje que advierte que registrar una base no confirma brigadas ni habilitación sanitaria permanece visible.

## Verificación

Comprobar en navegador la lista con y sin selección, nombres largos, cambio de brigadas, bases pendientes y visualización estrecha. Ejecutar la compilación del frontend y no crear ni guardar planes durante la revisión visual.
