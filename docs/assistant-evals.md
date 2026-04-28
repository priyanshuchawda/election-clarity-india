# Assistant Evals

This project now includes a small eval-style regression suite for assistant
behavior. The goal is not to imitate the full breadth of `gemini-cli` evals,
but to adopt the same mindset:

- behavior should be checked by corpus, not memory
- safety should have adversarial examples
- structured-output expectations should be asserted directly

## Command

```bash
pnpm test:evals
```

Run live-model evals (used by nightly workflow):

```bash
pnpm test:evals:live
```

Run the direct Gemini connectivity smoke intentionally:

```bash
pnpm test:gemini:live
```

## Behavior baselines

For the highest-risk stable assistant envelopes, use:

```bash
pnpm test:behavior
```

To intentionally rewrite committed baselines:

```bash
pnpm test:behavior:update-baselines
```

Current baseline files live in:

- `tests/behavior-baselines/`

## Current coverage

- `guide`
- `timeline`
- `candidate_record`
- `myth_check`
- `scenario`
- `refusal`

## What each eval checks

- expected assistant mode
- expected runtime source
- expected citation labels
- required phrasing that proves the answer shape
- anchor coverage threshold to catch significant response drift
- forbidden phrasing for refusal/adversarial cases

## When to add cases

Add or update evals when:

- prompt routing logic changes
- safety policy changes
- official-source-backed answer templates change
- Gemini runtime fallback behavior changes in a way that affects output shape
- configured Gemini model chain changes

## Current limitation

These evals validate the app's deterministic assistant behavior and refusal
patterns. They do not replace live-model quality review or broader
production-traffic observation.

Nightly live evals run in GitHub Actions via `.github/workflows/evals-nightly.yml`
and fail when baseline anchor coverage drops below per-case thresholds.
