import json
import torch
from torch.utils.data import Dataset
from transformers import AutoTokenizer

class ClauseTypeDataset(Dataset):
    def __init__(self, jsonl_path, label2id, max_length=512, model_name="microsoft/deberta-v3-base"):
        self.samples = []
        self.label2id = label2id
        self.tokenizer = AutoTokenizer.from_pretrained(model_name)
        self.max_length = max_length

        # Load JSONL file
        with open(jsonl_path, "r", encoding="utf-8") as f:
            for line in f:
                obj = json.loads(line)
                if "label" not in obj or "text" not in obj:
                    continue
                self.samples.append({
                    "text": obj["text"],
                    "label": label2id[obj["label"]]
                })

    def __len__(self):
        return len(self.samples)

    def __getitem__(self, idx):
        item = self.samples[idx]
        enc = self.tokenizer(
            item["text"],
            truncation=True,
            padding="max_length",
            max_length=self.max_length,
            return_tensors="pt"
        )
        return {
            "input_ids": enc["input_ids"].squeeze(0),
            "attention_mask": enc["attention_mask"].squeeze(0),
            "labels": torch.tensor(item["label"], dtype=torch.long)
        }