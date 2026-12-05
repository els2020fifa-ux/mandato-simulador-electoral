# Historial electoral y gobiernos

## Alcance de la primera entrega

La primera serie histórica integrada es la de elecciones generales al Congreso de los Diputados, desde 1977 hasta 2023: 16 convocatorias y 52 circunscripciones por convocatoria.

No se mezcla con la matriz de candidaturas del 29N de 2026. Esa matriz contiene candidaturas proclamadas, no resultados oficiales de votos y escaños. La serie histórica del Ministerio consultada termina en 2023, por lo que 2026 permanece como un conjunto separado hasta disponer de resultados verificables y una fuente compatible.

## Fuente y licencia

- Publicador: Ministerio del Interior, portal Infoelectoral.
- Distribución: `Elecciones-Congreso.xlsx`.
- URL: https://descargas.interior.gob.es/datasets/resultados_electorales/Elecciones-Congreso.xlsx
- Ficha: https://infoelectoral.interior.gob.es/es/elecciones-celebradas/datos-abiertos/
- Licencia indicada por el portal: CC BY 4.0.
- Atribución: `Origen de los datos: Ministerio del Interior`.

La metodología del Ministerio distingue resultados provisionales y definitivos. La base histórica incorpora resultados definitivos derivados del escrutinio general. También advierte de que la oficialidad corresponde al nivel de desagregación publicado por las Juntas Electorales; el nivel inferior a circunscripción puede contener discrepancias. Mandato utiliza el fichero histórico para los resultados provinciales del Congreso y no presenta datos municipales como resultados oficiales del escrutinio general.

## Ingesta y validaciones

El fichero XLSX se descarga en GitHub Actions y se procesa con `scripts/build-congress-history.py`. El XLSX original no se versiona; el JSON procesado sí se guarda en `public/data/congreso-historico.json`.

El proceso valida:
- Las 16 fechas de elecciones generales previstas.
- 52 circunscripciones provinciales por convocatoria.
- 350 escaños por elección.
- Coherencia básica entre censo, votantes y votos válidos.
- Diferencias entre votos a candidaturas + blancos y votos válidos: se registran en los metadatos y en cada provincia, sin alterar los recuentos originales.

El SHA-256 del XLSX está fijado en el parser para impedir que una descarga distinta cambie los resultados sin revisión deliberada. La ingesta actual registra 11 avisos de conciliación en el fichero de origen; uno de ellos supera los mil votos en la circunscripción de Huelva en 1993 y también afecta al agregado nacional. La interfaz lo advierte. No se corrigen ni se ocultan esas diferencias.

La capa TypeScript está en `src/lib/game/congress-history.ts` y exige un conjunto completo antes de mostrarlo. Los datos se cargan desde el mismo origen de la aplicación.

## Porcentajes y voto exterior

- Porcentaje de candidatura = votos de candidatura / votos válidos × 100.
- Los votos válidos incluyen votos a candidaturas y votos en blanco.
- Los votos nulos no forman parte del denominador.
- El voto CERA ya está incluido en los votos totales de candidatura; no se suma otra vez.

## Identidad de candidaturas

Se conservan nombre y siglas originales de cada candidatura. El campo `partyKey` permite agrupar algunas variantes de siglas expresamente equivalentes para comparar la trayectoria de una formación. No es una identidad oficial publicada por el Ministerio y no debe usarse para fusionar automáticamente coaliciones con sus partidos integrantes.

Si una formación cambia de marca, se divide, se integra en una coalición o presenta candidaturas distintas por territorio, se conserva la denominación de papeleta. Las equivalencias deben ser conservadoras y revisables. Los predecesores y las coaliciones históricas no se fusionan automáticamente: por ejemplo, Alianza Popular se conserva separada del Partido Popular. Para las Generales de 2023, las candidaturas territoriales del PSOE (incluido PSC) se agrupan bajo PSOE. Las candidaturas presentadas dentro de la coalición Sumar se agrupan bajo la clave contextual `coalition:sumar-2023`; no se atribuyen automáticamente al partido Compromís, Comuns u otras organizaciones integrantes. Así, los 31 escaños de esa coalición no se confunden con los resultados individuales de sus miembros.

## Gobiernos y legislaturas

El archivo `src/lib/game/government-history.ts` separa los resultados electorales de la formación del Gobierno. Incluye la legislatura, presidente, partido en el Gobierno, periodos en funciones y cambios de presidente durante la legislatura.

Fuentes institucionales:
- La Moncloa, gobiernos por legislaturas: https://www.lamoncloa.gob.es/gobierno/gobiernosporlegislaturas/Paginas/index.aspx
- La Moncloa, presidentes del Gobierno desde 1978: https://www.lamoncloa.gob.es/presidente/presidentes/Paginas/index.aspx
- Congreso de los Diputados, sesiones de investidura: https://www.congreso.es/es/cem/sesiones-de-investidura

La composición de un Gobierno no se infiere automáticamente del partido más votado. Los apoyos parlamentarios, coaliciones y gobiernos en funciones se muestran como hechos distintos.

## Interfaz

La ruta `/historial` permite:
- Elegir una candidatura o familia de siglas.
- Consultar toda España o una circunscripción provincial.
- Comparar la evolución del porcentaje de voto y los escaños.
- Ver los resultados de cada convocatoria.
- Consultar el Gobierno asociado a cada legislatura y los cambios relevantes.

## Senado

El histórico de la Cámara Alta se desarrolla por separado, con el sistema de listas abiertas, votos personales de senadores electos y las limitaciones de las distribuciones oficiales. Véase [Historial electoral del Senado](./historial-senado.md).

## Próximas ampliaciones

1. Municipales: candidaturas, votos, concejales y alcaldías por municipio.
2. Autonómicas: resultados por comunidad, circunscripción y reglas electorales específicas.
3. Histórico de coaliciones y cambios de marca con una genealogía editorial documentada.
4. Resultados de 2026, solo cuando haya datos de escrutinio final verificables.
