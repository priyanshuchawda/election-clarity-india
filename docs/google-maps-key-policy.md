# Google Maps Key Policy

_Last updated: 2026-04-29_

## Purpose

Election Clarity India uses Google Places only for optional navigation grounding
after an official election source has already supplied a destination. The key
must not be exposed to browsers, GitHub repository variables, logs, or static
client bundles.

## Ownership

| Responsibility             | Owner label            | Required action                                                       |
| -------------------------- | ---------------------- | --------------------------------------------------------------------- |
| Key restriction policy     | `security`             | Approve API restrictions and rotation changes before release.         |
| Google-service integration | `google-services`      | Verify Places remains navigation-only and source-backed.              |
| Deployment configuration   | `production-readiness` | Keep Cloud Run Secret Manager injection working in release workflows. |

## Required Production Configuration

| Setting                        | Required value                                                                                                                   |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Secret Manager secret          | `GOOGLE_MAPS_API_KEY` unless `GOOGLE_MAPS_API_KEY_SECRET_NAME` points at a different Secret Manager secret.                      |
| GitHub Actions raw key storage | Not allowed. Do not store the raw key in GitHub repository variables, GitHub repository secrets, workflow YAML, or `.env` files. |
| GitHub Actions variable        | `GOOGLE_MAPS_API_KEY_SECRET_NAME`, containing only the Secret Manager secret name.                                               |
| Cloud Run env var              | `GOOGLE_MAPS_API_KEY`, injected with `--update-secrets` from Secret Manager.                                                     |
| Public client env vars         | None. There must be no `NEXT_PUBLIC_GOOGLE_MAPS_*` value for this server-side Places key.                                        |

## Google Cloud API Restrictions

The production key must be API-restricted to:

- Places API (New)

The production key must not allow:

- Maps JavaScript API
- Geocoding API
- Directions API
- Distance Matrix API
- unrestricted "all Google APIs" access

## Application Restrictions

The required production application restriction is a server-side IP address
restriction for the Cloud Run egress path.

Allowed callers:

- the production Cloud Run service `election-clarity-india`
- the staging Cloud Run service only when a separate staging key is used

Allowed origins:

- `PUBLIC_ORIGIN`
- the Cloud Run service URL for the active deployment

Required infrastructure note: Cloud Run needs stable outbound egress through
Serverless VPC Access plus Cloud NAT or another approved static-egress path
before an IP-restricted key can be enforced. If that static egress path is not
available, the Maps/Places key must remain disabled for release rather than
falling back to a browser-exposed or broadly unrestricted key.

## Rotation Process

1. Create a replacement API key with the same API and application restrictions.
2. Store the replacement value as a new Secret Manager version for
   `GOOGLE_MAPS_API_KEY`.
3. Run the manual release workflow so Cloud Run receives the latest secret
   version through `--update-secrets`.
4. Run the Cloud Run smoke check and confirm Places grounding degrades safely or
   returns navigation metadata only for official-source-backed destinations.
5. Disable the previous key after the new deployment is verified.
6. Record the rotation date in the release notes or operations log.

Routine rotation cadence: every 90 days, immediately after suspected exposure,
and before expanding Places usage beyond the documented navigation-only scope.

## Failure Policy

Deployment configuration must fail before deploy when
`GOOGLE_MAPS_API_KEY_SECRET_NAME` is missing. Runtime behavior must degrade to
`not_configured` or `unavailable` Places grounding rather than guessing polling
locations or exposing key material.
