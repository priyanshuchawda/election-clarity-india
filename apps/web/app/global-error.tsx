"use client";

import { useEffect } from "react";

/**
 * Next.js global error boundary. Catches errors in the root layout itself,
 * which the regular error.tsx cannot handle. Must include its own <html>/<body>
 * since the root layout may have failed.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global app error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          padding: 0,
          fontFamily: "system-ui, -apple-system, sans-serif",
          backgroundColor: "#f8f3e8",
          color: "#1b2430",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "100vh",
        }}
      >
        <main
          id="global-error"
          role="alert"
          aria-live="assertive"
          style={{
            maxWidth: "32rem",
            width: "100%",
            margin: "0 auto",
            padding: "2rem",
          }}
        >
          <div
            style={{
              borderRadius: "1.5rem",
              border: "1px solid rgba(27, 36, 48, 0.1)",
              backgroundColor: "rgba(255, 253, 247, 0.95)",
              padding: "2rem",
              boxShadow: "0 20px 80px -40px rgba(10, 35, 66, 0.45)",
            }}
          >
            <h1
              style={{
                fontSize: "1.5rem",
                fontWeight: 600,
                marginBottom: "0.75rem",
              }}
            >
              Application Error
            </h1>
            <p
              style={{
                fontSize: "0.875rem",
                lineHeight: "1.75",
                color: "#5b6470",
                marginBottom: "1.5rem",
              }}
            >
              A critical error occurred. The application could not recover automatically. You can
              try reloading the page.
            </p>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={reset}
                style={{
                  padding: "0.625rem 1.25rem",
                  fontSize: "0.875rem",
                  fontWeight: 500,
                  borderRadius: "0.5rem",
                  border: "1px solid rgba(27, 36, 48, 0.1)",
                  backgroundColor: "#f8f3e8",
                  color: "#1b2430",
                  cursor: "pointer",
                }}
              >
                Try again
              </button>
              <a
                href="/"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  padding: "0.625rem 1.25rem",
                  fontSize: "0.875rem",
                  fontWeight: 500,
                  borderRadius: "0.5rem",
                  backgroundColor: "#0e7490",
                  color: "#f7fbfd",
                  textDecoration: "none",
                  cursor: "pointer",
                }}
              >
                Go to home page
              </a>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
