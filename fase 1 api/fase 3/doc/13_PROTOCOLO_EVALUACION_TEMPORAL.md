# Protocolo propuesto de evaluación temporal

## Estado y problema confirmado

**Propuesta metodológica; no implementada ni validada.** El entrenamiento vigente sigue siendo exploratorio y agrupado por municipio. Esta revisión no genera métricas nuevas.

Tres puntos requieren reparación antes de afirmar que existe una prueba temporal independiente:

1. `fase 1/src/build_tabla_modelo.py`: bandas de población del último año, referencias anuales y umbral global calculados antes de partir los datos.
2. `fase 3/backend/app/main.py`, `annual_labels` y `create_version`: las etiquetas operativas se calculan con toda la cohorte anual antes de la partición.
3. `fase 1/src/etl_02_rips_diagnostico.py`: perfiles de diagnóstico agregados para 2017–2021, incorporados después por municipio a todos los años. Los valores de años anteriores pueden incluir información posterior. REPS y contexto étnico se unen también sin clave anual; hay que comprobar su fecha real de disponibilidad.

Cambiar solamente `train_test_split` por un corte de años no corrige esos problemas. Tampoco permite separar retrospectivamente un perfil agregado en sus observaciones anuales.

## Objetivo que evaluaría este protocolo

Predecir prioridad relativa del año **t** usando información disponible antes del comienzo de **t**. Las consultas observadas en **t** se utilizarían solo después, para construir la etiqueta de evaluación.

Es una adaptación con referencia congelada, distinta de la prioridad histórica relativa a la cohorte contemporánea. Debe compararse y documentarse como una nueva definición del objetivo.

## Datos que se necesitan

- Insumos por municipio y año, con fuente, fecha de referencia y fecha de disponibilidad/publicación.
- Consultas observadas separadas de ausencias: no convertir ausencia de RIPS en cero observado.
- Perfiles de diagnóstico anuales o una ventana histórica que termine antes de la fecha de predicción.
- Ediciones de REPS, contexto étnico y NBI disponibles en esa fecha; excluir del experimento las variables cuya disponibilidad no pueda demostrarse.
- Población y predictores calculados con la edición disponible en el momento de predicción, evitando incorporar revisiones futuras.
- Una observación por municipio-año y trazabilidad de exclusiones; separar los registros sintéticos de los reales.

**Bloqueo actual:** el CSV de modelado contiene perfiles agregados sin desglose anual y no acredita la fecha de publicación de cada predictor. Se necesita recuperar los insumos temporales o definir una variante con menos predictores y un contrato de inferencia propio. No es válido inventar fechas de disponibilidad.

## Particiones fijadas antes de calcular referencias

1. Elegir y guardar años de entrenamiento, un año posterior de validación y otro posterior de prueba, sujetos a disponibilidad real de insumos. Para el histórico 2017–2021, 2017–2019 / 2020 / 2021 sería un ejemplo, no una ejecución aprobada ni una prueba nueva si ya se consultaron sus resultados.
2. Separar filas por tiempo **antes** de ajustar bandas, referencias, imputación o umbrales.
3. Permitir municipios repetidos entre años cuando el objetivo sea predecir años nuevos en territorios conocidos. Para generalización a municipios nuevos, ejecutar otro experimento con grupos municipales disjuntos; no confundir ambos objetivos.
4. Reservar un periodo futuro no utilizado para una prueba confirmatoria si los años históricos ya influyeron en decisiones de modelado.

## Etiquetado propuesto: `referencia_congelada_v1`

Parámetros propuestos que deben justificarse con especialistas antes de su adopción:

1. Ajustar los cuatro cortes de población con el último año de entrenamiento, una fila por municipio, y congelarlos. Aplicar los mismos cortes a validación y prueba; documentar asignación de empates y rangos extremos. Si los cortes colapsan, no fabricar cinco bandas.
2. Usar únicamente las filas observadas de entrenamiento con población positiva y consultas válidas. Mantener cero observado como cero y ausencia como ausencia.
3. Congelar el percentil 99 de tasas de entrenamiento y las medianas por banda de las tasas limitadas. Como criterio inicial de cobertura, exigir al menos 30 municipios distintos por banda; comprobar además representatividad territorial.
4. Si una banda no tiene cobertura suficiente o su mediana no es positiva, declarar referencia insuficiente. No completar medianas con datos de prueba.
5. Calcular brecha `max(0, 1 - tasa_limitada / mediana_banda)` y hub `tasa_original / mediana_banda >= 3` con esas referencias. Congelar el percentil 2/3 de brecha de entrenamiento entre no hubs, con una regla de redondeo versionada.
6. Aplicar los parámetros congelados a los resultados observados de validación y prueba. Sus consultas determinan sus propias etiquetas, pero no ajustan ninguna referencia.
7. Informar cuántos registros quedan fuera por falta de información, referencia o condición de hub. No presentar métricas sobre la subpoblación elegible como si cubrieran todos los municipios.

Esta referencia ya no equivale a un percentil contemporáneo anual. Debe analizarse su estabilidad ante cambios de cobertura sanitaria y de distribución poblacional.

## Entrenamiento, selección y despliegue

- Recalcular `banda_pob` con los cortes congelados dentro del pipeline tanto al entrenar como al predecir. No aceptar simultáneamente bandas históricas/manuales con otra definición.
- Versionar el esquema de predictores; no publicar un modelo temporal reducido usando sin cambios el contrato actual de 27 campos.
- Ajustar imputación y cualquier transformación solo en entrenamiento.
- Comparar el candidato y un baseline usando validación; congelar selección y umbral de clasificación antes de consultar prueba.
- Evaluar una sola vez el candidato seleccionado sobre la prueba reservada. Comparar con el publicado únicamente si ambos admiten los mismos insumos disponibles y su entrenamiento no incluye esa prueba.
- Informar precisión, recall, F1, PR-AUC, ROC-AUC, matriz, cobertura y prevalencia, además de intervalos obtenidos remuestreando municipios. Registrar métricas no calculables si falta una clase.
- No reutilizar la prueba para elegir cambios y conservar la denominación de prueba independiente.

## Artefactos y pruebas de aceptación

Guardar manifiesto de fuentes/fechas y hashes, claves de cada partición, exclusiones, esquema, cortes, percentil 99, medianas, umbral de etiqueta, parámetros de imputación, semilla y huella del modelo.

Pruebas necesarias antes de habilitar este modo:

1. Modificar filas de prueba no cambia referencias, etiquetas de entrenamiento ni parámetros del modelo.
2. Modificar validación no cambia referencias ni entrenamiento de candidatos; solo puede cambiar su selección.
3. Todas las fechas de disponibilidad de predictores son anteriores a la fecha de predicción.
4. No existen cruces de municipio-año entre particiones y el orden temporal es estricto.
5. Ausencias, ceros, bandas insuficientes, medianas cero y empates tienen resultados explícitos.
6. Recargar el artefacto reproduce bandas, etiquetas y predicciones con la misma versión.
7. El modelo solo se integra en la aplicación después de adaptar y probar su contrato de inferencia.

## Próxima ejecución necesaria

Reconstruir una tabla temporal con fuentes verificables y decidir la cobertura de predictores. Después implementar y probar el pipeline anterior como un modo nuevo de evaluación. Hasta entonces, el entrenamiento disponible sigue siendo una evaluación exploratoria por municipio.
