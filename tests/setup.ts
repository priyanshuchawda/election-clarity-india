import "@testing-library/jest-dom/vitest";

// Ensure tests don't accidentally hit live APIs unless explicitly requested
// We delete it from process.env to force "template" mode in most tests
delete process.env.GEMINI_API_KEY;

// Set a stable env for tests
process.env.NODE_ENV = "test";
