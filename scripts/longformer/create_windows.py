from pathlib import Path

BIO_DIR = Path("data/bio_labels")
OUT_DIR = Path("data/windows")

MAX_LEN = 4096
OVERLAP = 256

OUT_DIR.mkdir(parents=True, exist_ok=True)

def load_bio(file):
    tokens, labels = [], []
    for line in file.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        tok, lab = line.split()
        tokens.append(tok)
        labels.append(lab)
    return tokens, labels

def save_window(tokens, labels, idx, base):
    out = []
    for t, l in zip(tokens, labels):
        out.append(f"{t}\t{l}")
    (OUT_DIR / f"{base}_win_{idx}.bio").write_text(
        "\n".join(out),
        encoding="utf-8"
    )


for bio_file in BIO_DIR.glob("*.bio"):
    tokens, labels = load_bio(bio_file)
    start = 0
    idx = 0

    while start < len(tokens):
        end = min(start + MAX_LEN, len(tokens))
        save_window(tokens[start:end], labels[start:end], idx, bio_file.stem)
        idx += 1
        start += MAX_LEN - OVERLAP

print("Window creation completed.")
