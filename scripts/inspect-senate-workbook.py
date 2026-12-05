from pathlib import Path
import hashlib
from collections import Counter
import openpyxl

path = Path("data/raw/Elecciones-Senado.xlsx")
workbook = openpyxl.load_workbook(path, read_only=True, data_only=True)
sheet = workbook["Senado"]
rows = list(sheet.iter_rows(values_only=True))
print("RESULT HEADER", repr(rows[3]))
dates = Counter(str(row[0])[:10] for row in rows[4:] if row[0] is not None)
print("RESULT DATES", dates)
latest = [row for row in rows[4:] if row[0] is not None and str(row[0])[:10] == "2023-07-23"]
for row in latest:
    desc = str(row[3])
    if desc in {"Electores", "Votantes", "Votos válidos", "Votos nulos", "Votos en blanco", "Votos a candidaturas"}:
        vals = [v for v in row[4:-1] if isinstance(v, (int, float))]
        print("2023_METRIC", desc, "total", sum(vals))
print("2023 CANDIDACY ROWS", sum(str(row[3]).startswith("Votos (") for row in latest))
workbook.close()

path = Path("data/raw/Elecciones-Senado-cargos-electos.xlsx")
workbook = openpyxl.load_workbook(path, read_only=True, data_only=True)
sheet = workbook["Senado cargos electos"]
rows = list(sheet.iter_rows(values_only=True))
print("ELECTED HEADER", repr(rows[3]))
by_date = Counter(str(row[0])[:10] for row in rows[4:] if row[0] is not None)
print("ELECTED DATES", by_date)
for date in sorted(by_date):
    elected = [row for row in rows[4:] if row[0] is not None and str(row[0])[:10] == date]
    district_counts = Counter((str(row[4]), str(row[6]) if row[6] else str(row[4])) for row in elected)
    print("ELECTED DATE SUMMARY", date, "count", len(elected), "districts", len(district_counts), "district_counts", sorted(district_counts.items()))
latest = [row for row in rows[4:] if row[0] is not None and str(row[0])[:10] == "2023-07-23"]
for row in latest[:10]:
    print("2023 ELECTED", repr(row[4:11]))
workbook.close()
