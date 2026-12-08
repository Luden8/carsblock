"""Builds the embedded city dictionary from GeoNames dumps (CC BY 4.0, https://www.geonames.org).

Download cities5000.zip, cities15000.zip, alternateNamesV2.zip, AE.zip, KZ.zip and KG.zip from
https://download.geonames.org/export/dump/ and run:

    python3 -I build.py <dir with zips> ../../internal/adapter/geonames/cities.tsv
"""

import io
import sys
import zipfile

# Main markets get smaller towns too, the rest of the world only cities from 15 000 people.
DETAILED = set("KG KZ UZ TJ TM RU BY AM AZ GE MD AE SA QA KW BH OM IQ JO IR TR".split())

# Ports and border crossings that are not "cities" but are real route points.
HUBS = {
    "AE": {"291831": "Джебель-Али (порт)"},
    "KZ": {"1522684": "Хоргос", "1524537": "Достык"},
    "KG": {"8065804": "Торугарт", "1222663": "Иркештам"},
}

# Common Russian spellings that GeoNames lacks.
EXTRA_ALIASES = {"1838524": ["Бусан"]}


def rows(path, member):
    with zipfile.ZipFile(path) as archive, archive.open(member) as raw:
        for line in io.TextIOWrapper(raw, encoding="utf-8"):
            yield line.rstrip("\n").split("\t")


def main(source, target):
    cities = {}
    for name, detailed in (("cities15000", False), ("cities5000", True)):
        for row in rows(f"{source}/{name}.zip", f"{name}.txt"):
            geo_id, title, lat, lon, code, country, population = row[0], row[1], row[4], row[5], row[7], row[8], row[14]
            if code == "PPLX" or (detailed and country not in DETAILED):
                continue
            cities[geo_id] = [geo_id, title, title, country, f"{float(lat):.4f}", f"{float(lon):.4f}", int(population or 0)]

    hub_names = {}
    for country, hubs in HUBS.items():
        for row in rows(f"{source}/{country}.zip", f"{country}.txt"):
            if row[0] in hubs:
                cities[row[0]] = [row[0], row[1], row[1], country, f"{float(row[4]):.4f}", f"{float(row[5]):.4f}", int(row[14] or 0)]
                hub_names[row[0]] = hubs[row[0]]
        missing = set(hubs) - set(cities)
        if missing:
            raise SystemExit(f"hubs not found in {country}: {missing}")

    russian, aliases, kyrgyz = {}, {}, {}
    for row in rows(f"{source}/alternateNamesV2.zip", "alternateNamesV2.txt"):
        geo_id, language, value = row[1], row[2], row[3]
        flags = row[4:8] + [""] * 4
        preferred, colloquial, historic = flags[0] == "1", flags[2] == "1", flags[3] == "1"
        if language not in ("ru", "ky") or geo_id not in cities or colloquial or historic:
            continue
        if language == "ky":
            if geo_id not in kyrgyz or (preferred and not kyrgyz[geo_id][1]):
                kyrgyz[geo_id] = (value, preferred)
            continue
        aliases.setdefault(geo_id, []).append(value)
        if geo_id not in russian or (preferred and not russian[geo_id][1]):
            russian[geo_id] = (value, preferred)

    for geo_id, (value, _) in russian.items():
        cities[geo_id][1] = value

    for geo_id, values in EXTRA_ALIASES.items():
        aliases.setdefault(geo_id, []).extend(values)

    for geo_id, value in hub_names.items():
        cities[geo_id][1] = value

    ordered = sorted(cities.values(), key=lambda c: (-c[6], int(c[0])))
    with open(target, "w", encoding="utf-8", newline="\n") as out:
        for city in ordered:
            others = sorted(set(aliases.get(city[0], [])) - {city[1]})
            out.write("\t".join(map(str, city + ["|".join(others), kyrgyz.get(city[0], ("",))[0]])) + "\n")
    print(f"{len(ordered)} cities, {len(russian)} with Russian names, {len(kyrgyz)} with Kyrgyz names")


main(*sys.argv[1:3])
