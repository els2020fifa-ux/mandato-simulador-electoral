# Motor de decisiones políticas

El módulo `src/lib/game/policy-engine.ts` contiene un catálogo inicial de medidas y un motor para aprobarlas con coste presupuestario.

## Áreas iniciales

Economía, fiscalidad, sanidad, educación, vivienda, empleo, seguridad, medioambiente y transporte.

Cada política define:
- coste en puntos abstractos de tesorería;
- efectos explícitos sobre economía, tesorería, popularidad y estabilidad;
- duración prevista;
- fecha de aprobación y finalización.

El motor rechaza medidas desconocidas, presupuestos insuficientes, fechas inválidas y duplicados que sigan activos. Los indicadores se mantienen en el rango 0–100.

## Importante: simulación, no previsión

Los efectos son parámetros iniciales de jugabilidad, no estimaciones macroeconómicas ni promesas de impacto real. Más adelante se calibrarán con ciclos temporales, ingresos y gastos recurrentes, deuda, inflación, desempleo y diferencias competenciales entre Estado, comunidades autónomas y ayuntamientos.

La versión inicial no permite aplicar una política estatal a un ayuntamiento ni una competencia autonómica al Gobierno central sin validar antes el ámbito competencial. Las decisiones requieren integración posterior con el gabinete y la interfaz de la partida.
