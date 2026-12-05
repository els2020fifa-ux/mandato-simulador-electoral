# Resultados electorales simulados y Congreso

## Alcance actual

El modo carrera genera una distribución simulada de voto entre la candidatura del jugador y tres candidaturas rivales. En las elecciones generales al Congreso, esa distribución se convierte en votos sintéticos por circunscripción y se aplica el motor electoral del Congreso:

- 52 circunscripciones.
- 350 escaños en total.
- Reparto D'Hondt por circunscripción.
- Umbral del 3% sobre votos válidos, incluidos los votos en blanco (el modelo sintético no genera votos en blanco por ahora).
- Ceuta y Melilla se resuelven como circunscripciones uninominales.

La distribución de escaños por provincia se toma como base de la elección general de 23 de julio de 2023, extraída del archivo histórico del Ministerio del Interior versionado en `public/data/congreso-historico.json`. Es una base de referencia para la simulación, no una proyección demográfica de futuras convocatorias.

## Qué es sintético

Los porcentajes nacionales de voto, la variación territorial, los votos por provincia y la participación son generados por el motor del juego. No son encuestas, predicciones ni datos oficiales. Se aplican pequeñas variaciones territoriales deterministas a los porcentajes nacionales para que cada circunscripción pueda producir un reparto diferente.

El resultado de escaños es matemáticamente coherente con los votos sintéticos y el método indicado, pero no debe interpretarse como una simulación legal completa de una convocatoria real: faltan candidaturas reales por provincia, CERA individualizado, voto en blanco, censo y participación territorial reales.

## Cámaras y otros niveles

- El reparto de Congreso solo se ejecuta en carreras generales configuradas para el Congreso.
- Las carreras al Senado no reutilizan el método del Congreso.
- Las elecciones autonómicas y municipales no reciben artificialmente un reparto de 350 escaños. Necesitan sus respectivos mapas de circunscripciones, tamaños de cámara y fórmulas.
- El motor parlamentario puede calcular mayorías e investiduras una vez que la composición de la cámara se conecte a una negociación explícita.

## Próxima integración

La composición simulada del Congreso se guarda junto al resultado electoral, incluyendo grupos parlamentarios, mayoría absoluta y coaliciones mínimas. El siguiente paso es una interfaz de negociación e investidura que exija votos explícitos por grupo, sin pactos ideológicos automáticos.
