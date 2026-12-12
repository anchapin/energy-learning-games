"""Rebuild data/noaa-msp-hourly-2000-2024-bins.json from NOAA Global Hourly CSVs.

Usage: python3 -I scripts/bin_isd_hourly.py <folder with 2000.csv ... 2024.csv> <output.json>
Download each year from https://noaa-global-hourly-pds.s3.amazonaws.com/<year>/72658014922.csv

Rule: routine hourly reports (REPORT_TYPE FM-15) with a valid temperature (not +9999, quality code
1, 5, A, C, I, M, P, R or U) are assigned to the nearest clock hour (UTC); where two fall on the same
hour, the one closest to it is kept. Temperatures are stored as recorded, in tenths of a degree C.
"""
import csv, json, sys
from collections import Counter
from datetime import datetime, timedelta

GOOD = {"1", "5", "A", "C", "I", "M", "P", "R", "U"}
folder, out = sys.argv[1], sys.argv[2]
bins, per_year, dropped = Counter(), {}, Counter()
best = {}  # nearest hour -> (minutes away, tenths C), across all files so a 23:53 report on 31 December counts for 1 January
for y in range(2000, 2025):
    with open(f"{folder}/{y}.csv", newline="") as f:
        for r in csv.DictReader(f):
            if r["REPORT_TYPE"].strip() != "FM-15": continue
            t, q = r["TMP"].split(",")
            if t in ("+9999", "9999") or q not in GOOD:
                dropped["missing or failed quality"] += 1; continue
            when = datetime.fromisoformat(r["DATE"])
            hour = (when + timedelta(minutes=30)).replace(minute=0, second=0)
            away = abs((when - hour).total_seconds()) / 60
            if hour.year > 2024: dropped["falls in 2025"] += 1; continue
            if hour in best:
                dropped["second report for the same hour"] += 1
                if away >= best[hour][0]: continue
            best[hour] = (away, int(t))
for hour, (_, v) in best.items():
    bins[v] += 1
    per_year[str(hour.year)] = per_year.get(str(hour.year), 0) + 1
print("readings", sum(per_year.values()), "fewest in a year", min(per_year.values()), dict(dropped))
json.dump({"hours_per_year": per_year, "tenths_c": sorted(bins.items())}, open(out, "w"))
