import json
from pathlib import Path

INPUT_FILE = Path("data/gold/clauses_gold.jsonl")
OUTPUT_FILE = Path("data/gold/clauses_gold_final.jsonl")

fixed = []
bad_lines = 0

with INPUT_FILE.open("r", encoding="utf-8") as f:
    for i, raw in enumerate(f, 1):
        raw = raw.strip()
        if not raw:
            continue

        try:
            obj = json.loads(raw)
        except json.JSONDecodeError:
            bad_lines += 1
            print(f"❌ Skipping invalid JSON at line {i}")
            continue

        label = obj.get("corrected_label") or obj.get("label")

        fixed.append({
            "id": obj["id"],
            "text": obj["text"].strip(),
            "label": label
        })

with OUTPUT_FILE.open("w", encoding="utf-8") as f:
    for obj in fixed:
        f.write(json.dumps(obj, ensure_ascii=False) + "\n")

print(f"✅ Written {len(fixed)} clean clauses")
print(f"⚠️ Skipped {bad_lines} bad lines")
print(f"📄 Output: {OUTPUT_FILE}")
