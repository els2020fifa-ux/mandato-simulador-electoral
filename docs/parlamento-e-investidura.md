# Parlamento e investidura

El módulo `src/lib/game/parliament.ts` convierte una distribución de escaños en una cámara parlamentaria y evalúa votaciones de investidura.

## Funciones

- `summarizeParliament`: total de escaños, mayoría absoluta, grupo mayoritario y combinaciones mínimas de grupos que alcanzan mayoría absoluta.
- `evaluateInvestiture`: contabiliza votos afirmativos, negativos, abstenciones y ausencias por grupo parlamentario.
- Primera votación: requiere mayoría absoluta de miembros de la cámara.
- Segunda votación: requiere más votos afirmativos que negativos. Abstenciones y ausencias no se suman a los votos negativos.

## Límites

Los pactos no se deducen automáticamente de ideologías o etiquetas partidistas. La dirección del juego debe decidir y registrar los apoyos expresamente. La regla de investidura descrita corresponde al Congreso en el procedimiento ordinario de investidura del Gobierno de España; otros parlamentos autonómicos pueden tener reglas propias y deberán parametrizarse según su estatuto y ley electoral.

La composición se calcula a partir de escaños ya asignados por el motor electoral correspondiente. Este módulo no inventa resultados ni convierte porcentajes de popularidad en diputados.
