import json
import re
from collections import defaultdict

INPUT_FILE = "data/clauses_all.jsonl"
OUTPUT_FILE = "data/clauses_autolabeled.jsonl"

def normalize(text):
    text = text.lower()
    text = re.sub(r"\s+", " ", text)
    return text.strip()

# ---------------- PATTERN LIBRARY ----------------
PATTERNS = {
    "Termination": [
        r"terminate(d|s)?",
        r"termination of this agreement",
        r"expiry|expiration",
        r"stand terminated",
        r"cease to have effect",
        r"cancel(lation)?",
        r"upon .* breach",
        r"immediate termination",
        r"right to terminate",
        r"survive(s|d)? termination",
        r"end of the term",
    ],

    "Payment": [
        r"payment(s)?",
        r"fee(s)?",
        r"consideration",
        r"amount payable",
        r"invoice(d)?",
        r"remuneration",
        r"royalt(y|ies)",
        r"compensation",
        r"cost(s)?",
        r"charges",
        r"within \d+ days",
        r"interest at .*%",
    ],

    "Confidentiality": [
        r"confidential information",
        r"confidentiality",
        r"non[- ]disclosure",
        r"nda",
        r"proprietary information",
        r"shall not disclose",
        r"keep .* confidential",
    ],

    "Indemnity": [
        r"indemnif(y|ies)",
        r"indemnification",
        r"hold harmless",
        r"defend .* against",
        r"loss(es)? damages claims",
        r"third[- ]party claim",
    ],

    "Governing_Law": [
        r"governed by the laws",
        r"laws of (india|state|country)",
        r"jurisdiction of the courts",
        r"subject to .* jurisdiction",
        r"courts at .* shall have jurisdiction",
    ],

    "Assignment": [
        r"assign(ment)?",
        r"shall not assign",
        r"transfer of this agreement",
        r"without prior written consent",
        r"novation",
    ],

    "Limitation_of_Liability": [
        r"limitation of liability",
        r"liable for",
        r"shall not be liable",
        r"maximum liability",
        r"liability shall not exceed",
        r"indirect consequential damages",
        r"loss of profits",
    ],

    "Dispute_Resolution": [
        r"dispute(s)?",
        r"arbitration",
        r"arbitrator",
        r"conciliation",
        r"litigation",
        r"settlement",
        r"alternate dispute resolution",
    ],

    "IP": [
        r"intellectual property",
        r"copyright",
        r"trademark",
        r"patent",
        r"license(d)?",
        r"ownership of .* ip",
        r"use of .* technology",
    ],
}

# Priority matters (higher = stronger)
PRIORITY = [
    "Termination",
    "Indemnity",
    "Limitation_of_Liability",
    "Payment",
    "Confidentiality",
    "Dispute_Resolution",
    "Governing_Law",
    "Assignment",
    "IP",
]

THRESHOLD = 1  # minimum score to accept label

def auto_label(text):
    text = normalize(text)
    scores = defaultdict(int)

    for label, patterns in PATTERNS.items():
        for p in patterns:
            if re.search(p, text):
                scores[label] += 1

    if not scores:
        return "Other"

    # Apply priority-aware max scoring
    best_score = max(scores.values())
    candidates = [l for l, s in scores.items() if s == best_score]

    for label in PRIORITY:
        if label in candidates and best_score >= THRESHOLD:
            return label

    return "Other"

# ---------------- RUN ----------------
with open(INPUT_FILE, "r", encoding="utf-8") as fin, \
     open(OUTPUT_FILE, "w", encoding="utf-8") as fout:

    for line in fin:
        item = json.loads(line)
        item["label"] = auto_label(item["text"])
        fout.write(json.dumps(item, ensure_ascii=False) + "\n")

print("✅ Advanced auto-prelabeling complete")
