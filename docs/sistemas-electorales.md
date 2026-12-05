# Sistemas electorales implementados

## Congreso de los Diputados

El módulo `src/lib/game/electoral-systems.ts` implementa el reparto por circunscripción provincial mediante D'Hondt y el umbral del 3% de votos válidos (incluidos los votos en blanco). Para Ceuta y Melilla se contempla la elección uninominal por mayoría simple.

La función recibe votos de candidaturas y votos en blanco; los votos nulos no forman parte del total válido. Devuelve votos, porcentaje sobre votos válidos, umbral y escaños de cada candidatura.

## Límites deliberados

Este reparto **no** se reutiliza para el Senado, las elecciones municipales ni las autonómicas. El Senado funciona mediante voto limitado a candidatos individuales. Las municipales tienen reglas de asignación de concejales y elección de alcaldía propias. Los sistemas autonómicos dependen de la normativa electoral de cada comunidad, incluidos umbrales y circunscripciones.

No se deben producir resultados electorales a partir de porcentajes ficticios ni presentar una distribución genérica como si fuese oficial. Cada motor debe recibir votos por candidatura y circunscripción, con datos de convocatoria y reglas identificadas.
