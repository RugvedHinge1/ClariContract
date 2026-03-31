import os
import json
import re

INPUT_DIR = "data/segmentation_final"
OUTPUT_FILE = "data/clauses_all.jsonl"

CLAUSE_REGEX = r"---\s*CLAUSE\s*\d+\s*---\s*(.*?)(?=(---\s*CLAUSE|\Z))"

def clean(text):
    return re.sub(r"\s+", " ", text).strip()

all_clauses = []
clause_id = 1

for fname in os.listdir(INPUT_DIR):
    if not fname.endswith(".txt"):
        continue

    path = os.path.join(INPUT_DIR, fname)
    with open(path, "r", encoding="utf-8") as f:
        text = f.read()

    clauses = re.findall(CLAUSE_REGEX, text, flags=re.S)

    for clause, _ in clauses:
        clause_text = clean(clause)
        if len(clause_text.split()) < 5:
            continue

        all_clauses.append({
            "id": f"clause_{clause_id}",
            "source_file": fname,
            "text": clause_text
        })
        clause_id += 1

with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
    for c in all_clauses:
        f.write(json.dumps(c, ensure_ascii=False) + "\n")

print(f"✅ Saved {len(all_clauses)} clauses to {OUTPUT_FILE}")
