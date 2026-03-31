import os
import json
import torch
from torch.utils.data import DataLoader
from transformers import LongformerTokenizerFast, LongformerForTokenClassification
from torch.optim import AdamW
from torch.nn import CrossEntropyLoss

from dataset_longformer import ClauseDataset

# ---------------- CONFIG ----------------
MODEL_NAME = "allenai/longformer-base-4096"
BIO_DATA_DIR = "/content/data/windows"
OUTPUT_DIR = "/content/models/longformer_clause_seg_v4"

MAX_LENGTH = 4096
EPOCHS = 3
BATCH_SIZE = 1
GRAD_ACCUM = 8
LR = 2e-5

# ---------------- DEVICE ----------------
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print("Using device:", device)

# ---------------- TOKENIZER + MODEL ----------------
tokenizer = LongformerTokenizerFast.from_pretrained(
    MODEL_NAME,
    add_prefix_space=True
)

model = LongformerForTokenClassification.from_pretrained(
    MODEL_NAME,
    num_labels=2  # o, B
)
model.to(device)

# ---------------- LOAD DATA ----------------
bio_files = [
    os.path.join(BIO_DATA_DIR, f)
    for f in os.listdir(BIO_DATA_DIR)
    if f.endswith(".bio")
]

train_dataset = ClauseDataset(
    bio_files=bio_files,
    tokenizer=tokenizer,
    max_length=MAX_LENGTH
)

assert len(train_dataset) > 0, "❌ No training samples loaded"

train_loader = DataLoader(
    train_dataset,
    batch_size=BATCH_SIZE,
    shuffle=True
)

# ---------------- LOSS + OPTIMIZER ----------------
optimizer = AdamW(model.parameters(), lr=LR)

loss_fct = CrossEntropyLoss(
    weight=torch.tensor([0.3, 5.0]).to(device),  # o vs B
    ignore_index=-100
)

# ---------------- TRAIN ----------------
model.train()
global_step = 0

for epoch in range(EPOCHS):
    print(f"\n===== EPOCH {epoch + 1} =====")
    total_loss = 0.0

    for step, batch in enumerate(train_loader):
        input_ids = batch["input_ids"].to(device)
        attention_mask = batch["attention_mask"].to(device)
        labels = batch["labels"].to(device)

        outputs = model(
            input_ids=input_ids,
            attention_mask=attention_mask
        )

        loss = loss_fct(
            outputs.logits.view(-1, 2),
            labels.view(-1)
        )

        loss = loss / GRAD_ACCUM
        loss.backward()

        if (step + 1) % GRAD_ACCUM == 0:
            optimizer.step()
            optimizer.zero_grad()
            global_step += 1

        total_loss += loss.item()

        if step % 10 == 0:
            print(f"Step {step} | Loss: {loss.item():.4f}")

    print(f"Epoch {epoch + 1} avg loss: {total_loss / len(train_loader):.4f}")

# ---------------- SAVE ----------------
os.makedirs(OUTPUT_DIR, exist_ok=True)

model.save_pretrained(OUTPUT_DIR)
tokenizer.save_pretrained(OUTPUT_DIR)

with open(os.path.join(OUTPUT_DIR, "label_map.json"), "w") as f:
    json.dump({"o": 0, "B": 1}, f, indent=2)

print(f"\n✅ Model saved to {OUTPUT_DIR}")
