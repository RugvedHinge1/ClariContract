import json
from collections import Counter
from pathlib import Path

INPUT = Path("data/gold/clauses_gold_final.jsonl")
OUTPUT = Path("data/gold/clauses_gold_train.jsonl")

MIN_COUNT = 10  # threshold

# Load data
records = []
labels = []

with INPUT.open("r", encoding="utf-8") as f:
    for line in f:
        obj = json.loads(line)
        records.append(obj)
        labels.append(obj["label"])

counts = Counter(labels)
print("Original distribution:")
for k, v in counts.most_common():
    print(f"{k:25} {v}")

# Remap rare labels
def remap(label):
    return label if counts[label] >= MIN_COUNT else "Other"

clean = []
for r in records:
    clean.append({
        "id": r["id"],
        "text": r["text"],
        "label": remap(r["label"])
    })

# Save
with OUTPUT.open("w", encoding="utf-8") as f:
    for r in clean:
        f.write(json.dumps(r, ensure_ascii=False) + "\n")

print(f"\n✅ Training file written to {OUTPUT}")
