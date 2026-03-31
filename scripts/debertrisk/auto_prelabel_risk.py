import json
import re
from pathlib import Path
from collections import Counter

# ================= CONFIG =================
INPUT_FILE = Path("data/gold/clauses_gold_train.jsonl")
OUTPUT_FILE = Path("data/risk/clauses_risk_auto.jsonl")

OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)

# ================= RISK LABELS =================
RISK_LEVELS = ["Low", "Medium", "High", "Critical"]

# ================= LEXICAL SIGNALS =================
STRONG_RISK_TERMS = [
    "terminate immediately",
    "without notice",
    "sole discretion",
    "at any time",
    "no liability",
    "indemnify",
    "penalty",
    "liquidated damages",
    "injunction",
    "waive",
    "exclusive jurisdiction",
]

MEDIUM_RISK_TERMS = [
    "may terminate",
    "subject to",
    "material breach",
    "reasonable efforts",
    "written notice",
    "confidential",
    "governing law",
]

LOW_RISK_TERMS = [
    "shall cooperate",
    "good faith",
    "mutually agreed",
    "commercially reasonable",
]

# ================= CLAUSE TYPE PRIOR =================
# IMPORTANT: asymmetric risk logic
CLAUSE_TYPE_PRIOR = {
    "Termination": "High",
    "Payment": "Medium",
    "Indemnity": "Critical",
    "Limitation_of_Liability": "High",
    "Confidentiality": "Low",
    "Assignment": "Medium",
    "IP": "Medium",
    "Dispute_Resolution": "Medium",
    "Governing_Law": "Low",
    "Other": "Low",
}

# ================= HELPERS =================
def normalize(text: str) -> str:
    return re.sub(r"\s+", " ", text.lower()).strip()

def count_matches(text, terms):
    return sum(1 for t in terms if t in text)

def bump_risk(level, steps=1):
    idx = RISK_LEVELS.index(level)
    return RISK_LEVELS[min(idx + steps, len(RISK_LEVELS) - 1)]

def drop_risk(level, steps=1):
    idx = RISK_LEVELS.index(level)
    return RISK_LEVELS[max(idx - steps, 0)]

# ================= CORE LOGIC =================
def infer_risk(clause_text: str, clause_type: str) -> str:
    text = normalize(clause_text)

    # 1️⃣ Start with clause-type prior
    risk = CLAUSE_TYPE_PRIOR.get(clause_type, "Low")

    # 2️⃣ Lexical signal overrides
    strong = count_matches(text, STRONG_RISK_TERMS)
    medium = count_matches(text, MEDIUM_RISK_TERMS)
    low = count_matches(text, LOW_RISK_TERMS)

    if strong >= 1:
        risk = bump_risk(risk, steps=2)

    elif medium >= 2:
        risk = bump_risk(risk, steps=1)

    elif low >= 2 and strong == 0:
        risk = drop_risk(risk, steps=1)

    # 3️⃣ Clause-type hard overrides (legal asymmetry)
    if clause_type == "Indemnity" and strong >= 1:
        risk = "Critical"

    if clause_type == "Termination" and "without notice" in text:
        risk = "Critical"

    if clause_type == "Payment" and ("penalty" in text or "interest" in text):
        risk = bump_risk(risk, 1)

    return risk

# ================= MAIN =================
stats = Counter()
written = 0

with open(INPUT_FILE, "r", encoding="utf-8") as fin, \
     open(OUTPUT_FILE, "w", encoding="utf-8") as fout:

    for line in fin:
        obj = json.loads(line)

        clause_id = obj["id"]
        text = obj["text"]
        clause_type = obj["label"]

        risk = infer_risk(text, clause_type)
        stats[risk] += 1

        out = {
            "id": clause_id,
            "text": text,
            "clause_type": clause_type,
            "risk_label": risk,
            "verified": False
        }

        fout.write(json.dumps(out, ensure_ascii=False) + "\n")
        written += 1

print(f"\n✅ Auto risk labeling complete")
print(f"📄 Output: {OUTPUT_FILE}")
print(f"🧾 Clauses processed: {written}")
print("\n📊 Risk distribution:")
for k, v in stats.items():
    print(f"{k:<10} {v}")
