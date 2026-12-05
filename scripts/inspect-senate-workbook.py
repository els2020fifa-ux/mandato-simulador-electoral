from pathlib import Path
from collections import Counter
import openpyxl

path = Path("data/raw/Elecciones-Senado.xlsx")
workbook = openpyxl.load_workbook(path, read_only=True, data_only=True)
sheet = workbook["Senado"]
rows = list(sheet.iter_rows(values_only=True))
header = rows[3]
print("RESULTS HEADER", repr(header))
dates = Counter(str(row[0])[:10] for row in rows[4:] if row[0] is not None)
print("RESULT DATES", dates)
latest = [row for row in rows[4:] if row[0] is not None and str(row[0])[:10] == "2023-07-23"]
print("2023 SENATE SUMMARY ROWS")
for row in latest:
    desc = str(row[3])
    if desc in {"Electores", "Votantes", "Votos válidos", "Votos nulos", "Votos en blanco", "Votos a candidaturas"}:
        vals = [v for v in row[4:-1] if isinstance(v, (int, float))]
        print(desc, "province_total", sum(vals), "nonzero", sum(v != 0 for v in vals))
print("2023 SENATE CANDIDACY ROWS", sum(str(row[3]).startswith("Votos (") for row in latest))
workbook.close()

path = Path("data/raw/Elecciones-Senado-cargos-electos.xlsx")
workbook = openpyxl.load_workbook(path, read_only=True, data_only=True)
sheet = workbook["Senado cargos electos"]
rows = list(sheet.iter_rows(values_only=True))
print("ELECTED HEADER", repr(rows[3]))
by_date = Counter(str(row[0])[:10] for row in rows[4:] if row[0] is not None)
print("ELECTED DATES", by_date)
latest = [row for row in rows[4:] if row[0] is not None and str(row[0])[:10] == "2023-07-23"]
print("2023 ELECTED COUNT", len(latest))
print("2023 ELECTED PROVINCES", sorted(set(str(row[4]) for row in latest)))
print("2023 ELECTED CIRCUMSCRIPTIONS", sorted(set((str(row[4]), str(row[6])) for row in latest)))
for row in latest[:18]:
    print("2023 ELECTED", repr(row[4:11]))
workbook.close()
