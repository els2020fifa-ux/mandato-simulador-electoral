# Datos territoriales y partidos de Mandato

## Qué contiene el catálogo

- 17 comunidades autónomas.
- 50 provincias, vinculadas a su comunidad autónoma.
- Ceuta y Melilla como ciudades autónomas.
- 52 circunscripciones de referencia para configurar una partida de elecciones generales.
- 52 capitales provinciales/ciudades autónomas como selección municipal inicial.
- Un catálogo inicial de formaciones políticas estatales y territoriales.

Los datos territoriales describen nombres y relaciones administrativas. No asignan población, participación, escaños ni resultados.

## Límites deliberados

### Elecciones generales

El catálogo identifica las 50 provincias y las dos ciudades autónomas como distritos. Todavía no contiene la asignación legal de escaños de cada convocatoria ni calcula el reparto. La futura implementación deberá aplicar las reglas del Congreso por circunscripción provincial y modelar el Senado por separado.

### Elecciones autonómicas

Las comunidades están identificadas, pero no se han incorporado las reglas electorales específicas de cada parlamento autonómico: circunscripciones, umbrales, magnitud de distrito y fórmula de reparto deberán verificarse por comunidad.

### Elecciones municipales

La pantalla ofrece inicialmente capitales provinciales y ciudades autónomas para probar la configuración. No es el censo completo de municipios de España. Antes de presentar el modo municipal como completo habrá que incorporar el catálogo municipal y las reglas aplicables según población y régimen local.

### Formaciones políticas

El catálogo es una lista inicial de entidades políticas, no un registro exhaustivo ni una fotografía parlamentaria de una fecha concreta. No asigna automáticamente ideología, programa, liderazgo, financiación, votos ni escaños. Los colores son referencias de interfaz.

## Separación respecto al motor actual

El escenario `espana` que existe en `data.ts` es un mapa simplificado de 17 regiones con 350 escaños ficticios para pruebas del motor. No debe utilizarse como cálculo oficial de elecciones generales. El catálogo nuevo mantiene separada la geografía administrativa de las reglas electorales simuladas.

## Siguientes trabajos de datos

1. Cargar municipios y población desde fuentes oficiales con fecha de referencia.
2. Modelar distritos y asignación de escaños por convocatoria.
3. Definir reglas autonómicas individualmente.
4. Incorporar perfiles de partido fechados y editables.
5. Añadir fuentes, fecha de actualización y pruebas de integridad a cada conjunto de datos.
