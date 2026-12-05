# Sistemas electorales implementados

## Congreso de los Diputados

El módulo `src/lib/game/electoral-systems.ts` implementa el reparto por circunscripción provincial mediante D'Hondt y el umbral del 3% de votos válidos (incluidos los votos en blanco). Para Ceuta y Melilla se contempla la elección uninominal por mayoría simple.

Los votos CERA (españoles residentes permanentemente en el extranjero inscritos en el Censo de Electores Residentes-Ausentes) se incorporan a la provincia española en la que figura inscrito cada elector. Se suman a los votos de residentes en España de la candidatura correspondiente **antes** de calcular el umbral y repartir escaños. El resultado conserva un desglose informativo entre voto residente y voto CERA, sin crear una circunscripción exterior separada.

La función recibe votos de candidaturas, votos CERA por candidatura y votos en blanco; los votos nulos quedan fuera del total válido. Devuelve votos agregados, desglose CERA/residente, porcentaje sobre votos válidos, umbral y escaños.

## Alcance legal del voto exterior

Según la LOREG y la información oficial del Ministerio del Interior, los electores CERA pueden votar en elecciones al Congreso, Senado, parlamentos autonómicos y Parlamento Europeo (si eligen España). No participan en elecciones municipales. Los españoles que están temporalmente en el extranjero y siguen inscritos como residentes en España tienen un procedimiento distinto y pueden votar en municipales.

En las elecciones autonómicas, el voto CERA debe asignarse según la circunscripción que establezca la ley electoral de la comunidad; no se debe asumir que todas usan la provincia. Para el Senado se computa el voto exterior dentro de la circunscripción correspondiente y con su sistema de voto a candidatos, separado del reparto del Congreso. Estos motores se implementarán por separado.

## Límites deliberados

Este reparto **no** se reutiliza para el Senado, las elecciones municipales ni las autonómicas. El Senado funciona mediante voto limitado a candidatos individuales. Las municipales tienen reglas de asignación de concejales y elección de alcaldía propias. Los sistemas autonómicos dependen de la normativa electoral de cada comunidad, incluidos umbrales y circunscripciones.

No se deben producir resultados electorales a partir de porcentajes ficticios ni presentar una distribución genérica como si fuese oficial. Cada motor debe recibir votos por candidatura y circunscripción, con datos de convocatoria y reglas identificadas.
