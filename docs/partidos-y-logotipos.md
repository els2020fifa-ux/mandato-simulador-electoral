# Identidad visual y fichas de partidos

Mandato utiliza un registro central de identidades políticas. La interfaz no depende de una lista cerrada de logotipos: cualquier formación del catálogo puede mostrarse con su marca oficial cuando existe una referencia incorporada y, en caso contrario, con un identificador tipográfico basado en sus siglas y color.

## Registro central de logotipos

El registro está en `src/lib/game/party-identity.ts`. Resuelve primero por ID estable del partido y después por siglas normalizadas. Esto permite reutilizar los mismos recursos en el catálogo general y en las candidaturas fechadas de 2026, aunque estas últimas tengan IDs generados a partir de la fuente.

Los recursos actualmente asignados incluyen PP, PSOE, Vox, Sumar, Podemos, ERC, Junts, CUP, EAJ-PNV, EH Bildu, BNG, Coalición Canaria, UPN, Compromís, Más Madrid, Teruel Existe, PRC, Nueva Canarias, Adelante Andalucía, Por Andalucía, MÉS per Mallorca, Partido Aragonés, Unión del Pueblo Leonés, Geroa Bai y PACMA.

Los nombres de archivo de Wikimedia Commons se resuelven mediante `Special:FilePath`. La interfaz tiene una alternativa de siglas si el recurso no existe o no carga. La presencia de una referencia en el registro no sustituye la revisión individual de la ficha y licencia del archivo antes de una distribución pública.

## Cobertura completa sin inventar marcas

El catálogo contiene más formaciones que las que tienen un recurso gráfico asignado. Para no atribuir a un partido un logo ajeno ni inventar uno como si fuera oficial:
- Los partidos con referencia asignada muestran ese recurso.
- Los partidos sin referencia muestran un monograma con sus siglas y color.
- La ficha identifica expresamente cuándo el logotipo oficial está pendiente.
- Se puede ampliar el registro sin modificar los componentes de interfaz.

## Ficha de partido

El componente reutilizable `src/components/party-identity-card.tsx` muestra:
- Nombre, siglas e identidad visual.
- Tipo de organización: partido, coalición o federación.
- Ámbito estatal o territorial.
- Descripción disponible en el catálogo.
- Participación en Congreso y/o Senado en la convocatoria 29N 2026 cuando esos datos constan.

No se inventan resultados históricos. Si no hay datos electorales cargados, la ficha lo indica expresamente. La siguiente fase de datos históricos podrá incorporar elecciones, votos y escaños con sus fuentes.

## Partidos creados por el jugador

El editor permite:
- Generar un emblema combinando color, forma y símbolo.
- Importar PNG, JPG o WebP de hasta 1,5 MB.
- Ajustar el encuadre y el zoom de la imagen importada.
- Guardar el diseño como dato de la configuración local de partida.

Las imágenes importadas se guardan en el almacenamiento local del navegador junto con la configuración; no se suben a un servidor.

## Pruebas

`src/lib/game/party-identity.test.ts` comprueba la resolución por ID y siglas, la alternativa para partidos sin logo y la generación de URLs.
