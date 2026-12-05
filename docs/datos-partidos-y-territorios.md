# Datos territoriales y partidos de Mandato

## Catálogo territorial

- 17 comunidades autónomas.
- 50 provincias, vinculadas a su comunidad autónoma.
- Ceuta y Melilla como ciudades autónomas.
- 52 circunscripciones de referencia para configurar una partida de elecciones generales.
- 52 capitales provinciales/ciudades autónomas como selección municipal inicial.

Los datos territoriales describen nombres y relaciones administrativas. No asignan población, participación, escaños ni resultados.

## Fotografía electoral: Generales del 29 de noviembre de 2026

La pantalla **Nueva partida** utiliza ahora un catálogo específico cuando se elige «Generales» y el año de inicio 2026. No reutiliza la lista genérica anterior como si fuera la papeleta del 29N.

### Fuente oficial y base de datos

La referencia jurídica es la proclamación de candidaturas publicada en el BOE el 3 de noviembre de 2026:

- BOE-A-2026-23103 — candidaturas proclamadas para Congreso y Senado.
- BOE-A-2026-23383 — corrección publicada el 7 de noviembre de 2026.
- BOE-A-2026-24503 — corrección publicada el 21 de noviembre de 2026.

Para estructurar las denominaciones y los recuentos se utiliza la base de datos **Candidaturas proclamadas a las Cortes Generales (29N 2026)**, de Samuel Mayordomo Hernández, publicada el 12 de noviembre de 2026 bajo licencia CC BY 4.0:

https://politicacomparada.org/es/datos/candidaturas-29n-2026/

La base deriva del BOE y contiene 65 formaciones normalizadas, 15 marcadas como coalición, y 920 candidaturas entre Congreso y Senado. Su ficha contabiliza 888 listas proclamadas y 32 no proclamadas. Un directorio complementario basado en las denominaciones del BOE informa de 122 denominaciones distintas y 895 listas proclamadas; esas 122 denominaciones no equivalen a 122 partidos diferentes, porque varias son variantes territoriales o etiquetas de coaliciones. Sin embargo, EFE informó el 3 de noviembre de 895 candidaturas proclamadas (534 al Congreso y 361 al Senado), además de 32 no proclamadas. Existe, por tanto, una discrepancia de recuento entre la base normalizada y el resumen informativo de la publicación oficial. Mandato no utiliza esos totales como si estuvieran reconciliados: incorpora 59 opciones normalizadas con presencia en al menos una cámara, conserva algunas denominaciones oficiales de papeleta como alias y documenta expresamente que la disponibilidad por circunscripción sigue pendiente de validación directa contra el BOE. Para clasificar la naturaleza de la candidatura, Mandato también identifica como coaliciones D21 y Coalición Existe, aunque la tabla normalizada de referencia no las marcara como tales.

Atribución de los datos: Mayordomo Hernández, S. (2026), *Candidaturas proclamadas a las Cortes Generales, 29N 2026* [base de datos], politicacomparada.org, CC BY 4.0. Directorio de denominaciones: https://votoclaroelecciones.es/elecciones-2026/candidaturas?vista=directorio. Fuente jurídica: BOE-A-2026-23103 y correcciones citadas arriba.

### Cómo se representan las candidaturas

- Una coalición que aparece como candidatura electoral se muestra como una opción propia. No se crean papeletas individuales para cada organización integrante.
- Movimiento Sumar, Izquierda Unida y Más Madrid no aparecen como papeletas independientes del Congreso cuando concurrieron integrados en Frente Amplio. Las organizaciones integrantes se conservan como metadatos cuando la fuente las identifica.
- Las candidaturas de Senado se incluyen aunque no presentasen lista al Congreso. En el selector aparecen con sus cifras separadas para cada cámara.
- Los nombres y siglas se muestran con la denominación canónica de la tabla normalizada. La normalización agrupa variantes que aparecen en los BOE provinciales y es una capa interpretativa del dataset, no una identidad jurídica universal entre organizaciones.
- Los campos «C» y «S» indican número de listas proclamadas registradas para Congreso y Senado, respectivamente. No son votos, porcentajes ni escaños.

### Matriz por circunscripción y cámara

La pantalla Nueva partida carga ahora las tablas CSV de candidaturas y partidos de la base publicada bajo CC BY 4.0, filtra las filas proclamadas y enlaza cada lista con su formación normalizada. La matriz conserva:

- Identificador de la candidatura y de la formación de origen.
- Cámara (Congreso o Senado).
- Circunscripción de la lista.
- Denominación y siglas tal como aparecen en la papeleta.
- Orden de publicación de la candidatura.

El selector de Congreso utiliza las 52 circunscripciones provinciales y de ciudades autónomas. El selector del Senado utiliza 60 circunscripciones: 47 provincias peninsulares, 11 circunscripciones insulares y Ceuta y Melilla. Mallorca, Menorca, Ibiza y Formentera aparecen por separado; también Gran Canaria, Lanzarote, Fuerteventura, Tenerife, La Palma, La Gomera y El Hierro.

La aplicación filtra por circunscripción y cámara, y presenta las denominaciones de papeleta de esa lista, no una oferta nacional genérica. GitHub Actions descarga las dos tablas CSV de la fuente y las versiona en `public/data/`; la aplicación las lee desde su propio dominio para evitar depender de CORS del proveedor. Después de la primera carga, la matriz completa se guarda también en caché en el navegador. Si faltan archivos, la descarga local falla o el formato no coincide, la interfaz informa del error y no sustituye los datos por una lista aproximada.

La fuente de datos se publica como CSV y SQLite en el sitio de Política Comparada. La base describe 920 candidaturas (555 al Congreso y 365 al Senado), de las cuales 888 aparecen marcadas como proclamadas. La normalización de formaciones sigue siendo interpretativa; por eso se conservan tanto el identificador de la formación como la denominación oficial de cada candidatura.

La corrección BOE-A-2026-23383 cambia la candidatura de Congreso de Navarra que figuraba como EH Bildu-ERC para que conste como EH Bildu; la candidatura de Senado se conserva con su propia denominación. La matriz descargada se basa en la publicación BOE-A-2026-23103 y no sustituye la revisión de correcciones posteriores; el dataset de origen advierte expresamente que no incorpora correcciones posteriores de las juntas electorales.

La próxima ampliación de esta fase debe importar la relación exacta entre formación, junta electoral, circunscripción y cámara, respetando las dos correcciones del BOE. Esto permitirá que el selector filtre la oferta provincial y no únicamente la oferta nacional.

## Catálogos para otros modos y años

`PARTY_CATALOG` se conserva como repertorio provisional de referencia para partidas municipales, autonómicas y escenarios de otros años que todavía no tienen una fotografía electoral propia. No es una lista oficial de candidaturas y no debe reutilizarse como papeleta del 29N de 2026.

Para incorporar otra convocatoria habrá que crear su propio snapshot fechado, con nombres, coaliciones y presencia territorial comprobados en las candidaturas proclamadas.

## Límites electorales y del motor

### Elecciones generales

El catálogo territorial identifica 50 provincias y las dos ciudades autónomas como distritos de referencia. Todavía no contiene la asignación legal de escaños de cada convocatoria ni implementa el reparto. La futura implementación debe aplicar las reglas del Congreso por circunscripción provincial y modelar el Senado por separado.

### Elecciones autonómicas

Las comunidades están identificadas, pero no se han incorporado las reglas electorales específicas de cada parlamento autonómico: circunscripciones, umbrales, magnitud de distrito y fórmula de reparto deben verificarse por comunidad.

### Elecciones municipales

La pantalla ofrece inicialmente capitales provinciales y ciudades autónomas para probar la configuración. No es el censo completo de municipios de España. Antes de presentar el modo municipal como completo habrá que incorporar el catálogo municipal y las reglas aplicables según población y régimen local.

### Separación respecto al motor actual

El escenario `espana` que existe en `data.ts` es un mapa simplificado de 17 regiones con 350 escaños ficticios para pruebas del motor. No debe utilizarse como cálculo oficial de elecciones generales. El catálogo electoral 29N se mantiene separado de esas reglas de simulación simplificadas.
