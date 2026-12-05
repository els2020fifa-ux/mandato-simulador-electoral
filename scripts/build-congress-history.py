#!/usr/bin/env python3
"""Build a historical Congress results JSON from the Ministry of Interior XLSX.

Source: https://descargas.interior.gob.es/datasets/resultados_electorales/Elecciones-Congreso.xlsx
License: CC BY 4.0. The workbook is downloaded in CI and is not committed.
"""
from __future__ import annotations

import hashlib
import json
import re
from pathlib import Path

import openpyxl

SOURCE = Path("data/raw/Elecciones-Congreso.xlsx")
OUTPUT = Path("public/data/congreso-historico.json")
SOURCE_URL = "https://descargas.interior.gob.es/datasets/resultados_electorales/Elecciones-Congreso.xlsx"
EXPECTED_SOURCE_SHA256 = "dba3394f1812f338067231bce68acf56af1e13ddf8cfb709a814bcc46357ebc2"
EXPECTED_DATES = [
    "1977-06-15", "1979-03-01", "1982-10-28", "1986-06-22",
    "1989-10-29", "1993-06-06", "1996-03-03", "2000-03-12",
    "2004-03-14", "2008-03-09", "2011-11-20", "2015-12-20",
    "2016-06-26", "2019-04-28", "2019-11-10", "2023-07-23",
]
DATE_LABELS = {
    "1977-06-15": "15 de junio de 1977",
    "1979-03-01": "1 de marzo de 1979",
    "1982-10-28": "28 de octubre de 1982",
    "1986-06-22": "22 de junio de 1986",
    "1989-10-29": "29 de octubre de 1989",
    "1993-06-06": "6 de junio de 1993",
    "1996-03-03": "3 de marzo de 1996",
    "2000-03-12": "12 de marzo de 2000",
    "2004-03-14": "14 de marzo de 2004",
    "2008-03-09": "9 de marzo de 2008",
    "2011-11-20": "20 de noviembre de 2011",
    "2015-12-20": "20 de diciembre de 2015",
    "2016-06-26": "26 de junio de 2016",
    "2019-04-28": "28 de abril de 2019",
    "2019-11-10": "10 de noviembre de 2019",
    "2023-07-23": "23 de julio de 2023",
}
PROVINCE_NAMES = {
    "A Coruña": "Coruña, A",
    "La Rioja": "Rioja, La",
    "Las Palmas": "Palmas, Las",
    "Alicante/Alacant": "Alicante / Alacant",
    "Castellón/Castelló": "Castellón / Castelló",
    "Valencia/València": "Valencia / València",
    "Balears, Illes": "Balears, Illes",
}


def number(value: object) -> int:
    return int(value) if isinstance(value, (int, float)) else 0


def clean_date(value: object) -> str:
    return str(value)[:10]


def province_name(value: object) -> str:
    raw = re.sub(r"^\d+\s*-\s*", "", str(value)).strip()
    return PROVINCE_NAMES.get(raw, raw)


def extract_label(description: str, prefix: str) -> str:
    marker = f"{prefix} ("
    if description.startswith(marker) and description.endswith(")"):
        return description[len(marker):-1].strip()
    return ""


def acronym(label: str) -> str:
    return label.rsplit(" - ", 1)[-1].strip() if " - " in label else label.strip()


def party_key(acronym_value: str, election_date: str, ballot_label: str) -> str:
    """Conservative party lineage key; election-specific coalitions stay separate."""
    if election_date == "2023-07-23" and "SUMAR" in ballot_label.upper():
        return "coalition:sumar-2023"
    normalized = acronym_value.upper()
    normalized = re.sub(r"[^A-Z0-9]+", "-", normalized, flags=re.UNICODE).strip("-")
    aliases = {
        "AP": "pp",
        "PP": "pp",
        "PSOE": "psoe",
        "PSC": "psoe",
        "PSC-PSOE": "psoe",
        "PSDEG-PSOE": "psoe",
        "PSIB-PSOE": "psoe",
        "PSN-PSOE": "psoe",
        "PSE-EE-PSOE": "psoe",
        "VOX": "vox",
        "PODEMOS": "podemos",
        "PODEMOS-IU": "podemos-iu",
        "UNIDAS-PODEMOS": "unidas-podemos",
        "SUMAR": "sumar",
        "IU": "iu",
        "IZQUIERDA-UNIDA": "iu",
        "ERC": "erc",
        "ESQUERRA-REPUBLICANA": "erc",
        "JUNTS": "junts",
        "JXCAT": "junts",
        "EH-BILDU": "eh-bildu",
        "BILDU": "bildu",
        "EAJ-PNV": "pnv",
        "PNV": "pnv",
        "BNG": "bng",
        "CC": "coalicion-canaria",
        "COALICION-CANARIA": "coalicion-canaria",
        "UPN": "upn",
        "PACMA": "pacma",
        "CS": "ciudadanos",
        "CIUDADANOS": "ciudadanos",
        "COMPROMIS": "compromis",
        "MAS-MADRID": "mas-madrid",
        "MAS-PAIS": "mas-pais",
        "PRC": "prc",
        "TERUEL-EXISTE": "teruel-existe",
        "GEROA-BAI": "geroa-bai",
        "GEROABAI": "geroa-bai",
        "CHA": "cha",
        "PAR": "par",
        "UCD": "ucd",
        "CDS": "cds",
        "CIU": "ciu",
        "C-I-U": "ciu",
        "CONVERGENCIA-I-UNIO": "ciu",
        "ALIANZA-POPULAR": "pp",
    }
    return aliases.get(normalized, f"candidatura:{normalized.lower()}")


def main() -> None:
    if not SOURCE.exists():
        raise SystemExit(f"Missing source workbook: {SOURCE}")
    source_bytes = SOURCE.read_bytes()
    source_sha = hashlib.sha256(source_bytes).hexdigest()
    if source_sha != EXPECTED_SOURCE_SHA256:
        raise SystemExit(f"Unexpected Ministry workbook SHA-256: {source_sha}")
    workbook = openpyxl.load_workbook(SOURCE, read_only=True, data_only=True)
    if "Congreso" not in workbook.sheetnames:
        raise SystemExit("Workbook does not contain the expected 'Congreso' sheet")
    rows = list(workbook["Congreso"].iter_rows(values_only=True))
    workbook.close()

    header_index = next((i for i, row in enumerate(rows) if str(row[0]).strip() == "Fecha"), None)
    if header_index is None:
        raise SystemExit("Could not locate the 'Fecha' header row")
    header = rows[header_index]
    provinces = [province_name(value) for value in header[4:-1]]
    if len(provinces) != 52 or len(set(provinces)) != 52:
        raise SystemExit(f"Expected 52 unique Congress constituencies, found {len(provinces)}")

    raw_by_date: dict[str, list[tuple[str, list[object]]]] = {}
    for row in rows[header_index + 1:]:
        date = clean_date(row[0])
        if date not in EXPECTED_DATES:
            continue
        description = str(row[3]).strip()
        values = list(row[4:-1])
        raw_by_date.setdefault(date, []).append((description, values))

    missing_dates = [date for date in EXPECTED_DATES if date not in raw_by_date]
    if missing_dates:
        raise SystemExit(f"Workbook missing expected elections: {missing_dates}")

    elections: dict[str, object] = {}
    reconciliation_warnings: list[dict[str, object]] = []
    for date in EXPECTED_DATES:
        rows_for_date = raw_by_date[date]
        metrics: dict[str, list[object]] = {}
        votes: dict[str, list[int]] = {}
        seats: dict[str, list[int]] = {}

        def accumulate(target: dict[str, list[int]], label: str, values: list[object]) -> None:
            current = target.setdefault(label, [0] * 52)
            for index in range(min(52, len(values))):
                current[index] += number(values[index])

        for description, values in rows_for_date:
            if description in {"Electores", "Votantes", "Votos válidos", "Votos nulos", "Votos en blanco"}:
                metrics[description] = values
            elif description.startswith("Votos CERA ("):
                # CERA is already included in the official total votes row.
                continue
            elif description.startswith("Votos ("):
                label = extract_label(description, "Votos")
                if label:
                    accumulate(votes, label, values)
            elif description.startswith("Escaños ("):
                label = extract_label(description, "Escaños")
                if label:
                    accumulate(seats, label, values)

        required = ["Electores", "Votantes", "Votos válidos", "Votos nulos", "Votos en blanco"]
        missing = [key for key in required if key not in metrics]
        if missing:
            raise SystemExit(f"{date}: missing metrics {missing}")

        province_rows = []
        national_votes: dict[str, dict[str, object]] = {}
        national_electors = national_voters = national_valid = national_null = national_blank = 0
        national_seats = 0

        for index, name in enumerate(provinces):
            electors = number(metrics["Electores"][index])
            voters = number(metrics["Votantes"][index])
            valid = number(metrics["Votos válidos"][index])
            null = number(metrics["Votos nulos"][index])
            blank = number(metrics["Votos en blanco"][index])
            national_electors += electors
            national_voters += voters
            national_valid += valid
            national_null += null
            national_blank += blank
            candidates = []
            for label in sorted(set(votes) | set(seats)):
                candidate_votes = votes.get(label, [0] * 52)[index]
                candidate_seats = seats.get(label, [0] * 52)[index]
                if candidate_votes == 0 and candidate_seats == 0:
                    continue
                candidate_acronym = acronym(label)
                candidates.append({
                    "label": label,
                    "acronym": candidate_acronym,
                    "partyKey": party_key(candidate_acronym, date, label),
                    "votes": candidate_votes,
                    "voteShare": round(100 * candidate_votes / valid, 4) if valid else 0,
                    "seats": candidate_seats,
                })
                aggregate = national_votes.setdefault(label, {
                    "label": label,
                    "acronym": candidate_acronym,
                    "partyKey": party_key(candidate_acronym, date, label),
                    "votes": 0,
                    "seats": 0,
                })
                aggregate["votes"] = int(aggregate["votes"]) + candidate_votes
                aggregate["seats"] = int(aggregate["seats"]) + candidate_seats
                national_seats += candidate_seats

            if date == "1993-06-06" and name == "Huelva":
                print("DEBUG HUELVA 1993 ROWS:")
                print(f"METRICS: valid={valid}, blank={blank}, electors={electors}, voters={voters}")
                for description, values in rows_for_date:
                    if ("Votos (" in description or "CERA" in description) and index < len(values) and number(values[index]):
                        print(f"{description}: {number(values[index])}")
            candidate_vote_sum = sum(candidate["votes"] for candidate in candidates)
            reconciliation_delta = candidate_vote_sum + blank - valid
            if reconciliation_delta:
                reconciliation_warnings.append({
                    "date": date,
                    "province": name,
                    "delta": reconciliation_delta,
                })
            province_rows.append({
                "name": name,
                "electors": electors,
                "voters": voters,
                "validVotes": valid,
                "nullVotes": null,
                "blankVotes": blank,
                "turnout": round(100 * voters / electors, 4) if electors else 0,
                "voteReconciliationDelta": reconciliation_delta,
                "candidacies": sorted(candidates, key=lambda item: (-item["votes"], item["label"])),
            })

        if national_seats != 350:
            raise SystemExit(f"{date}: expected 350 Congress seats, found {national_seats}")
        if national_voters > national_electors or national_valid > national_voters:
            raise SystemExit(f"{date}: inconsistent national participation totals")
        national_reconciliation_delta = national_blank + sum(int(row["votes"]) for row in national_votes.values()) - national_valid
        if national_reconciliation_delta:
            reconciliation_warnings.append({
                "date": date,
                "province": "España",
                "delta": national_reconciliation_delta,
            })

        national_candidates = []
        for candidate in national_votes.values():
            candidate["voteShare"] = round(100 * int(candidate["votes"]) / national_valid, 4) if national_valid else 0
            national_candidates.append(candidate)
        national_candidates.sort(key=lambda item: (-item["votes"], item["label"]))

        elections[date] = {
            "date": date,
            "label": DATE_LABELS[date],
            "year": int(date[:4]),
            "national": {
                "electors": national_electors,
                "voters": national_voters,
                "validVotes": national_valid,
                "nullVotes": national_null,
                "blankVotes": national_blank,
                "turnout": round(100 * national_voters / national_electors, 4) if national_electors else 0,
                "seats": national_seats,
                "voteReconciliationDelta": national_reconciliation_delta,
                "candidacies": national_candidates,
            },
            "provinces": province_rows,
        }

    output = {
        "meta": {
            "source": "Ministerio del Interior",
            "sourceUrl": SOURCE_URL,
            "license": "CC BY 4.0",
            "attribution": "Origen de los datos: Ministerio del Interior",
            "workbook": SOURCE.name,
            "workbookSha256": source_sha,
            "distributionLastUpdated": "2024-01-01",
            "electionCount": len(elections),
            "constituencyCount": 52,
            "reconciliationWarningCount": len(reconciliation_warnings),
            "reconciliationWarnings": reconciliation_warnings,
            "note": (
                "Resultados definitivos del Congreso por candidatura y circunscripción. "
                "Los votos de candidaturas incluyen CERA; los votos CERA no se vuelven a sumar. "
                "partyKey agrupa solo equivalencias de siglas expresamente configuradas; "
                "el nombre y las siglas originales de cada candidatura se conservan. "
                "Las diferencias de reconciliación presentes en el XLSX se registran "
                "en vez de corregirse o esconderse."
            ),
        },
        "elections": elections,
    }
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    temp = OUTPUT.with_suffix(".json.tmp")
    temp.write_text(json.dumps(output, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    temp.replace(OUTPUT)
    print(f"Congress history built: {len(elections)} elections, 52 constituencies each, 350 seats each")


if __name__ == "__main__":
    main()
