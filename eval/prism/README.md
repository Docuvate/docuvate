# Prism trainer and benchmark

CPU only. No research weights are shipped. This trains the direct and relation paths. The fusion
path and its dataset have their own trainer in the private repository `Docuvate/prism-data` (ADR 025).

## Data (JSONL, one document per line)

```json
{
  "id": "d1",
  "group": "issuer-or-template",
  "lang": "de",
  "type": "invoice",
  "source": "own",
  "page_sizes": [{ "page": 1, "width": 595, "height": 842 }],
  "units": [{ "id": "u0", "text": "Summe", "page": 1, "box": [0.1, 0.8, 0.2, 0.82] }],
  "fields": [
    {
      "key": "total",
      "label": "Gesamtbetrag",
      "type": "currency",
      "value_unit_ids": ["u1"],
      "anchor_unit_ids": ["u0"]
    }
  ]
}
```

Boxes are page-relative. `group` decides every split. An absent field has empty
`value_unit_ids` (it trains the NULL choice). `anchor_unit_ids` are used to fit the relation head
and for the explicit/implicit diagnostic, never at inference.

## Commands (from the repository root, worker virtualenv active)

```sh
python -m eval.prism.make_synthetic --out /tmp/train.jsonl --groups 24 --prefix train --seed 1
python -m eval.prism.make_synthetic --out /tmp/test.jsonl --groups 10 --prefix test --seed 99
python -m eval.prism.benchmark --train /tmp/train.jsonl --test /tmp/test.jsonl \
  --out /tmp/bench.json --leave-key-out
python -m eval.prism.train --data /tmp/train.jsonl --out apps/worker/models/prism \
  --artifact-id my-ranker-1 --data-license "own documents" --commercial-use verified
```

`--encoder fixture` skips E5 for wiring tests. Such artifacts are refused unless
`DOCUVATE_PRISM_ALLOW_FIXTURES=1` and can never pass the release gate.

## Reading the numbers

- Synthetic pages test the wiring. They say nothing about quality on real documents.
- The `incumbent` arm is the shipped, pre-trained ranker with its own threshold. It is **not**
  fitted on `--train`, while the other arms are.
- A release claim needs a frozen, group-disjoint set of real documents with a known license that
  no arm was tuned on. None is part of this repository.
- `union-oracle` uses the answers and is an upper bound, not a method.
- Trained artifacts are written as `release.status = not_approved`. Activation in production
  needs `approved`, a verified license and an accept calibration.
- ARM64 is unmeasured. Run the same benchmark command on the target machine; the result records
  `machine`, `scoreSeconds` and `peakRssMiB`.
