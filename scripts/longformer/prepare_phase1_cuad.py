import json
import random
from pathlib import Path
import shutil

CUAD_JSON = Path("data/CUADv1.json")
ALL_TEXT_DIR = Path("data/extracted_text_cuad")
PHASE1_DIR = Path("data/phase1_cuad")

NUM_PHASE1_CONTRACTS = 100
MIN_TEXT_LENGTH = 1200   # IMPORTANT: long-context quality

ALL_TEXT_DIR.mkdir(parents=True, exist_ok=True)
PHASE1_DIR.mkdir(parents=True, exist_ok=True)

with open(CUAD_JSON, "r", encoding="utf-8") as f:
    raw = json.load(f)

contracts = raw["data"]
print(f"Loaded {len(contracts)} CUAD entries")

saved_files = []

for idx, obj in enumerate(contracts):
    collected = []

    for para in obj.get("paragraphs", []):
        for qa in para.get("qas", []):
            for ans in qa.get("answers", []):
                txt = ans.get("text", "").strip()
                if txt:
                    collected.append(txt)

    full_text = "\n".join(collected)

    if len(full_text) < MIN_TEXT_LENGTH:
        continue

    out_file = ALL_TEXT_DIR / f"cuad_contract_{idx}.txt"
    out_file.write_text(full_text, encoding="utf-8")
    saved_files.append((out_file, len(full_text)))

print(f"Reconstructed {len(saved_files)} long CUAD contracts")

if len(saved_files) < NUM_PHASE1_CONTRACTS:
    raise ValueError("Not enough long contracts for Phase-1")

# Sort by length (descending)
saved_files.sort(key=lambda x: x[1], reverse=True)

# Sample from top 200 longest contracts
top_candidates = saved_files[:200]

random.seed(42)
selected = random.sample(top_candidates, NUM_PHASE1_CONTRACTS)

for f, _ in selected:
    shutil.copy(f, PHASE1_DIR / f.name)

print(f"Phase-1 dataset ready with {NUM_PHASE1_CONTRACTS} long contracts")
print(f"Path: {PHASE1_DIR}")
