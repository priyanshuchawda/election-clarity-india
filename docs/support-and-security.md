# Support and Security

## Current support posture

This project is currently maintained through the repository workflow:

- issues for bugs or feature requests
- issue-linked PRs for changes
- release/readiness review through the documented confidence checklist

## Security reporting

If a security issue is discovered, open a private reporting path with the
maintainer rather than posting exploit details in a public issue immediately.

## Current public-surface notes

- the assistant API is public
- the assistant route now applies:
  - bounded JSON parsing
  - request-size limits
  - distributed rate limiting in production with local/dev memory fallback
  - optional origin allowlisting
- refusal and myth-check behavior are covered by smoke checks, evals, and
  baseline tests
