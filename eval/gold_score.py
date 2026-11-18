"""Gold set, step 2: compare YOUR labels with the AI's labels.

Usage (from the project folder):
    uv run python eval/gold_score.py            # reads eval/gold/labels.json
    uv run python eval/gold_score.py other.json # or another labels file

The human labels are the "truth" here (that is what a gold set is). For each
paragraph we look up the AI's stored topics in data/processed/topics/ and
measure [CODE]:

  - main topic agrees : AI's first topic == your first (main) topic
  - main topic found  : your main topic is somewhere in the AI's 1-3 topics
  - exact same set    : same topics, order ignored
  - overlap (Jaccard) : shared topics / all topics named by either side, 0..1
  - per topic         : precision = when the AI says X, how often you said X
                        recall    = when you said X, how often the AI said X

Saves everything (with each disagreement, to read later) to
eval/results/gold_score.json.
"""

import json
import sys
from pathlib import Path

TOPICS_DIR = Path("data/processed/topics")
SAMPLE = Path("eval/gold/sample.json")
OUT = Path("eval/results/gold_score.json")


def ai_labels() -> dict[str, list[str]]:
    out = {}
    for f in TOPICS_DIR.glob("*.json"):
        data = json.loads(f.read_text(encoding="utf-8"))
        for key, rec in data["paragraphs"].items():
            out[f"{data['ticker']}:{key}"] = rec["topics"]
    return out


def pct(n: int, d: int) -> float | None:
    return round(100 * n / d, 1) if d else None


def summary(rows: list[dict]) -> dict:
    n = len(rows)
    return {
        "paragraphs": n,
        "main_agrees_pct": pct(sum(r["human"][0] == r["ai"][0] for r in rows), n),
        "main_found_pct": pct(sum(r["human"][0] in r["ai"] for r in rows), n),
        "exact_set_pct": pct(sum(set(r["human"]) == set(r["ai"]) for r in rows), n),
        "jaccard_avg": round(sum(r["jaccard"] for r in rows) / n, 3) if n else None,
    }


def per_topic(rows: list[dict]) -> dict:
    topics = sorted({t for r in rows for t in r["human"] + r["ai"]})
    out = {}
    for t in topics:
        tp = sum(t in r["human"] and t in r["ai"] for r in rows)
        fp = sum(t not in r["human"] and t in r["ai"] for r in rows)
        fn = sum(t in r["human"] and t not in r["ai"] for r in rows)
        p = tp / (tp + fp) if tp + fp else None
        rc = tp / (tp + fn) if tp + fn else None
        f1 = 2 * p * rc / (p + rc) if p and rc else (0.0 if p is not None and rc is not None else None)
        out[t] = {"human_count": tp + fn, "ai_count": tp + fp,
                  "precision": None if p is None else round(p, 2),
                  "recall": None if rc is None else round(rc, 2),
                  "f1": None if f1 is None else round(f1, 2)}
    return out


def main() -> None:
    labels_path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("eval/gold/labels.json")
    if not labels_path.exists():
        sys.exit(f"No labels yet: {labels_path} not found. Label in eval/gold/label.html "
                 "and download labels.json into eval/gold/.")
    # labels.json -> gold_score.json, labels_claude.json -> gold_score_claude.json
    out = OUT.with_name(labels_path.stem.replace("labels", "gold_score", 1) + ".json")
    sample = json.loads(SAMPLE.read_text(encoding="utf-8"))
    got = json.loads(labels_path.read_text(encoding="utf-8"))
    if got.get("version") != sample["version"]:
        sys.exit(f"Labels are for sample {got.get('version')}, sample is {sample['version']}.")
    ai = ai_labels()

    rows = []
    for p in sample["paragraphs"]:
        lab = got["labels"].get(str(p["id"]))
        if not lab or not lab.get("topics"):
            continue  # not labelled yet
        ai_t = ai.get(f"{p['ticker']}:{p['hash']}")
        if not ai_t:
            print(f"  warning: no AI label for paragraph {p['id']} ({p['ticker']})")
            continue
        h, a = lab["topics"], ai_t
        rows.append({"id": p["id"], "ticker": p["ticker"], "human": h, "ai": a,
                     "jaccard": round(len(set(h) & set(a)) / len(set(h) | set(a)), 3),
                     "unsure": bool(lab.get("unsure")), "note": lab.get("note", ""),
                     "text": p["text"]})

    if not rows:
        sys.exit("No labelled paragraphs to score yet.")
    sure = [r for r in rows if not r["unsure"]]
    result = {
        "sample_version": sample["version"],
        "labelled": len(rows), "of": len(sample["paragraphs"]),
        "all": summary(rows),
        "sure_only": summary(sure),
        "per_topic": per_topic(rows),
        "disagreements": [r for r in rows if set(r["human"]) != set(r["ai"])],
    }
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding="utf-8")

    s = result["all"]
    print(f"Labelled {len(rows)} of {len(sample['paragraphs'])} paragraphs "
          f"({len(rows) - len(sure)} marked unsure)\n")
    print(f"  Main topic agrees      {s['main_agrees_pct']}%")
    print(f"  Main topic in AI list  {s['main_found_pct']}%")
    print(f"  Exactly the same set   {s['exact_set_pct']}%")
    print(f"  Average overlap        {s['jaccard_avg']}")
    print(f"\n  {'topic':24} {'you':>4} {'AI':>4} {'prec':>5} {'recall':>6}")
    for t, v in sorted(result["per_topic"].items(), key=lambda kv: -kv[1]["human_count"]):
        fmt = lambda x: "  -" if x is None else f"{x:.2f}"  # noqa: E731
        print(f"  {t:24} {v['human_count']:>4} {v['ai_count']:>4} {fmt(v['precision']):>5} {fmt(v['recall']):>6}")
    print(f"\nSaved to {out} ({len(result['disagreements'])} disagreements to read).")


if __name__ == "__main__":
    main()
