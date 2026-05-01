import {
  buildGeminiModelPolicyChain,
  classifyGeminiFailureKind,
  resolveGeminiFailureAction,
  resolveGeminiFailureTransition,
  resolveGeminiModelPolicy,
} from "@assistant-runtime/gemini-model-policy";

describe("Gemini model policy", () => {
  it("classifies not-found, transient, terminal, and unknown failures", () => {
    expect(classifyGeminiFailureKind(Object.assign(new Error("not found"), { status: 404 }))).toBe(
      "not_found",
    );
    expect(
      classifyGeminiFailureKind(Object.assign(new Error("unavailable"), { status: 503 })),
    ).toBe("transient");
    expect(
      classifyGeminiFailureKind(Object.assign(new Error("unauthorized"), { status: 401 })),
    ).toBe("terminal");
    expect(classifyGeminiFailureKind(new Error("unexpected shape"))).toBe("unknown");
  });

  it("keeps fallback actions and health transitions stable for the model chain", () => {
    const chain = buildGeminiModelPolicyChain(["primary", "secondary"]);
    const primaryPolicy = resolveGeminiModelPolicy(chain, "primary");
    const secondaryPolicy = resolveGeminiModelPolicy(chain, "secondary");

    expect(resolveGeminiFailureAction(primaryPolicy, "transient")).toBe("silent");
    expect(resolveGeminiFailureTransition(primaryPolicy, "transient")).toBe("sticky_retry");
    expect(resolveGeminiFailureAction(primaryPolicy, "unknown")).toBe("stop");
    expect(resolveGeminiFailureTransition(secondaryPolicy, "not_found")).toBe("terminal");
  });
});
