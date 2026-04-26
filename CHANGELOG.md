# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Added comprehensive local `.agents/skills` reference system.
- Initial project structure with `apps/web` and `packages/*`.
- Configured ESLint with strict TypeScript rules.
- Set up tests with `vitest` covering unit, e2e, and integration points.

### Changed

- Standardized Gemini API configurations to rely strictly on official `@google/genai` Enums.
- Changed Gemini rate limits and cost trackers to use Upstash Redis Lua scripts for performance.
- Fixed `any` type casting issues in security rate limit checking logic.

### Security

- Verified strict requirement for `APP_CHECK_REQUIRED` and corresponding App Check variables in production.
- Validated Operator Authentication requirements in the API route.
