import "@testing-library/jest-dom/vitest";

// Ensure tests don't accidentally hit live APIs unless explicitly requested
// We delete it from process.env to force "template" mode in most tests
if (process.env.RUN_LIVE_EVALS !== "true") {
  delete process.env.GEMINI_API_KEY;
}

// Set a stable env for tests
Object.assign(process.env, { NODE_ENV: "test" });
