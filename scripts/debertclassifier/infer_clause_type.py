import json
import torch
from pathlib import Path
from tqdm import tqdm
from transformers import AutoTokenizer, AutoModelForSequenceClassification

# ================= CONFIG =================
MODEL_DIR = "models/debertclassifier"
INPUT_FILE = "data/gold/clauses_gold_final.jsonl"
OUTPUT_FILE = "data/predictions/clauses_type_predictions.jsonl"
MAX_LENGTH = 512

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# ================= LOAD LABEL MAP =================
with open(Path(MODEL_DIR) / "label_map.json", "r", encoding="utf-8") as f:
    label_map = json.load(f)

id2label = {v: k for k, v in label_map.items()}

# ================= LOAD MODEL =================
tokenizer = AutoTokenizer.from_pretrained(
    "microsoft/deberta-v3-base",
    use_fast=False
)

model = AutoModelForSequenceClassification.from_pretrained(MODEL_DIR)
model.to(DEVICE)
model.eval()

print("✅ DeBERTa clause-type model loaded")

# ================= LOAD CLAUSES =================
clauses = []
with open(INPUT_FILE, "r", encoding="utf-8") as f:
    for line in f:
        clauses.append(json.loads(line))

print(f"📄 Clauses loaded: {len(clauses)}")

# ================= INFERENCE =================
results = []

for clause in tqdm(clauses, desc="🔍 Running clause-type inference"):
    enc = tokenizer(
        clause["text"],
        truncation=True,
        padding="max_length",
        max_length=MAX_LENGTH,
        return_tensors="pt"
    )

    with torch.no_grad():
        outputs = model(
            input_ids=enc["input_ids"].to(DEVICE),
            attention_mask=enc["attention_mask"].to(DEVICE)
        )

    probs = torch.softmax(outputs.logits, dim=-1)[0]
    label_id = probs.argmax().item()

    results.append({
        "id": clause["id"],
        "text": clause["text"],
        "clause_type": id2label[label_id],
        "confidence": round(float(probs[label_id]), 4)
    })

# ================= SAVE =================
Path("data/predictions").mkdir(parents=True, exist_ok=True)

with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
    for r in results:
        f.write(json.dumps(r, ensure_ascii=False) + "\n")

print("✅ Clause-type inference completed")
print("📄 Output saved to:", OUTPUT_FILE)
