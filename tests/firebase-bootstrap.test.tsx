import { render, waitFor } from "@testing-library/react";
import { vi } from "vitest";

const initializeFirebaseAnalytics = vi.fn().mockResolvedValue(null);

vi.mock("@/lib/firebase/client", () => ({
  initializeFirebaseAnalytics,
}));

describe("FirebaseBootstrap", () => {
  it("initializes analytics on mount", async () => {
    const { FirebaseBootstrap } = await import("@/components/firebase/firebase-bootstrap");

    render(<FirebaseBootstrap />);

    await waitFor(() => {
      expect(initializeFirebaseAnalytics).toHaveBeenCalledTimes(1);
    });
  });
});
