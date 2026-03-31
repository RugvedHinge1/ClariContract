import torch
from torch.utils.data import Dataset

class ClauseDataset(Dataset):
    def __init__(self, bio_files, tokenizer, max_length=4096):
        self.samples = []
        self.tokenizer = tokenizer
        self.max_length = max_length

        for bio_file in bio_files:
            words = []
            labels = []

            with open(bio_file, "r", encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if not line:
                        continue

                    try:
                        word, tag = line.rsplit(" ", 1)
                    except ValueError:
                        continue

                    words.append(word)
                    labels.append(1 if tag == "B" else 0)

            if not words:
                continue

            enc = tokenizer(
                words,
                is_split_into_words=True,
                truncation=True,
                padding="max_length",
                max_length=self.max_length,
                return_tensors="pt"
            )

            word_ids = enc.word_ids()
            aligned_labels = []

            prev_word_id = None
            for wid in word_ids:
                if wid is None:
                    aligned_labels.append(-100)
                elif wid != prev_word_id:
                    aligned_labels.append(labels[wid])
                else:
                    aligned_labels.append(-100)
                prev_word_id = wid

            self.samples.append({
                "input_ids": enc["input_ids"].squeeze(0),
                "attention_mask": enc["attention_mask"].squeeze(0),
                "labels": torch.tensor(aligned_labels)
            })

        print(f"✅ Loaded {len(self.samples)} training windows")

    def __len__(self):
        return len(self.samples)

    def __getitem__(self, idx):
        return self.samples[idx]
