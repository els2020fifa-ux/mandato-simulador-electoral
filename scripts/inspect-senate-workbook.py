from pathlib import Path
import openpyxl

path = Path("data/raw/Elecciones-Senado.xlsx")
workbook = openpyxl.load_workbook(path, read_only=True, data_only=True)
print("SHEETS", workbook.sheetnames)
for sheet in workbook.worksheets:
    print("SHEET", sheet.title, "DIMENSIONS", sheet.max_row, sheet.max_column)
    shown = 0
    for row_index, row in enumerate(sheet.iter_rows(values_only=True), start=1):
        values = [value for value in row]
        if any(value is not None for value in values):
            print("ROW", row_index, repr(values[:12]))
            shown += 1
        if shown >= 28:
            break
workbook.close()
