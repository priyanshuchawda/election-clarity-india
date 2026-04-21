# Firebase App Hosting Setup

This project is prepared for Firebase App Hosting, but final deployment still
requires Firebase authentication and a target Firebase project.

## Why this setup

- Firebase App Hosting is the recommended Firebase path for full-stack Next.js
  apps.
- App Hosting supports `pnpm` and Next.js build adapters.
- `apphosting.yaml` is included so runtime sizing and secret mapping live in the repo.

## Repo-side configuration already prepared

- `apphosting.yaml`
- Node engine range in `package.json`
- local `.env.example` for development
- production secret mapping for `GEMINI_API_KEY`

## Current production assumptions

- app runtime: Next.js on Firebase App Hosting
- package manager: `pnpm`
- secret source: Cloud Secret Manager through App Hosting
- initial region and backend name: choose during Firebase console/App Hosting setup

## Required manual prerequisites

1. Have a Firebase project on the Blaze plan.
2. Authenticate Firebase CLI.
3. Attach this repository/app to the target Firebase project.
4. Create the `GEMINI_API_KEY` secret in the Firebase/App Hosting environment.

## Recommended setup path

The recommended App Hosting flow is console-first with GitHub integration.

### Option A: Firebase console + GitHub

1. Open Firebase Console.
2. Go to `Hosting & Serverless > App Hosting`.
3. Create a backend.
4. Connect this GitHub repository.
5. Set the root directory to the repository root.
6. Set the live branch to `main`.
7. Add the `GEMINI_API_KEY` secret/environment in the backend settings.
8. Trigger the first rollout.

### Option B: CLI-assisted local initialization

If `firebase` is not installed globally, use:

```bash
pnpm dlx firebase-tools login
pnpm dlx firebase-tools use --add
pnpm dlx firebase-tools init apphosting
```

Use the existing `apphosting.yaml` in this repository as the baseline config
instead of accepting a conflicting generated file blindly.

## Secret handling

Local development:

- keep the real key only in `.env`
- do not commit `.env`

Production:

- store `GEMINI_API_KEY` as an App Hosting / Secret Manager secret
- let `apphosting.yaml` map the secret to the runtime environment

## Verification checklist

After Firebase auth/project setup is available, verify:

1. backend creation succeeds
2. initial rollout succeeds
3. deployed app loads successfully
4. `/api/assistant` works in the hosted environment
5. Gemini live path returns `usedLiveModel: true`
6. secret is not committed and is injected only at runtime/build as intended

## Current blocker

The current environment did not have an authenticated Firebase CLI session.
`pnpm dlx firebase-tools login:list` returned:

```text
No authorized accounts, run "firebase login"
```

That means the remaining deployment verification step cannot be completed until
an account is authorized and the target Firebase project is selected.
