#!/usr/bin/env python3
"""Convert the pinned openfootball 2024/25 files into attributed match rows."""

import csv
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "data" / "openfootball" / "2024-25"
OUTPUT = ROOT / "data" / "matches" / "openfootball-2024-25.csv"
REVISION = "abfaeddc2ee3d14f99ecc163c9ddb46cb4d67cef"
FILES = {
    "cl": ("champions-league", "main"),
    "clq": ("champions-league", "qualifying"),
    "el": ("europa-league", "main"),
    "elq": ("europa-league", "qualifying"),
    "conf": ("conference-league", "main"),
    "confq": ("conference-league", "qualifying"),
}
FIELDS = (
    "season", "competition", "phase", "round", "source_date", "home_club",
    "home_association_label", "away_club", "away_association_label", "home_score",
    "away_score", "home_penalties", "away_penalties", "extra_time", "result_status",
    "source_url", "source_line",
)
DATE = re.compile(r"^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun) [A-Za-z]+ \d{1,2}(?: \d{4})?$")
MATCH = re.compile(
    r"^(?:\d{1,2}:\d{2}\s+)?(.+?) \(([A-Z]{3})\)\s+v\s+"
    r"(.+?) \(([A-Z]{3})\)\s+"
    r"(?:(\d+)-(\d+) pen\. )?(\d+)-(\d+)"
    r"( a\.e\.t\.)?(?: \(\d+-\d+(?:, \d+-\d+)?\))?(?:\s+(\[awarded\]))?$"
)


def parse(content, name):
    if name not in FILES:
        raise ValueError(f"Unknown source file: {name}")
    competition, phase = FILES[name]
    source_url = f"https://github.com/openfootball/champions-league/blob/{REVISION}/2024-25/{name}.txt"
    claimed = None
    stage = None
    date = None
    matches = []
    for line_number, raw in enumerate(content.splitlines(), 1):
        line = raw.strip()
        if line.startswith("# Matches"):
            if claimed is not None or not re.fullmatch(r"# Matches\s+\d+", line):
                raise ValueError(f"{name}:{line_number}: invalid match count")
            claimed = int(line.split()[-1])
        elif not line or line.startswith(("=", "#")):
            continue
        elif line.startswith("▪ "):
            stage = line[2:].strip()
        elif DATE.fullmatch(line):
            date = line
        elif " v " in line:
            match = MATCH.fullmatch(line)
            if match is None or not stage or not date:
                raise ValueError(f"{name}:{line_number}: unsupported match: {line}")
            home, home_assoc, away, away_assoc, ph, pa, hs, aws, extra, awarded = match.groups()
            matches.append(dict(zip(FIELDS, (
                "2024-25", competition, phase, stage, date, home, home_assoc,
                away, away_assoc, hs, aws, ph or "", pa or "", "reported" if extra else "not-stated",
                "awarded" if awarded else "reported", source_url, str(line_number),
            ))))
        else:
            raise ValueError(f"{name}:{line_number}: unsupported line: {line}")
    if claimed is None or claimed != len(matches):
        raise ValueError(f"{name}: claimed {claimed} matches, parsed {len(matches)}")
    return matches


def main():
    rows = []
    for name in FILES:
        rows.extend(parse((SOURCE / f"{name}.txt").read_text(encoding="utf-8"), name))
    with OUTPUT.open("w", encoding="utf-8", newline="") as output:
        writer = csv.DictWriter(output, fieldnames=FIELDS, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    print(f"Wrote {len(rows)} reported matches to {OUTPUT}")


if __name__ == "__main__":
    main()
