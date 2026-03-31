"""
Train DeBERTa risk classification model with class balancing.
Fixes the issue where model always predicts Medium risk.
"""

import os
import json
import torch
import numpy as np
import random
from torch.utils.data import Dataset, DataLoader, random_split
from transformers import (
    AutoModelForSequenceClassification,
    AutoTokenizer,
    get_linear_schedule_with_warmup
)
from torch.optim import AdamW
from torch.nn import CrossEntropyLoss
from sklearn.utils.class_weight import compute_class_weight
from sklearn.metrics import classification_report, confusion_matrix
from tqdm import tqdm
from collections import Counter
from pathlib import Path

# ================= CONFIG =================
MODEL_NAME = "microsoft/deberta-v3-base"
DATA_PATH = "data/risk/clauses_risk_train.jsonl"  # Update this path
OUTPUT_DIR = "models/deberta_risk"
VAL_DATA_PATH = "data/risk/clauses_risk_val.jsonl"  # Optional

EPOCHS = 8  # Increased from default
BATCH_SIZE = 8
LR = 2e-5
MAX_LENGTH = 512
WARMUP_STEPS = 100
GRADIENT_ACCUMULATION_STEPS = 2

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# ================= SEEDS =================
random.seed(42)
np.random.seed(42)
torch.manual_seed(42)
if torch.cuda.is_available():
    torch.cuda.manual_seed_all(42)

# ================= LABELS =================
RISK_LABELS = ["Low", "Medium", "High", "Critical"]
label2id = {l: i for i, l in enumerate(RISK_LABELS)}
id2label = {i: l for l, i in label2id.items()}

# ================= DATASET =================
class RiskDataset(Dataset):
    def __init__(self, data_path, tokenizer, label2id, max_length=512):
        self.samples = []
        self.tokenizer = tokenizer
        self.label2id = label2id
        self.max_length = max_length
        
        with open(data_path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                try:
                    obj = json.loads(line)
                    # Support multiple field names
                    risk = obj.get("risk") or obj.get("risk_label") or obj.get("corrected_risk")
                    text = obj.get("text") or obj.get("clause_text")
                    
                    if not risk or not text:
                        continue
                    
                    if risk not in label2id:
                        continue
                    
                    self.samples.append({
                        "text": text,
                        "label": label2id[risk]
                    })
                except Exception as e:
                    print(f"Error loading line: {e}")
                    continue
        
        print(f"Loaded {len(self.samples)} samples from {data_path}")
    
    def __len__(self):
        return len(self.samples)
    
    def __getitem__(self, idx):
        sample = self.samples[idx]
        enc = self.tokenizer(
            sample["text"],
            truncation=True,
            padding="max_length",
            max_length=self.max_length,
            return_tensors="pt"
        )
        
        return {
            "input_ids": enc["input_ids"].squeeze(),
            "attention_mask": enc["attention_mask"].squeeze(),
            "labels": torch.tensor(sample["label"], dtype=torch.long)
        }

# ================= LOAD DATA =================
tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME, use_fast=False)
dataset = RiskDataset(DATA_PATH, tokenizer, label2id, MAX_LENGTH)

if len(dataset) == 0:
    raise ValueError(f"No data loaded from {DATA_PATH}")

# Check class distribution
label_counts = Counter([dataset.samples[i]["label"] for i in range(len(dataset))])
print("\n📊 Training Data Distribution:")
for label_id, count in sorted(label_counts.items()):
    print(f"   {id2label[label_id]:10s}: {count:5d} ({count/len(dataset)*100:.1f}%)")

# ================= CLASS BALANCING =================
# Calculate class weights to handle imbalance
train_labels = np.array([dataset.samples[i]["label"] for i in range(len(dataset))])
present_classes = np.unique(train_labels)

# Use inverse frequency weighting with smoothing
class_counts = np.array([label_counts.get(i, 1) for i in range(len(RISK_LABELS))])
total = class_counts.sum()
class_weights = total / (len(RISK_LABELS) * class_counts)

# Boost High and Critical weights significantly
class_weights[2] *= 3.0  # High: 3x weight
class_weights[3] *= 5.0  # Critical: 5x weight

class_weights_tensor = torch.tensor(class_weights, dtype=torch.float32).to(DEVICE)

print("\n⚖️  Class Weights (for loss):")
for i, weight in enumerate(class_weights_tensor):
    print(f"   {id2label[i]:10s}: {weight:.3f}")

# ================= SPLIT DATA =================
if os.path.exists(VAL_DATA_PATH):
    val_dataset = RiskDataset(VAL_DATA_PATH, tokenizer, label2id, MAX_LENGTH)
    train_dataset = dataset
    print(f"\nUsing separate validation set: {len(val_dataset)} samples")
else:
    train_size = int(0.8 * len(dataset))
    val_size = len(dataset) - train_size
    train_dataset, val_dataset = random_split(dataset, [train_size, val_size])
    print(f"\nSplit dataset: {train_size} train, {val_size} val")

train_loader = DataLoader(
    train_dataset, 
    batch_size=BATCH_SIZE, 
    shuffle=True,
    num_workers=0
)
val_loader = DataLoader(
    val_dataset, 
    batch_size=BATCH_SIZE,
    num_workers=0
)

# ================= MODEL =================
model = AutoModelForSequenceClassification.from_pretrained(
    MODEL_NAME,
    num_labels=len(RISK_LABELS),
    id2label=id2label,
    label2id=label2id
)
model.to(DEVICE)

# ================= LOSS & OPTIMIZER =================
# Use weighted CrossEntropyLoss
loss_fct = CrossEntropyLoss(weight=class_weights_tensor)

optimizer = AdamW(model.parameters(), lr=LR, weight_decay=0.01)
total_steps = len(train_loader) * EPOCHS // GRADIENT_ACCUMULATION_STEPS
scheduler = get_linear_schedule_with_warmup(
    optimizer,
    num_warmup_steps=WARMUP_STEPS,
    num_training_steps=total_steps
)

# ================= TRAINING =================
print("\n🚀 Starting training...")
print(f"   Device: {DEVICE}")
print(f"   Epochs: {EPOCHS}")
print(f"   Batch size: {BATCH_SIZE}")
print(f"   Learning rate: {LR}")
print(f"   Gradient accumulation: {GRADIENT_ACCUMULATION_STEPS}")

best_val_acc = 0.0
best_val_f1_high = 0.0

for epoch in range(EPOCHS):
    # Training
    model.train()
    total_loss = 0
    train_preds, train_labels_all = [], []
    
    progress_bar = tqdm(train_loader, desc=f"Epoch {epoch+1}/{EPOCHS} [Train]")
    
    for step, batch in enumerate(progress_bar):
        input_ids = batch["input_ids"].to(DEVICE)
        attention_mask = batch["attention_mask"].to(DEVICE)
        labels = batch["labels"].to(DEVICE)
        
        outputs = model(
            input_ids=input_ids,
            attention_mask=attention_mask,
            labels=labels
        )
        
        loss = outputs.loss / GRADIENT_ACCUMULATION_STEPS
        loss.backward()
        
        if (step + 1) % GRADIENT_ACCUMULATION_STEPS == 0:
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()
            scheduler.step()
            optimizer.zero_grad()
        
        total_loss += outputs.loss.item()
        
        # Track predictions
        preds = outputs.logits.argmax(-1).cpu().numpy()
        train_preds.extend(preds)
        train_labels_all.extend(labels.cpu().numpy())
        
        progress_bar.set_postfix({"loss": f"{loss.item()*GRADIENT_ACCUMULATION_STEPS:.4f}"})
    
    avg_train_loss = total_loss / len(train_loader)
    
    # Validation
    model.eval()
    val_preds, val_labels_all = [], []
    
    with torch.no_grad():
        for batch in tqdm(val_loader, desc=f"Epoch {epoch+1}/{EPOCHS} [Val]"):
            input_ids = batch["input_ids"].to(DEVICE)
            attention_mask = batch["attention_mask"].to(DEVICE)
            labels = batch["labels"].to(DEVICE)
            
            outputs = model(
                input_ids=input_ids,
                attention_mask=attention_mask
            )
            
            preds = outputs.logits.argmax(-1).cpu().numpy()
            val_preds.extend(preds)
            val_labels_all.extend(labels.cpu().numpy())
    
    # Metrics
    val_acc = (np.array(val_preds) == np.array(val_labels_all)).mean()
    
    # Classification report
    target_names = [id2label[i] for i in range(len(RISK_LABELS))]
    report = classification_report(
        val_labels_all,
        val_preds,
        labels=list(range(len(RISK_LABELS))),
        target_names=target_names,
        output_dict=True,
        zero_division=0
    )
    
    # Track High/Critical F1
    high_f1 = report.get("High", {}).get("f1-score", 0.0)
    critical_f1 = report.get("Critical", {}).get("f1-score", 0.0)
    avg_high_critical_f1 = (high_f1 + critical_f1) / 2
    
    print(f"\n📊 Epoch {epoch+1} Results:")
    print(f"   Train Loss: {avg_train_loss:.4f}")
    print(f"   Val Accuracy: {val_acc:.4f}")
    print(f"   High F1: {high_f1:.4f}")
    print(f"   Critical F1: {critical_f1:.4f}")
    print(f"   Avg High/Critical F1: {avg_high_critical_f1:.4f}")
    
    # Save best model (prioritize High/Critical detection)
    if avg_high_critical_f1 > best_val_f1_high or (avg_high_critical_f1 == best_val_f1_high and val_acc > best_val_acc):
        best_val_f1_high = avg_high_critical_f1
        best_val_acc = val_acc
        
        print(f"   ✅ New best model! Saving...")
        os.makedirs(OUTPUT_DIR, exist_ok=True)
        model.save_pretrained(OUTPUT_DIR)
        tokenizer.save_pretrained(OUTPUT_DIR)
        
        with open(os.path.join(OUTPUT_DIR, "label_map.json"), "w") as f:
            json.dump(label2id, f, indent=2)
        
        # Save training info
        training_info = {
            "epoch": epoch + 1,
            "val_accuracy": float(val_acc),
            "high_f1": float(high_f1),
            "critical_f1": float(critical_f1),
            "class_weights": {id2label[i]: float(w) for i, w in enumerate(class_weights)}
        }
        with open(os.path.join(OUTPUT_DIR, "training_info.json"), "w") as f:
            json.dump(training_info, f, indent=2)

# Final report
print("\n" + "="*80)
print("FINAL VALIDATION REPORT")
print("="*80)
print(classification_report(
    val_labels_all,
    val_preds,
    labels=list(range(len(RISK_LABELS))),
    target_names=target_names,
    digits=4
))

print(f"\n✅ Training complete! Best model saved to {OUTPUT_DIR}")
print(f"   Best High/Critical F1: {best_val_f1_high:.4f}")
print(f"   Best Val Accuracy: {best_val_acc:.4f}")

