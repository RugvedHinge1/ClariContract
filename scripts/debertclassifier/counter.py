import json
from collections import Counter

counter = Counter()

with open("data/gold/clauses_gold_train.jsonl", "r", encoding="utf-8") as f:
    for line in f:
        obj = json.loads(line)
        counter[obj["label"]] += 1

print("\n📊 Clause type distribution:\n")
for label, count in counter.most_common():
    print(f"{label:30} {count}")
