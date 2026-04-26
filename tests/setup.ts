import "@testing-library/jest-dom/vitest";

// Ensure tests don't accidentally hit live APIs unless explicitly requested
// We delete it from process.env to force "template" mode in most tests
if (process.env.RUN_LIVE_EVALS !== "true") {
  delete process.env.GEMINI_API_KEY;
}

// Set a stable env for tests
Object.assign(process.env, { NODE_ENV: "test" });

const mockStorage = (() => {
  let store: Record<string, string> = {};
  return {
    getItem(key: string) {
      return store[key] || null;
    },
    setItem(key: string, value: string) {
      store[key] = value.toString();
    },
    removeItem(key: string) {
      delete store[key];
    },
    clear() {
      store = {};
    },
  };
})();

Object.defineProperty(window, "localStorage", {
  value: mockStorage,
});
