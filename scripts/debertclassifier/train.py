import os
import json
import torch
import numpy as np
import random
from torch.utils.data import DataLoader, random_split
from transformers import (
    AutoModelForSequenceClassification,
    get_linear_schedule_with_warmup
)
from torch.optim import AdamW
from sklearn.utils.class_weight import compute_class_weight
from sklearn.metrics import classification_report
from tqdm import tqdm

from dataset import ClauseTypeDataset

# ---------------- CONFIG ----------------
MODEL_NAME = "microsoft/deberta-v3-base"
DATA_PATH = "/kaggle/input/bigllmdataset/clauses_gold_train.jsonl"
OUTPUT_DIR = "/kaggle/working/models/deberta_clause_type"

EPOCHS = 6
BATCH_SIZE = 8
LR = 2e-5
MAX_LENGTH = 512

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# ---------------- SEEDS ----------------
random.seed(42)
np.random.seed(42)
torch.manual_seed(42)
if torch.cuda.is_available():
    torch.cuda.manual_seed_all(42)

# ---------------- LABELS ----------------
LABELS = [
    "Termination",
    "Payment",
    "Indemnity",
    "Confidentiality",
    "Limitation_of_Liability",
    "IP",
    "Assignment",
    "Dispute_Resolution",
    "Governing_Law",
    "Other"
]

label2id = {l: i for i, l in enumerate(LABELS)}
id2label = {i: l for l, i in label2id.items()}

# ---------------- DATASET ----------------
dataset = ClauseTypeDataset(
    DATA_PATH,
    label2id,
    max_length=MAX_LENGTH,
    model_name=MODEL_NAME
)

train_size = int(0.8 * len(dataset))
val_size = len(dataset) - train_size
train_dataset, val_dataset = random_split(dataset, [train_size, val_size])

train_loader = DataLoader(train_dataset, batch_size=BATCH_SIZE, shuffle=True)
val_loader = DataLoader(val_dataset, batch_size=BATCH_SIZE)

# ---------------- CLASS WEIGHTS (TRAIN ONLY) ----------------
train_labels = np.array([dataset.samples[i]["label"] for i in train_dataset.indices])
present_classes = np.unique(train_labels)

weights = compute_class_weight(
    class_weight="balanced",
    classes=present_classes,
    y=train_labels
)

class_weights = np.ones(len(LABELS), dtype=np.float32)
for i, cls in enumerate(present_classes):
    class_weights[cls] = weights[i]

class_weights = torch.tensor(class_weights).to(DEVICE)

# ---------------- MODEL ----------------
model = AutoModelForSequenceClassification.from_pretrained(
    MODEL_NAME,
    num_labels=len(LABELS),
    id2label=id2label,
    label2id=label2id
).to(DEVICE)

optimizer = AdamW(model.parameters(), lr=LR)

scheduler = get_linear_schedule_with_warmup(
    optimizer,
    num_warmup_steps=0,
    num_training_steps=len(train_loader) * EPOCHS
)

loss_fn = torch.nn.CrossEntropyLoss(weight=class_weights)

# ---------------- TRAIN ----------------
for epoch in range(EPOCHS):
    model.train()
    total_loss = 0
    loop = tqdm(train_loader, desc=f"Epoch {epoch+1}")

    for batch in loop:
        optimizer.zero_grad()

        input_ids = batch["input_ids"].to(DEVICE)
        attention_mask = batch["attention_mask"].to(DEVICE)
        labels = batch["labels"].to(DEVICE)

        outputs = model(
            input_ids=input_ids,
            attention_mask=attention_mask,
            labels=labels
        )

        loss = outputs.loss
        loss.backward()

        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        optimizer.step()
        scheduler.step()

        total_loss += loss.item()
        loop.set_postfix(loss=loss.item())

    print(f"Epoch {epoch+1} avg train loss: {total_loss / len(train_loader):.4f}")

    # ---------------- VALIDATION ----------------
    model.eval()
    preds, labels_all = [], []

    with torch.no_grad():
        for batch in val_loader:
            input_ids = batch["input_ids"].to(DEVICE)
            attention_mask = batch["attention_mask"].to(DEVICE)
            labels = batch["labels"].to(DEVICE)

            outputs = model(input_ids=input_ids, attention_mask=attention_mask)
            preds.extend(outputs.logits.argmax(-1).cpu().numpy())
            labels_all.extend(labels.cpu().numpy())

    unique_labels = sorted(set(labels_all))
    target_names = [id2label[i] for i in unique_labels]

    print(classification_report(
        labels_all,
        preds,
        labels=unique_labels,
        target_names=target_names,
        digits=4
    ))

# ---------------- SAVE ----------------
os.makedirs(OUTPUT_DIR, exist_ok=True)
model.save_pretrained(OUTPUT_DIR)

with open(os.path.join(OUTPUT_DIR, "label_map.json"), "w") as f:
    json.dump(label2id, f, indent=2)

print(f"\n✅ Model saved to {OUTPUT_DIR}")
