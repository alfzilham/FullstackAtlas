"""Import the supplied one-line research report without inventing missing fields."""
from __future__ import annotations

import argparse
import hashlib
import json
import posixpath
import re
from pathlib import Path
from xml.etree import ElementTree as ET
from xml.sax.saxutils import escape
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "research" / "Ensiklopedia Teknologi Fullstack.txt"
OUT = ROOT / "src" / "data" / "research.json"
SOURCE_OUT = ROOT / "src" / "data" / "source-report.json"
REPORT = ROOT / "docs" / "IMPORT_REPORT.json"
LANG_NAMES = ["JavaScript", "TypeScript", "Python", "Rust", "Go", "PHP", "Java", "C#", "Kotlin", "C / C++", "Elixir", "Ruby / Swift / Dart / Zig / Scala / Lua"]
FE_NAMES = ["React", "Next.js", "Astro", "Vue.js & Nuxt", "Svelte & SvelteKit", "SolidJS & SolidStart", "Angular", "HTMX / Alpine.js / Lit / Vanilla JS", "Qwik / React Router 7 / TanStack Start"]
COMPATIBILITY_PAIRS = [
    "Next.js 16 + Node.js 26 LTS", "Next.js 16 + Cloudflare Workers / Netlify", "Next.js 15/16 + Deno 2.x",
    "Astro 6/7 + Cloudflare Workers / Bun / Deno", "Hono 4 + Node / Bun / Deno / CF Workers",
    "Drizzle ORM + Cloudflare Workers / Edge", "Prisma 7 + Cloudflare Workers / Edge",
    "Prisma ORM + AWS RDS Proxy", "Better Auth 1.7 + Drizzle / Next.js / CF D1",
    "Bun 1.4 + Ekosistem npm / Node.js 26", "Valkey 9.2 + Data File (RDB/AOF) Redis 7.4/8.x",
    "Mastra 1.x + Vercel AI SDK", "Cloudflare Workers + TCP Postgres Langsung",
]
COMPATIBILITY_LABELS = [
    "Native Support", "Official Integration / Requires Adapter", "Limited Compatibility", "Native Support",
    "Native Support", "Native Support", "Requires Adapter / Limited Compatibility",
    "Incompatible (No Pooling Benefit)", "Official Integration", "Official Integration (High, Non-100%)",
    "Incompatible", "Official Integration", "Incompatible (Requires Hyperdrive/HTTP)",
]
COST_SCENARIOS = ["Prototype (Hobby)", "MVP (1K–5K MAU)", "Small Prod (10K–25K MAU)",
                  "Growing (50K–150K MAU)", "High-Traffic (500K–2M MAU)", "Enterprise (>2M MAU, Multi-Region)"]
COST_COMPONENTS = ["Hosting & Compute", "Database", "Caching, Queue & Search", "Object Storage & CDN",
                   "Auth & Security/Email", "AI API / GPU Inference", "Observability"]
SECTION_ANCHORS = [
    ("Ringkasan dan metodologi", "1. Ringkasan Eksekutif"),
    ("Bahasa dan runtime", "2. Fondasi Inti"),
    ("Frontend dan rendering", "3. Lapisan Frontend"),
    ("Backend dan layanan", "4. Lapisan Backend"),
    ("Data dan ORM", "5. Lapisan Data"),
    ("AI dan observabilitas", "6. Ekosistem AI Engineering"),
    ("Arsitektur, benchmark, biaya, kompatibilitas", "7. Pola Arsitektur"),
    ("Kombinasi lintas ekosistem", "8. Analisis Kombinasi"),
    ("Matriks masalah–solusi", "9. Matriks Masalah"),
    ("Peta jalan belajar", "10. Peta Jalan Personalisasi"),
    ("Audit kualitas data", "11. Audit Kualitas Data"),
]


def read_source(path: Path) -> str:
    if path.suffix.lower() == ".txt":
        return path.read_text(encoding="utf-8-sig")
    if path.suffix.lower() != ".xlsx":
        raise ValueError("Source must be a TXT file or a FullstackAtlas XLSX workbook")
    ns = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
          "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships"}
    with ZipFile(path) as archive:
        book = ET.fromstring(archive.read("xl/workbook.xml"))
        source_sheet = next((sheet for sheet in book.findall("m:sheets/m:sheet", ns)
                             if sheet.attrib.get("name") == "SOURCE REPORT"), None)
        if source_sheet is None:
            raise ValueError("XLSX source needs a SOURCE REPORT sheet with original TXT chunks")
        relationship_id = source_sheet.attrib[f"{{{ns['r']}}}id"]
        rels = ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))
        target = next((rel.attrib["Target"] for rel in rels if rel.attrib.get("Id") == relationship_id), None)
        if target is None:
            raise ValueError("SOURCE REPORT sheet relationship is missing")
        member = target.lstrip("/") if target.startswith("/") else posixpath.normpath(posixpath.join("xl", target))
        shared = []
        if "xl/sharedStrings.xml" in archive.namelist():
            strings = ET.fromstring(archive.read("xl/sharedStrings.xml"))
            shared = ["".join(node.itertext()) for node in strings.findall("m:si", ns)]
        sheet = ET.fromstring(archive.read(member))
        chunks = []
        for row in sheet.findall("m:sheetData/m:row", ns):
            if int(row.attrib.get("r", "0")) == 1:
                continue
            cell = next((item for item in row.findall("m:c", ns) if re.match(r"B\d+$", item.attrib.get("r", ""))), None)
            if cell is None:
                raise ValueError("SOURCE REPORT row is missing text in column B")
            if cell.attrib.get("t") == "inlineStr":
                value = "".join(cell.find("m:is", ns).itertext())
            elif cell.attrib.get("t") == "s":
                value = shared[int(cell.find("m:v", ns).text)]
            else:
                raise ValueError("SOURCE REPORT chunks must be text cells")
            chunks.append(value)
        if not chunks:
            raise ValueError("SOURCE REPORT has no text chunks")
        return "".join(chunks)


def records(text: str, prefix: str, names: list[str], start: int, end: int, category: str) -> list[dict]:
    segment = text[start:end]
    matches = list(re.finditer(rf"{prefix}-(\d{{3}})", segment))
    result = []
    for index, match in enumerate(matches[: len(names)]):
        tail = matches[index + 1].start() if index + 1 < len(matches) else len(segment)
        raw = segment[match.end():tail].strip()
        name = names[index]
        if not raw.startswith(name):
            raise ValueError(f"Unexpected {prefix} record order: {match.group()}")
        result.append({"id": match.group(), "name": name, "category": category,
                       "evidence": raw[len(name):].strip(), "source": "primary-report"})
    if len(result) != len(names):
        raise ValueError(f"Expected {len(names)} {prefix} rows, got {len(result)}")
    return result


def parse(text: str) -> dict:
    section_positions = [text.index(anchor) for _, anchor in SECTION_ANCHORS]
    if section_positions != sorted(section_positions) or len(set(section_positions)) != len(section_positions):
        raise ValueError("Research sections are missing or out of order")
    sections = [{"id": "SECTION-000", "title": "Pengantar laporan", "start": 0,
                 "end": section_positions[0], "text": text[:section_positions[0]], "source": "primary-report"}]
    for i, ((title, _), start) in enumerate(zip(SECTION_ANCHORS, section_positions)):
        end = section_positions[i + 1] if i + 1 < len(section_positions) else len(text)
        sections.append({"id": f"SECTION-{i + 1:03}", "title": title, "start": start,
                         "end": end, "text": text[start:end], "source": "primary-report"})
    langs = records(text, "LANG", LANG_NAMES, text.index("LANG-001JavaScript"), text.index("Runtimes: Node.js"), "Bahasa pemrograman")
    frontend = records(text, "FE", FE_NAMES, text.index("FE-001React"), text.index("Perbedaan antara kecepatan benchmark DOM"), "Frontend")
    bench_start = text.index("BENCH-001Hono")
    bench_end = text.index("Sejak Agustus 2025, kebijakan AWS Lambda", bench_start)
    bench_segment = text[bench_start:bench_end]
    benchmark_matches = list(re.finditer(r"BENCH-\d{3}", bench_segment))
    benchmarks = []
    for i, match in enumerate(benchmark_matches[:7]):
        end = benchmark_matches[i + 1].start() if i + 1 < len(benchmark_matches) else len(bench_segment)
        benchmarks.append({"id": match.group(), "evidence": bench_segment[match.end():end].strip(), "source": "primary-report"})
    case_start = text.index("CASE-001 Landing Page")
    case_segment = text[case_start:text.index("10. Peta Jalan Personalisasi", case_start)]
    case_matches = list(re.finditer(r"CASE-(\d{3}) (?=[A-Z])", case_segment))
    cases = []
    for i, match in enumerate(case_matches):
        if int(match.group(1)) != i + 1:
            continue
        end = case_matches[i + 1].start() if i + 1 < len(case_matches) else len(case_segment)
        raw = case_segment[match.end():end].strip()
        stack = re.search(r"STACK-(\d{3}): ", raw)
        if not stack:
            continue
        problem = raw[:stack.start()].strip()
        title = problem.split(" — ", 1)[0]
        cases.append({"id": match.group().strip(), "title": title, "problem": problem,
                      "stackId": stack.group()[:-2], "solution": raw[stack.end():].strip(), "source": "primary-report"})
    if len(cases) != 28 or len(benchmarks) != 7:
        raise ValueError(f"Unexpected case/benchmark coverage: {len(cases)}/{len(benchmarks)}")
    compatibility_text = text[text.index("Matriks Kompatibilitas Teknologi Kritis"):text.index("8. Analisis Kombinasi Cross-Ecosystem")]
    compatibility = []
    positions = [compatibility_text.index(pair) for pair in COMPATIBILITY_PAIRS]
    if positions != sorted(positions):
        raise ValueError("Compatibility rows out of order")
    for i, pair in enumerate(COMPATIBILITY_PAIRS):
        end = positions[i + 1] if i + 1 < len(positions) else len(compatibility_text)
        raw = compatibility_text[positions[i] + len(pair):end]
        classification = COMPATIBILITY_LABELS[i]
        if not raw.startswith(classification):
            raise ValueError(f"Unexpected compatibility classification for {pair}")
        compatibility.append({"id": f"COMP-{i + 1:03}", "pair": pair, "classification": classification,
                              "evidence": raw[len(classification):].strip(), "source": "primary-report"})
    cost_text = text[text.index("TOTAL BULANAN / TAHUNAN"):text.index("Dua keputusan arsitektural menghasilkan")]
    totals = re.findall(r"\$([\d.,]+) / bln \(\$([\d.,]+)/thn\)", cost_text)
    if len(totals) != 6:
        raise ValueError(f"Expected 6 cost totals, got {len(totals)}")
    costs = [{"id": f"COST-{i + 1:03}", "scenario": COST_SCENARIOS[i],
              "monthlyUSD": float(month.replace(".", "").replace(",", ".")),
              "annualUSD": float(year.replace(".", "").replace(",", ".")),
              "source": "primary-report", "type": "engineering-assumption"}
             for i, (month, year) in enumerate(totals)]
    cost_table = text[text.index("Hosting & Compute$0,00"):text.index("TOTAL BULANAN / TAHUNAN")]
    component_positions = [cost_table.index(label) for label in COST_COMPONENTS]
    if component_positions != sorted(component_positions):
        raise ValueError("Cost component rows out of order")
    cost_breakdown = []
    for i, label in enumerate(COST_COMPONENTS):
        end = component_positions[i + 1] if i + 1 < len(component_positions) else len(cost_table)
        row = cost_table[component_positions[i] + len(label):end]
        cells = re.findall(r"\$([\d.,]+) \(([^)]*)\)", row)
        if len(cells) != 6:
            raise ValueError(f"Expected six values for {label}, got {len(cells)}")
        for j, (amount, note) in enumerate(cells):
            cost_breakdown.append({"id": f"COST-{j + 1:03}-ITEM-{i + 1:02}", "scenarioId": f"COST-{j + 1:03}",
                                   "component": label, "monthlyUSD": float(amount.replace(".", "").replace(",", ".")),
                                   "note": note, "source": "primary-report", "type": "engineering-assumption"})
    for cost in costs:
        calculated = sum(item["monthlyUSD"] for item in cost_breakdown if item["scenarioId"] == cost["id"])
        if abs(calculated - cost["monthlyUSD"]) > 0.001:
            raise ValueError(f"Cost total mismatch for {cost['id']}: {calculated} != {cost['monthlyUSD']}")
    architecture = text[text.index("Panduan Pemilihan Pola Arsitektur dan Risiko Overengineering"):text.index("Repositori Benchmark Terverifikasi")]
    roadmap_text = text[text.index("Fase 1 (Bulan 1–3)"):text.index("Teknologi yang Saat Ini Tidak Perlu Dipelajari")]
    phase_matches = list(re.finditer(r"Fase [1-4] \(", roadmap_text))
    if len(phase_matches) != 4:
        raise ValueError("Expected 4 roadmap phases")
    roadmap = [{"id": f"PHASE-{i + 1:03}",
                "evidence": roadmap_text[match.start():(phase_matches[i + 1].start() if i + 1 < 4 else len(roadmap_text))].strip(),
                "source": "primary-report"} for i, match in enumerate(phase_matches)]
    return {"metadata": {"title": "Ensiklopedia Teknologi Fullstack", "edition": "10 Desember 2026",
                         "sha256": hashlib.sha256(text.encode("utf-8")).hexdigest(),
                         "sourceType": "TXT", "limitations": "Profil terstruktur hanya baris ber-ID eksplisit; riset lain tersedia sebagai teks asli. Klaim dalam laporan belum diverifikasi independen."},
            "technologies": langs + frontend, "benchmarks": benchmarks, "cases": cases,
            "compatibility": compatibility, "costs": costs, "costBreakdown": cost_breakdown,
            "architecture": architecture, "roadmap": roadmap,
            "reportSections": sections,
            "report": text}


def workbook(data: dict, path: Path) -> bool:
    try:
        from openpyxl import Workbook
    except ImportError:
        # Minimal standards-compliant XLSX writer keeps the workbook reproducible
        # when openpyxl cannot be installed in an offline environment.
        sheets = [
            ("SUMMARY & DASHBOARD", [["Metric", "Count"], ["Structured technologies", 21], ["Categories", 2], ["Benchmark groups", 7], ["Project cases", 28]]),
            ("TECHNOLOGIES", [["id", "name", "category", "evidence", "source"]] + [[x.get(k, "") for k in ["id", "name", "category", "evidence", "source"]] for x in data["technologies"]]),
            ("BENCHMARKS", [["id", "evidence", "source"]] + [[x.get(k, "") for k in ["id", "evidence", "source"]] for x in data["benchmarks"]]),
            ("PROBLEM-SOLUTION MATRIX", [["id", "title", "problem", "stackId", "solution", "source"]] + [[x.get(k, "") for k in ["id", "title", "problem", "stackId", "solution", "source"]] for x in data["cases"]]),
            ("COMPATIBILITY", [["id", "pair", "classification", "evidence", "source"]] + [[x.get(k, "") for k in ["id", "pair", "classification", "evidence", "source"]] for x in data["compatibility"]]),
            ("INFRASTRUCTURE COSTS", [["id", "scenario", "monthlyUSD", "annualUSD", "type", "source"]] + [[x.get(k, "") for k in ["id", "scenario", "monthlyUSD", "annualUSD", "type", "source"]] for x in data["costs"]]),
            ("COST COMPONENTS", [["id", "scenarioId", "component", "monthlyUSD", "note", "type", "source"]] + [[x.get(k, "") for k in ["id", "scenarioId", "component", "monthlyUSD", "note", "type", "source"]] for x in data["costBreakdown"]]),
            ("ARCHITECTURE", [["evidence"], [data["architecture"]]]),
            ("ROADMAP", [["id", "evidence", "source"]] + [[x.get(k, "") for k in ["id", "evidence", "source"]] for x in data["roadmap"]]),
            ("RESEARCH SECTIONS", [["id", "title", "start", "end", "text", "source"]] + [[x.get(k, "") for k in ["id", "title", "start", "end", "text", "source"]] for x in data["reportSections"]]),
            ("SOURCE REPORT", [["Chunk", "Original report text"]] + [[i // 30000 + 1, data["report"][i:i + 30000]] for i in range(0, len(data["report"]), 30000)]),
        ]
        path.parent.mkdir(parents=True, exist_ok=True)
        with ZipFile(path, "w", ZIP_DEFLATED) as archive:
            archive.writestr("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' + ''.join(f'<Override PartName="/xl/worksheets/sheet{i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' for i in range(1, len(sheets) + 1)) + '</Types>')
            archive.writestr("_rels/.rels", '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>')
            archive.writestr("xl/workbook.xml", '<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + ''.join(f'<sheet name="{escape(name)}" sheetId="{i}" r:id="rId{i}"/>' for i, (name, _) in enumerate(sheets, 1)) + '</sheets></workbook>')
            archive.writestr("xl/_rels/workbook.xml.rels", '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + ''.join(f'<Relationship Id="rId{i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet{i}.xml"/>' for i in range(1, len(sheets) + 1)) + '</Relationships>')
            for i, (_, rows) in enumerate(sheets, 1):
                cells = []
                for ri, row in enumerate(rows, 1):
                    content = []
                    for ci, value in enumerate(row):
                        col = chr(65 + ci)
                        if isinstance(value, (int, float)) and not isinstance(value, bool):
                            content.append(f'<c r="{col}{ri}"><v>{value}</v></c>')
                        else:
                            content.append(f'<c r="{col}{ri}" t="inlineStr"><is><t>{escape(str(value))}</t></is></c>')
                    cells.append(f'<row r="{ri}">{"".join(content)}</row>')
                archive.writestr(f"xl/worksheets/sheet{i}.xml", '<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' + ''.join(cells) + '</sheetData></worksheet>')
        return True
    wb = Workbook()
    wb.active.title = "SUMMARY & DASHBOARD"
    for row in [("Metric", "Count"), ("Structured technologies", len(data["technologies"])),
                ("Categories", len({t["category"] for t in data["technologies"]})),
                ("Benchmark groups", len(data["benchmarks"])), ("Project cases", len(data["cases"]))]:
        wb.active.append(row)
    for name, rows, columns in [
        ("TECHNOLOGIES", data["technologies"], ["id", "name", "category", "evidence", "source"]),
        ("BENCHMARKS", data["benchmarks"], ["id", "evidence", "source"]),
        ("PROBLEM-SOLUTION MATRIX", data["cases"], ["id", "title", "problem", "stackId", "solution", "source"]),
        ("COMPATIBILITY", data["compatibility"], ["id", "pair", "classification", "evidence", "source"]),
        ("INFRASTRUCTURE COSTS", data["costs"], ["id", "scenario", "monthlyUSD", "annualUSD", "type", "source"]),
        ("COST COMPONENTS", data["costBreakdown"], ["id", "scenarioId", "component", "monthlyUSD", "note", "type", "source"]),
        ("ARCHITECTURE", [{"evidence": data["architecture"]}], ["evidence"]),
        ("ROADMAP", data["roadmap"], ["id", "evidence", "source"]),
        ("RESEARCH SECTIONS", data["reportSections"], ["id", "title", "start", "end", "text", "source"]),
    ]:
        ws = wb.create_sheet(name)
        ws.append(columns)
        for item in rows:
            ws.append([item.get(key, "") for key in columns])
        ws.freeze_panes = "A2"
        ws.auto_filter.ref = ws.dimensions
    ws = wb.create_sheet("SOURCE REPORT")
    ws.append(["Chunk", "Original report text"])
    for i in range(0, len(data["report"]), 30000):
        ws.append([i // 30000 + 1, data["report"][i:i + 30000]])
    path.parent.mkdir(parents=True, exist_ok=True)
    wb.save(path)
    return True


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, default=SOURCE)
    parser.add_argument("--validate", action="store_true")
    args = parser.parse_args()
    if args.validate:
        data = json.loads(OUT.read_text(encoding="utf-8"))
        data.update(json.loads(SOURCE_OUT.read_text(encoding="utf-8")))
        source_text = read_source(args.source)
        expected = {"technologies": 21, "benchmarks": 7, "cases": 28, "compatibility": 13,
                    "costs": 6, "costBreakdown": 42, "roadmap": 4}
        for key, count in expected.items():
            if len(data[key]) != count:
                raise ValueError(f"Expected {count} {key}; found {len(data[key])}")
        if data["report"] != source_text or data["metadata"]["sha256"] != hashlib.sha256(source_text.encode("utf-8")).hexdigest():
            raise ValueError("Generated dataset differs from source report")
        for key in ["technologies", "benchmarks", "cases", "compatibility", "costs", "costBreakdown", "roadmap"]:
            ids = [record["id"] for record in data[key]]
            if len(ids) != len(set(ids)):
                raise ValueError(f"Duplicate IDs in {key}")
        for item in data["technologies"] + data["benchmarks"] + data["roadmap"]:
            if item["evidence"] not in source_text:
                raise ValueError(f"Evidence missing from source: {item['id']}")
        for case in data["cases"]:
            if case["solution"] not in source_text or case["stackId"] != f"STACK-{case['id'][-3:]}":
                raise ValueError(f"Invalid case source or stack relationship: {case['id']}")
        for cost in data["costs"]:
            total = sum(item["monthlyUSD"] for item in data["costBreakdown"] if item["scenarioId"] == cost["id"])
            if abs(total - cost["monthlyUSD"]) > 0.001:
                raise ValueError(f"Cost component mismatch: {cost['id']}")
        if data["architecture"] not in source_text:
            raise ValueError("Architecture excerpt missing from source")
        sections = data["reportSections"]
        if len(sections) != 12 or "".join(item["text"] for item in sections) != source_text:
            raise ValueError("Research section coverage differs from source")
        if any(item["text"] != source_text[item["start"]:item["end"]] for item in sections):
            raise ValueError("Research section offsets differ from source")
        with ZipFile(ROOT / "research" / "Fullstack_Tech_Stack_Research.xlsx") as archive:
            if archive.testzip() is not None:
                raise ValueError("Generated workbook is corrupt")
        print("Validated source integrity, 21 technologies, 7 benchmark groups, 28 cases, 13 compatibility pairs, 6 cost scenarios, and workbook")
        return
    text = read_source(args.source)
    data = parse(text)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    structured = {key: value for key, value in data.items() if key not in {"report", "reportSections"}}
    source_document = {key: data[key] for key in ("report", "reportSections")}
    OUT.write_text(json.dumps(structured, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    SOURCE_OUT.write_text(json.dumps(source_document, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    made_workbook = workbook(data, ROOT / "research" / "Fullstack_Tech_Stack_Research.xlsx")
    with ZipFile(ROOT / "research" / "Fullstack_Tech_Stack_Research.xlsx") as archive:
        worksheet_count = sum(name.startswith("xl/worksheets/sheet") and name.endswith(".xml") for name in archive.namelist())
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.write_text(json.dumps({"sourceSha256": data["metadata"]["sha256"], "sourceType": "TXT",
                                  "worksheetCount": worksheet_count, "structuredTechnologies": 21,
                                  "structuredCategories": 2, "benchmarkGroups": 7, "projectCases": 28,
                                  "compatibilityPairs": 13, "costScenarios": 6, "costComponents": 42,
                                  "roadmapPhases": 4, "duplicateStructuredIds": 0, "sourceUrlsInTxt": len(re.findall(r"https?://", text)),
                                  "sourceSections": len(data["reportSections"]),
                                  "workbookGenerated": made_workbook, "limitations": data["metadata"]["limitations"]}, indent=2) + "\n", encoding="utf-8")
    print(f"Imported {len(data['technologies'])} technologies, {len(data['benchmarks'])} benchmarks, {len(data['cases'])} cases, {len(data['compatibility'])} compatibility pairs, {len(data['costs'])} cost scenarios; workbook={made_workbook}")


if __name__ == "__main__":
    main()
