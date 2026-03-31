import json
import pprint

with open("data/CUADv1.json", "r", encoding="utf-8") as f:
    raw = json.load(f)

contracts = raw["data"]

print("Total contracts:", len(contracts))
print("\n--- SAMPLE CONTRACT KEYS ---")
pprint.pprint(contracts[0].keys())

print("\n--- SAMPLE CONTRACT OBJECT (TRUNCATED) ---")
pprint.pprint({k: str(v)[:300] for k, v in contracts[0].items()})
