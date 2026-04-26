# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in this project, please report it responsibly.

**Do NOT open a public GitHub issue for security vulnerabilities.**

Instead, please email: **priyanshuchawda20@gmail.com**

### What to include

- Description of the vulnerability
- Steps to reproduce
- Potential impact
- Suggested fix (if any)

### Response timeline

- **Acknowledgment**: Within 48 hours
- **Initial assessment**: Within 1 week
- **Fix or mitigation**: Depending on severity, within 2-4 weeks

## Supported Versions

| Version | Supported |
|---------|-----------|
| latest  | ✅        |
| < latest | ❌       |

## Security Measures

This project implements the following security practices:

- **No secrets in source**: API keys are managed via environment variables and cloud secret managers
- **Dependency auditing**: `pnpm audit --prod` runs in CI on every PR
- **CodeQL scanning**: Automated static analysis for JavaScript/TypeScript vulnerabilities
- **Dependabot**: Automated dependency update PRs for known vulnerabilities
- **Input validation**: API endpoints validate request payloads
- **CORS**: Origin-based request validation
- **Rate limiting**: Abuse protection on public API endpoints

## Disclosure Policy

We follow responsible disclosure practices. Security researchers who report vulnerabilities in good faith will be credited (with permission) when fixes are released.
