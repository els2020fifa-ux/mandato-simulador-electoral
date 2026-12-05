# Historial electoral del Senado

## Alcance

La primera serie histórica integrada cubre las 16 elecciones generales al Senado entre 1977 y 2023. Utiliza dos distribuciones oficiales del Ministerio del Interior:

1. `Elecciones-Senado.xlsx`: participación, votos agregados por candidatura y escaños por provincia.
2. `Elecciones-Senado-cargos-electos.xlsx`: personas elegidas, candidatura, siglas, provincia/circunscripción y votos personales de cada senador electo.

Ambas distribuciones indican licencia CC BY 4.0 y última actualización 2024-01-01.

## Límites importantes de los datos

- El Senado utiliza listas abiertas: el elector puede marcar varios candidatos. Por tanto, los votos agregados de candidaturas son sumas de votos personales y pueden superar el número de votantes. No se calcula un porcentaje sobre votos válidos a partir de ese total.
- El fichero de cargos electos contiene el voto personal de los candidatos que resultaron elegidos. No proporciona el desglose individual completo de todos los candidatos no electos. La interfaz no debe presentar a los elegidos como si fueran la papeleta completa.
- El fichero de resultados agrega los votos por candidatura a nivel provincial. En las provincias insulares no se puede repartir ese agregado entre cada isla con esta distribución. El fichero de cargos electos sí identifica la circunscripción insular de las personas elegidas.
- Los datos de designación autonómica no se mezclan con los senadores elegidos directamente en las elecciones generales.

## Circunscripciones históricas y reforma de 2026

Las circunscripciones deben depender de la fecha de la elección. La serie histórica hasta 2023 mantiene Ibiza y Formentera en la circunscripción conjunta `Eivissa-Formentera`.

La reforma del artículo 69.3 de la Constitución, publicada en mayo de 2026, reconoce una circunscripción propia a Formentera. La Ley Orgánica 2/2026 adapta la LOREG y entra en vigor el 3 de julio de 2026. Para las siguientes elecciones al Senado, Ibiza y Formentera se tratan como circunscripciones separadas. El catálogo territorial actual de Mandato contiene 60 circunscripciones del Senado; no se aplica retrospectivamente a la serie histórica.

Fuentes normativas:
- Reforma constitucional: https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-10881
- Ley Orgánica 2/2026: https://boe.es/buscar/doc.php?id=BOE-A-2026-14329
- Congreso: https://www.congreso.es/en/notas-de-prensa?_notasprensa_mvcPath=detalle&_notasprensa_notaId=51593&p_p_id=notasprensa&p_p_lifecycle=0&p_p_mode=view&p_p_state=normal

## Ingesta y validaciones

El workflow descarga los dos XLSX, verifica sus SHA-256 fijados y ejecuta `scripts/build-senate-history.py`. El XLSX original no se versiona; el JSON procesado se guarda en `public/data/senado-historico.json`.

El proceso valida:
- 16 fechas de elecciones generales esperadas.
- 52 columnas provinciales en el fichero de resultados.
- Presencia de métricas de censo, votantes, votos válidos, nulos, blancos y papeletas con votos a candidaturas.
- Existencia de datos de cargos electos para cada convocatoria.
- Reconciliación entre el total de escaños agregados por candidatura y el número de filas de senadores electos.

En la distribución consultada, los dos totales de escaños coinciden en las 16 convocatorias. El fichero registra 207 cargos electos en 1977 y 2023, y 208 en las otras convocatorias. En 2023 se registran 59 circunscripciones históricas. Estas cantidades se conservan tal como figuran en la fuente; no se sustituyen por un total teórico.

## Interfaz

La ruta `/historial-senado` permite:
- Elegir una de las 16 convocatorias.
- Filtrar por provincia y circunscripción para consultar a los senadores elegidos.
- Consultar los votos agregados por candidatura y sus escaños.
- Ver los votos personales de los senadores elegidos.
- Seguir la evolución histórica de votos agregados y escaños por formación.

La página advierte que los votos agregados por candidatura no son papeletas ni porcentajes y que los votos personales disponibles corresponden solo a cargos electos.

## Próximas ampliaciones

1. Integrar datos oficiales de candidatos no electos si existe una distribución completa con votos individuales.
2. Añadir la composición de designación autonómica, separada de los resultados de elección directa.
3. Incorporar resultados de 2026 cuando el escrutinio definitivo y las fuentes oficiales estén disponibles.
4. Vincular el histórico de senadores a las fichas de partidos, grupos parlamentarios y cambios de adscripción.
