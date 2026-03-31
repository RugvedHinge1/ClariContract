import re
from pathlib import Path

INPUT_DIR = Path("data/phase1_cuad")
OUTPUT_DIR = Path("data/segmentation_raw")

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

def split_clauses(text):
    # Common legal split patterns
    patterns = [
        r"\n\s*\n",                # paragraph breaks
        r"\n\s*SECTION\s+\d+",
        r"\n\s*ARTICLE\s+\d+",
        r"\n\s*\d+\.\s+",          # 1. , 2. etc
        r"\n\s*\(\w\)\s+",         # (a), (b)
    ]

    combined = "|".join(patterns)
    chunks = re.split(combined, text, flags=re.IGNORECASE)

    # Clean
    return [c.strip() for c in chunks if len(c.strip()) > 100]

for txt_file in INPUT_DIR.glob("*.txt"):
    text = txt_file.read_text(encoding="utf-8", errors="ignore")
    clauses = split_clauses(text)

    out_file = OUTPUT_DIR / txt_file.name
    with open(out_file, "w", encoding="utf-8") as f:
        for idx, clause in enumerate(clauses):
            f.write(f"\n\n--- CLAUSE {idx+1} ---\n\n")
            f.write(clause)

print("Initial clause segmentation completed.")
