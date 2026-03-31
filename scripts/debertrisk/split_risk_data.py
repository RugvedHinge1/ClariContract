import json
import random
from collections import defaultdict
from pathlib import Path

# ---------------- CONFIG ----------------
INPUT_FILE = Path("data/risk/clauses_risk_gold.jsonl")
TRAIN_OUT  = Path("data/risk/clauses_risk_train.jsonl")
VAL_OUT    = Path("data/risk/clauses_risk_val.jsonl")

TRAIN_RATIO = 0.8
SEED = 42

random.seed(SEED)

# ---------------- LOAD & NORMALIZE ----------------
by_risk = defaultdict(list)
skipped = 0

with INPUT_FILE.open("r", encoding="utf-8") as f:
    for line_no, line in enumerate(f, 1):
        line = line.strip()
        if not line:
            continue

        try:
            obj = json.loads(line)
        except json.JSONDecodeError:
            print(f"❌ Invalid JSON at line {line_no}")
            skipped += 1
            continue

        # 🔑 FINAL RISK LOGIC
        if "corrected_risk" in obj:
            risk = obj["corrected_risk"]
        elif "risk" in obj:
            risk = obj["risk"]
        else:
            print(f"❌ Missing risk label at line {line_no}")
            skipped += 1
            continue

        # Normalize
        obj["risk"] = risk
        obj.pop("corrected_risk", None)
        obj.pop("verified", None)

        by_risk[risk].append(obj)

# ---------------- STRATIFIED SPLIT ----------------
train, val = [], []

for risk, items in by_risk.items():
    random.shuffle(items)
    split = int(len(items) * TRAIN_RATIO)
    train.extend(items[:split])
    val.extend(items[split:])

random.shuffle(train)
random.shuffle(val)

# ---------------- SAVE ----------------
TRAIN_OUT.parent.mkdir(parents=True, exist_ok=True)

with TRAIN_OUT.open("w", encoding="utf-8") as f:
    for obj in train:
        f.write(json.dumps(obj, ensure_ascii=False) + "\n")

with VAL_OUT.open("w", encoding="utf-8") as f:
    for obj in val:
        f.write(json.dumps(obj, ensure_ascii=False) + "\n")

# ---------------- REPORT ----------------
print("\n✅ Risk data prepared successfully")
print(f"Train clauses: {len(train)}")
print(f"Val clauses  : {len(val)}")
print(f"⚠️ Skipped   : {skipped}")

print("\n📊 Risk distribution (train):")
for k, v in sorted(by_risk.items()):
    print(f"{k:10s} → {len(v)} total")
