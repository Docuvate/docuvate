# Prism integration: state on 2026-12-22

Done: profiles and switching (API, worker, admin page, review suggestions), trainer, benchmark
CLI, parity tests against the research feature code. Design: `docs/adr/025-ml-pipeline-profiles.md`.

Open, in order:

0. The hosted edition's model arena (docuvate-ee) measures models on confirmed values. It informs
   the release decision; it does not replace the validation set below.
1. Fresh group-disjoint validation data with a verified licence; train and run `benchmark.py`.
2. Measure ARM64 and a 2 vCPU / 4 GiB host.
3. Release decision for an artifact (licence, approval, calibration), then activation.
4. Browser switching test in `e2e/` with a fixture artifact (it was run by hand, not in CI).
5. Dart SDK: the committed generated code lags the API; regenerate with a Dart toolchain.
6. English texts for the admin page (web-next ships German only).
