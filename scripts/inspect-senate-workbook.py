from pathlib import Path
import openpyxl

for filename in ["Elecciones-Senado.xlsx", "Elecciones-Senado-cargos-electos.xlsx"]:
    path = Path("data/raw") / filename
    workbook = openpyxl.load_workbook(path, read_only=True, data_only=True)
    print("FILE", filename, "SHEETS", workbook.sheetnames)
    for sheet in workbook.worksheets:
        print("SHEET", sheet.title, "DIMENSIONS", sheet.max_row, sheet.max_column)
        for row_index, row in enumerate(sheet.iter_rows(values_only=True), start=1):
            values = list(row)
            if row_index <= 5 and any(value is not None for value in values):
                print("HEADER_ROW", row_index, repr(values[:15]))
            if values and str(values[0])[:10] == "2023-07-23":
                description = str(values[3]) if len(values) > 3 else ""
                nonzero = [(i, value) for i, value in enumerate(values[4:-1], start=1) if isinstance(value, (int, float)) and value]
                if description in {"Electores", "Votantes", "Votos válidos", "Votos nulos", "Votos en blanco", "Votos a candidaturas"} or description.startswith(("Votos (", "Escaños (")):
                    print("2023_ROW", description, "nonzero_count", len(nonzero), "sample", nonzero[:8])
            if filename.endswith("cargos-electos.xlsx") and row_index <= 80 and any(value is not None for value in values):
                print("ELECTED_ROW", row_index, repr(values[:15]))
    workbook.close()
