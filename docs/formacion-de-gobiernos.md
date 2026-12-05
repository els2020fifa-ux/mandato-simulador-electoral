# Formación de gobiernos

El módulo `src/lib/game/government.ts` permite crear una propuesta de gobierno, registrar los grupos que la apoyan, definir una composición de gabinete y someterla a investidura.

## Flujo

1. Se crea una propuesta con candidato/a a la presidencia, territorio, cámara, grupos de apoyo y carteras.
2. Se valida que los grupos existan y que las carteras e integrantes no estén duplicados.
3. Se registran votos por grupo parlamentario.
4. La propuesta solo pasa a `invested` si la votación supera las reglas del motor parlamentario.
5. Si falla la primera votación, permanece en negociación. Si falla la segunda, queda rechazada.

Los escaños de los grupos que forman el acuerdo se calculan como dato orientativo; no sustituyen los votos reales de investidura. Los partidos pueden apoyar sin entrar en el gabinete, y la composición del gabinete se introduce expresamente.

## Alcance

El flujo actual está preparado para la investidura ordinaria del Congreso. La formación de gobiernos autonómicos y municipales requerirá reglas específicas por estatuto, ley electoral y régimen local. No se asignan ministerios automáticamente ni se inventan pactos por afinidad ideológica.
