#!/usr/bin/env python3
"""Build historical Senate results and elected senators from Ministry XLSX files."""
from __future__ import annotations

import hashlib
import json
import re
import unicodedata
from collections import defaultdict
from datetime import datetime
from pathlib import Path

import openpyxl

RESULTS_SOURCE = Path("data/raw/Elecciones-Senado.xlsx")
ELECTED_SOURCE = Path("data/raw/Elecciones-Senado-cargos-electos.xlsx")
OUTPUT = Path("public/data/senado-historico.json")
RESULTS_URL = "https://descargas.interior.gob.es/datasets/resultados_electorales/Elecciones-Senado.xlsx"
ELECTED_URL = "https://descargas.interior.gob.es/datasets/resultados_electorales/Elecciones-Senado-cargos-electos.xlsx"
EXPECTED_RESULTS_SHA256 = "6063dd1802215a13175a420bcbf497f2a9ae576c1afb99819d12ea6b038d94fd"
EXPECTED_ELECTED_SHA256 = "303542e0e5e6a825bed6ad4d4fb66ecdb54e5cdca283c2b307709e51d937adb6"
EXPECTED_DATES = [
    "1977-06-15", "1979-03-01", "1982-10-28", "1986-06-22",
    "1989-10-29", "1993-06-06", "1996-03-03", "2000-03-12",
    "2004-03-14", "2008-03-09", "2011-11-20", "2015-12-20",
    "2016-06-26", "2019-04-28", "2019-11-10", "2023-07-23",
]
DATE_LABELS = {
    "1977-06-15": "15 de junio de 1977", "1979-03-01": "1 de marzo de 1979",
    "1982-10-28": "28 de octubre de 1982", "1986-06-22": "22 de junio de 1986",
    "1989-10-29": "29 de octubre de 1989", "1993-06-06": "6 de junio de 1993",
    "1996-03-03": "3 de marzo de 1996", "2000-03-12": "12 de marzo de 2000",
    "2004-03-14": "14 de marzo de 2004", "2008-03-09": "9 de marzo de 2008",
    "2011-11-20": "20 de noviembre de 2011", "2015-12-20": "20 de diciembre de 2015",
    "2016-06-26": "26 de junio de 2016", "2019-04-28": "28 de abril de 2019",
    "2019-11-10": "10 de noviembre de 2019", "2023-07-23": "23 de julio de 2023",
}
PROVINCE_NAMES = {
    "A Coruña": "Coruña, A", "La Rioja": "Rioja, La", "Las Palmas": "Palmas, Las",
    "Alicante/Alacant": "Alicante / Alacant", "Castellón/Castelló": "Castellón / Castelló",
    "Valencia/València": "Valencia / València", "Balears Illes": "Balears, Illes",
    "Balears, Illes": "Balears, Illes",
}
ALIASES = {
    "PP": "pp", "PSOE": "psoe", "PSC": "psoe", "PSC-PSOE": "psoe",
    "PSE-EE-PSOE": "psoe", "PSN-PSOE": "psoe", "PSIB-PSOE": "psoe",
    "PSDEG-PSOE": "psoe", "VOX": "vox", "PODEMOS": "podemos",
    "IU": "iu", "IZQUIERDA-UNIDA": "iu", "ERC": "erc",
    "EAJ-PNV": "pnv", "PNV": "pnv", "EH-BILDU": "eh-bildu",
    "JUNTS": "junts", "JXCAT": "junts", "BNG": "bng",
    "CC": "coalicion-canaria", "CCA": "coalicion-canaria",
    "COALICION-CANARIA": "coalicion-canaria", "UPN": "upn",
    "COMPROMIS": "compromis", "PACMA": "pacma", "CS": "ciudadanos",
    "CIUDADANOS": "ciudadanos", "SUMAR": "sumar",
    "UCD": "ucd", "CDS": "cds", "CIU": "ciu", "C-I-U": "ciu",
    "PAR": "par", "CHA": "cha", "PRC": "prc",
}


def as_int(value: object) -> int:
    return int(value) if isinstance(value, (int, float)) else 0


def as_date(value: object) -> str:
    if isinstance(value, datetime):
        return value.date().isoformat()
    return str(value)[:10]


def normalize_province(value: object) -> str:
    raw = re.sub(r"^\\d+\\s*-\\s*", "", str(value)).strip()
    return PROVINCE_NAMES.get(raw, raw)


def normalize_text(value: str) -> str:
    value = unicodedata.normalize("NFKD", value)
    value = "".join(char for char in value if not unicodedata.combining(char))
    return re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")


def extract_label(description: str, prefix: str) -> str:
    marker = f"{prefix} ("
    if description.startswith(marker) and description.endswith(")"):
        return description[len(marker):-1].strip()
    return ""


def get_acronym(label: str) -> str:
    return label.rsplit(" - ", 1)[-1].strip() if " - " in label else label.strip()


def party_key(acronym: str) -> str:
    normalized = re.sub(r"[^A-Z0-9]+", "-", acronym.upper(), flags=re.UNICODE).strip("-")
    return ALIASES.get(normalized, f"candidatura:{normalized.lower()}")


def read_results() -> tuple[list[str], dict[str, list[tuple[str, list[object]]]]]:
    workbook = openpyxl.load_workbook(RESULTS_SOURCE, read_only=True, data_only=True)
    if "Senado" not in workbook.sheetnames:
        raise SystemExit("The Ministry Senate workbook has no 'Senado' sheet")
    rows = workbook["Senado"].iter_rows(values_only=True)
    header = None
    data: dict[str, list[tuple[str, list[object]]]] = defaultdict(list)
    for row in rows:
        values = list(row)
        if values and str(values[0]).strip() == "Fecha":
            header = values
            continue
        if not values or values[0] is None:
            continue
        date = as_date(values[0])
        if date in EXPECTED_DATES:
            data[date].append((str(values[3]).strip(), values[4:-1]))
    workbook.close()
    if header is None:
        raise SystemExit("Could not locate the Senate workbook header")
    provinces = [normalize_province(value) for value in header[4:-1]]
    if len(provinces) != 52 or len(set(provinces)) != 52:
        raise SystemExit(f"Expected 52 Senate province columns, found {len(provinces)}")
    missing = [date for date in EXPECTED_DATES if date not in data]
    if missing:
        raise SystemExit(f"Senate workbook missing elections: {missing}")
    return provinces, data


def read_elected() -> dict[str, list[dict[str, object]]]:
    workbook = openpyxl.load_workbook(ELECTED_SOURCE, read_only=True, data_only=True)
    if "Senado cargos electos" not in workbook.sheetnames:
        raise SystemExit("The Ministry elected senators workbook has no expected sheet")
    data: dict[str, list[dict[str, object]]] = defaultdict(list)
    for row in workbook["Senado cargos electos"].iter_rows(min_row=5, values_only=True):
        values = list(row)
        if not values or values[0] is None:
            continue
        date = as_date(values[0])
        if date not in EXPECTED_DATES:
            continue
        province = normalize_province(values[4])
        circumscription = str(values[6]).strip() if values[6] else province
        name = str(values[7]).strip() if values[7] else ""
        candidacy = str(values[8]).strip() if values[8] else ""
        acronym = str(values[9]).strip() if values[9] else ""
        votes = as_int(values[10])
        if not name:
            raise SystemExit(f"{date}: elected senator row without a name")
        data[date].append({
            "name": name,
            "candidacy": candidacy,
            "acronym": acronym,
            "partyKey": party_key(acronym),
            "votes": votes,
            "province": province,
            "circumscription": circumscription,
            "districtId": normalize_text(circumscription),
        })
    workbook.close()
    missing = [date for date in EXPECTED_DATES if date not in data]
    if missing:
        raise SystemExit(f"Elected senators workbook missing elections: {missing}")
    return data


def main() -> None:
    for source in (RESULTS_SOURCE, ELECTED_SOURCE):
        if not source.exists():
            raise SystemExit(f"Missing Ministry workbook: {source}")
    results_sha = hashlib.sha256(RESULTS_SOURCE.read_bytes()).hexdigest()
    elected_sha = hashlib.sha256(ELECTED_SOURCE.read_bytes()).hexdigest()
    if results_sha != EXPECTED_RESULTS_SHA256:
        raise SystemExit(f"Unexpected Senate results workbook SHA-256: {results_sha}")
    if elected_sha != EXPECTED_ELECTED_SHA256:
        raise SystemExit(f"Unexpected elected senators workbook SHA-256: {elected_sha}")
    provinces, raw_results = read_results()
    elected_by_date = read_elected()
    elections: dict[str, object] = {}
    seat_warnings: list[dict[str, object]] = []

    for date in EXPECTED_DATES:
        rows = raw_results[date]
        metrics: dict[str, list[object]] = {}
        votes: dict[str, list[int]] = {}
        seats: dict[str, list[int]] = {}
        for description, values in rows:
            if description in {"Electores", "Votantes", "Votos válidos", "Votos nulos", "Votos en blanco", "Votos a candidaturas"}:
                metrics[description] = values
            elif description.startswith("Votos ("):
                label = extract_label(description, "Votos")
                if label:
                    current = votes.setdefault(label, [0] * 52)
                    for index, value in enumerate(values[:52]):
                        current[index] += as_int(value)
            elif description.startswith("Escaños ("):
                label = extract_label(description, "Escaños")
                if label:
                    current = seats.setdefault(label, [0] * 52)
                    for index, value in enumerate(values[:52]):
                        current[index] += as_int(value)
        required = ["Electores", "Votantes", "Votos válidos", "Votos nulos", "Votos en blanco", "Votos a candidaturas"]
        missing = [key for key in required if key not in metrics]
        if missing:
            raise SystemExit(f"{date}: Senate workbook missing metrics {missing}")

        province_results = []
        national_metrics = {key: 0 for key in required}
        national_lists: dict[str, dict[str, object]] = {}
        total_party_seats = 0
        for index, province in enumerate(provinces):
            province_metrics = {key: as_int(metrics[key][index]) for key in required}
            for key, value in province_metrics.items():
                national_metrics[key] += value
            candidacies = []
            for label in sorted(set(votes) | set(seats)):
                list_votes = votes.get(label, [0] * 52)[index]
                list_seats = seats.get(label, [0] * 52)[index]
                if not list_votes and not list_seats:
                    continue
                acronym = get_acronym(label)
                key = party_key(acronym)
                candidacies.append({
                    "label": label,
                    "acronym": acronym,
                    "partyKey": key,
                    "votes": list_votes,
                    "seats": list_seats,
                })
                aggregate = national_lists.setdefault(label, {
                    "label": label, "acronym": acronym, "partyKey": key, "votes": 0, "seats": 0,
                })
                aggregate["votes"] = int(aggregate["votes"]) + list_votes
                aggregate["seats"] = int(aggregate["seats"]) + list_seats
                total_party_seats += list_seats
            province_results.append({
                "name": province,
                "electors": province_metrics["Electores"],
                "voters": province_metrics["Votantes"],
                "validVotes": province_metrics["Votos válidos"],
                "nullVotes": province_metrics["Votos nulos"],
                "blankVotes": province_metrics["Votos en blanco"],
                "ballotsWithCandidacyVotes": province_metrics["Votos a candidaturas"],
                "turnout": round(100 * province_metrics["Votantes"] / province_metrics["Electores"], 4) if province_metrics["Electores"] else 0,
                "candidacies": sorted(candidacies, key=lambda item: (-item["votes"], item["label"])),
            })

        elected = sorted(elected_by_date[date], key=lambda item: (-int(item["votes"]), str(item["name"])))
        circumscription_map: dict[str, dict[str, object]] = {}
        for senator in elected:
            district_id = str(senator["districtId"])
            district = circumscription_map.setdefault(district_id, {
                "id": district_id,
                "name": senator["circumscription"],
                "province": senator["province"],
                "electedSenators": [],
            })
            district["electedSenators"].append(senator)
        elected_count = len(elected)
        if total_party_seats != elected_count:
            seat_warnings.append({
                "date": date,
                "partySeatTotal": total_party_seats,
                "electedMemberRows": elected_count,
                "delta": total_party_seats - elected_count,
            })
        if national_metrics["Votantes"] > national_metrics["Electores"]:
            raise SystemExit(f"{date}: Senate voters exceed electors")
        national_candidacies = sorted(national_lists.values(), key=lambda item: (-int(item["votes"]), str(item["label"])))
        elections[date] = {
            "date": date,
            "label": DATE_LABELS[date],
            "year": int(date[:4]),
            "national": {
                "electors": national_metrics["Electores"],
                "voters": national_metrics["Votantes"],
                "validVotes": national_metrics["Votos válidos"],
                "nullVotes": national_metrics["Votos nulos"],
                "blankVotes": national_metrics["Votos en blanco"],
                "ballotsWithCandidacyVotes": national_metrics["Votos a candidaturas"],
                "turnout": round(100 * national_metrics["Votantes"] / national_metrics["Electores"], 4) if national_metrics["Electores"] else 0,
                "partySeatTotal": total_party_seats,
                "electedMemberCount": elected_count,
                "candidacies": national_candidacies,
            },
            "provinces": province_results,
            "electedSenators": elected,
            "circumscriptions": sorted(circumscription_map.values(), key=lambda item: (str(item["province"]), str(item["name"]))),
        }

    output = {
        "meta": {
            "source": "Ministerio del Interior",
            "resultsSourceUrl": RESULTS_URL,
            "electedSourceUrl": ELECTED_URL,
            "license": "CC BY 4.0",
            "attribution": "Origen de los datos: Ministerio del Interior",
            "resultsWorkbook": RESULTS_SOURCE.name,
            "resultsWorkbookSha256": results_sha,
            "electedWorkbook": ELECTED_SOURCE.name,
            "electedWorkbookSha256": elected_sha,
            "distributionLastUpdated": "2024-01-01",
            "electionCount": len(elections),
            "provinceCount": 52,
            "electedMemberCounts": {date: len(elected_by_date[date]) for date in EXPECTED_DATES},
            "seatWarningCount": len(seat_warnings),
            "seatWarnings": seat_warnings,
            "note": (
                "Los votos por candidatura del Senado son la suma de votos personales recibidos por sus candidatos; "
                "no son papeletas ni deben convertirse en porcentaje sobre votos válidos. "
                "El fichero de cargos electos solo contiene el voto individual de quienes resultaron elegidos; "
                "no se dispone aquí del desglose individual de todos los candidatos no electos. "
                "Los votos agregados por candidatura se publican a nivel provincial; en provincias insulares "
                "no se desagregan por isla en este XLSX. Las circunscripciones y personas electas sí se conservan "
                "con el detalle que ofrece el fichero de cargos electos."
            ),
        },
        "elections": elections,
    }
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    temp = OUTPUT.with_suffix(".json.tmp")
    temp.write_text(json.dumps(output, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    temp.replace(OUTPUT)
    print(f"Senate history built: {len(elections)} elections; elected senators by year: {output['meta']['electedMemberCounts']}; seat warnings: {len(seat_warnings)}")


if __name__ == "__main__":
    main()
