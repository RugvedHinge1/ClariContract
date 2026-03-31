from pathlib import Path
from transformers import AutoTokenizer
import re

INPUT_DIR = Path("data/segmentation_final")
OUTPUT_DIR = Path("data/bio_labels")
MODEL_NAME = "allenai/longformer-base-4096"

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)

CLAUSE_SPLIT_REGEX = re.compile(r"-{3,}\s*CLAUSE.*?-{3,}", re.IGNORECASE)

def process_file(text):
    lines = []

    clauses = CLAUSE_SPLIT_REGEX.split(text)

    for clause in clauses:
        clause = clause.strip()
        if not clause:
            continue

        tokens = tokenizer.tokenize(clause)

        for i, tok in enumerate(tokens):
            label = "B" if i == 0 else "I"
            lines.append(f"{tok}\t{label}")

        lines.append("")

    return "\n".join(lines)

for file in INPUT_DIR.glob("*.txt"):
    text = file.read_text(encoding="utf-8", errors="ignore")
    output = process_file(text)

    out_file = OUTPUT_DIR / f"{file.stem}.bio"
    out_file.write_text(output, encoding="utf-8")

print("BIO label generation completed (clean clauses).")
