# Mandato 2.0

- [x] Fase 1: campaña de duración variable, acciones con decisiones, debates en 3 bloques, objetivos semanales, escaños en disputa, movimientos rivales.
- [ ] Fase 2: mundo político con consecuencias persistentes y rivales con personalidad (pendiente de tu visto bueno).
- [x] Fase 3: Parlamento y Gobierno (ciclo mensual, leyes con enmiendas, disciplina, presupuestos, ministros, socios, oposición y censura), probada en pruebas y en el móvil.
- [ ] Fase 4: partido y finanzas.
- [ ] Fase 5: progresión e historial.

## Rediseño visual
- [x] Centro de mando, sistema compartido, inicio y navegación.
- [x] Gobierno, Congreso, gabinete, grupos y votaciones; comprobación móvil/escritorio.
- [x] Mapa geográfico real e interactivo de España: 52 unidades, recuadros, datos de campaña/resultados, selección táctil, leyenda, estados vacíos/empate; 55 pruebas y recorrido móvil/escritorio verificados.
- [x] Escrutinio/resultados, pactos e investidura: mapa y hemiciclo conectados, archivo provincial, acuerdos/contraofertas, previsiones y actas, nombramiento; 55 pruebas, tipos y compilación automática OK; recorridos reales en móvil/escritorio.
- [x] Campaña y acciones electorales: calendario e hitos, variación entre sondeos, recursos, objetivos, configuración comparada, confirmación, consecuencias y debate por bloques.
- [ ] Siguiente tanda visual: composición específica de la pantalla de partido (conserva funciones y hereda tokens).

### Validación del rediseño de campaña y acciones
- Archivos: `Campaign.tsx`, `Game.tsx` y `styles.css`; no se modificaron motor, reglas, costes, datos, tipos de estado, persistencia ni migraciones.
- Centro de campaña: calendario con semanas y debates, recursos y bonificaciones, apoyo y variación entre los dos últimos sondeos, proyección, objetivos, actividad rival, noticias y decisiones bloqueantes.
- Acciones: índice con usos semanales, opciones comparables de tamaño/canal/tono/colectivo/preparación, destino, riesgo, saturación, coste y recursos restantes; flujo preparar → confirmar → resultado con cambios reales. Las acciones territoriales rápidas del mapa también requieren confirmación.
- Debate: presentación propia de tres bloques, rival y estrategia, preparación, opciones por bloque, puntuación e informe final con apoyo y popularidad del estado guardado.
- Preview local real en móvil 390×844 y escritorio 1440×1000: campaña de crisis de tres semanas hasta escrutinio; mitin mediano y pequeño, publicidad en radio, entrevista prudente, acto sectorial, redes, visita desde el mapa, propuesta, preparación, recaudación y alianza. Costes y energía comprobados exactamente contra `mandato:partida`; saturación de radio visible; evento resuelto; debate de tres intervenciones y resultado; recarga mediante «Continuar partida guardada» conservó semana, fondos, energía, sondeos y noticias.
- Capturas inspeccionadas: centro semanal, configuración, confirmación, resultado, acción de mapa, acciones en escritorio, debate y consecuencias, escrutinio móvil/escritorio. Sin errores de navegador ni desbordamiento horizontal en los recorridos.
- Pruebas: 55 pruebas aprobadas, typecheck y compilación automática OK. Limitación: no se recorrieron todas las combinaciones de canales, tonos, tamaños y colectivos; sus controles usan las mismas funciones existentes y las reglas siguen cubiertas por las pruebas del motor. La pantalla de partido queda para la siguiente tanda.
- Proyecto sin publicar; no se ejecutó ninguna acción de publicación, audiencia o visibilidad.

### Mapa electoral geográfico — criterios implementados
- Vector interactivo con silueta y límites reales de las 50 provincias; Baleares, Canarias, Ceuta y Melilla en recuadros geográficos legibles cuando sea necesario, sin deformar la península. No sustituir por esquema, gráfico abstracto ni imagen estática.
- Colorear cada circunscripción por el partido con más votos en resultados, o líder de intención de voto en campaña; respetar los colores de la partida y actualizar al cambiar partida/escenario.
- Distinguir explícitamente campaña/intención de voto y escrutinio/resultados finales; no presentar estimaciones como resultados.
- Toque/clic abre nombre, partido/color, votos o porcentaje y escaños según los datos disponibles; usable en móvil sin hover, con leyenda de partidos y etiquetas/tooltips sin saturación.
- Geometrías abiertas con licencia compatible: documentar fuente, licencia y atribución; verificar encuadre, escala, divisiones y correspondencia con las circunscripciones existentes.
- Solo visualizar datos existentes: no inventar ni recalcular votos, cambiar reglas, circunscripciones, resultados o guardados.
- Antes de darlo por terminado: pruebas existentes, comprobaciones automáticas, recorrido campaña/resultados, cambio de partida/escenario y revisión móvil/escritorio de legibilidad, interacción y rendimiento.
- Mantener el proyecto sin publicar y sin cambios de visibilidad.

### Validación de la entrega electoral
- Archivos: `Results.tsx`, `Negotiation.tsx`, `ElectoralPresentation.tsx`, `Hemicycle.tsx`, `Game.tsx` y `styles.css`; sin modificaciones del motor, tipos de estado, datos o migraciones.
- Preview local: campaña móvil de 3 semanas hasta resultados, dos votaciones fallidas, candidatura alternativa y oposición; campaña simulada de 12 semanas con 152 escaños propios, pacto real y Gobierno con 178 síes; campaña personalizada simulada de 16 semanas con mayoría absoluta de 180 y Gobierno en solitario. Los resultados simulados se generaron con las funciones actuales y acciones legales, no cambiando votos/escaños.
- Contraste de datos: 52 colores provinciales coinciden con votos, 350 puntos del hemiciclo coinciden con escaños por partido, tabla nacional y actas coinciden con el guardado. Buscador, selección provincial, contraoferta real aceptada, retirada de acuerdo y recarga comprobados.
- Guardado antiguo v3→v4 sin desglose: conserva partida, muestra ausencia territorial y 52 provincias sin color inventado.
- Capturas inspeccionadas: resultados y consultas móvil/escritorio, mapa e insets móvil, contraoferta, pacto cerrado, nombramiento móvil/escritorio; sin errores de navegador ni desbordamiento horizontal de página en los recorridos.
- Límites: el motor no tiene recuento gradual/provisional; se muestra finalización sin inventar porcentajes de avance. Confianza y ultimátums se mantienen en legislatura, donde existen, sin inventarlos en consultas. Repetición electoral por bloqueo total y Valdoria no se recorrieron visualmente en esta entrega; las reglas conservan las pruebas existentes. Acciones y partido quedan para la siguiente tanda visual.
- Proyecto sin publicar; no se ejecutó ninguna acción de publicación, audiencia o visibilidad.

## Opinión pública y encuestas
- [x] Motor de sondeos simulados con semilla (`polls.ts`): intención ponderada por votantes, estimación con indecisos/participación/error muestral, escaños con el reparto territorial, ficha técnica y variación; sección de sondeos en el centro de mando; 9 pruebas nuevas.
- [ ] Pendiente: la tarjeta «Situación electoral» sigue mostrando el seguimiento interno en vivo (apoyo real), no la última encuesta publicada.