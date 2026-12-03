"""Genera tres lotes independientes de prueba para una base de demostración vacía.

Los indicadores proceden del último año histórico disponible y las consultas
son simuladas. No son observaciones actuales ni sirven para decisiones reales.
No modifica la base de datos y no sobrescribe archivos existentes.
"""
import csv
import math
import random
from collections import Counter
from pathlib import Path

from generar_datos_prueba import DATA, HISTORICAL, MAX_BYTES, encode_csv, encode_excel, read_templates

SEED = 20261202
YEARS = range(2022, 2028)
ROWS_PER_BATCH = 2000
SOURCE = "Datos de prueba para clase"


def candidates(headers):
    features = headers[5:]
    with HISTORICAL.open(encoding="utf-8-sig", newline="") as file:
        historical = list(csv.DictReader(file))
    latest = max(int(row["a_o"]) for row in historical)
    if min(YEARS) <= latest:
        raise ValueError("Los años de prueba deben ser posteriores al histórico.")
    result = []
    for row in historical:
        if int(row["a_o"]) != latest:
            continue
        try:
            values = {name: float(row[name]) for name in features}
            if not all(math.isfinite(value) for value in values.values()):
                continue
            if values["poblacion"] <= 0 or values["banda_pob"] not in range(5):
                continue
            values["sedes_10k_hab"] = round(values["n_sedes"] * 10000 / values["poblacion"], 2)
            result.append((row["cod_mpio"].zfill(5), values))
        except (KeyError, TypeError, ValueError):
            continue
    return result


def main():
    headers = read_templates()
    paths = [DATA / f"municipios_clase_{number}.{extension}"
             for number in range(1, 4) for extension in ("csv", "xlsx")]
    existing = [str(path) for path in paths if path.exists()]
    if existing:
        raise FileExistsError(f"No se sobrescriben archivos existentes: {existing}")
    rng = random.Random(SEED)
    municipalities = candidates(headers)
    available = [(year, code, values) for year in YEARS for code, values in municipalities]
    if len(available) < 3 * ROWS_PER_BATCH:
        raise ValueError(f"Solo hay {len(available)} combinaciones completas disponibles.")
    rng.shuffle(available)
    selected = available[:3 * ROWS_PER_BATCH]
    rows = []
    for year, code, values in selected:
        rate = min(2.5, max(0.05, rng.lognormvariate(-0.15, 0.35)))
        rows.append({"cod_mpio": code, "a_o": year, "fuente": SOURCE,
                     "fecha_referencia": f"{year}-01-01",
                     "consultas": round(values["poblacion"] * rate), **values})
    outputs = {}
    for index in range(3):
        batch = rows[index * ROWS_PER_BATCH:(index + 1) * ROWS_PER_BATCH]
        outputs[paths[index * 2]] = encode_csv(headers, batch)
        outputs[paths[index * 2 + 1]] = encode_excel(headers, batch)
        print(f"Lote {index + 1}: {len(batch)} filas; años {dict(sorted(Counter(row['a_o'] for row in batch).items()))}")
    if any(len(content) > MAX_BYTES for content in outputs.values()):
        raise ValueError("Un archivo supera el límite de 2 MB.")
    for path, content in outputs.items():
        with path.open("xb") as file:
            file.write(content)
        print(f"{path.name}: {len(content)} bytes")
    print("Cada par CSV/Excel contiene las mismas filas: importa un solo formato por lote.")
    print("2027 es un escenario de prueba; los valores no son RIPS observados.")


if __name__ == "__main__":
    main()
