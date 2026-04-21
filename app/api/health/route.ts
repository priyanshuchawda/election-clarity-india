import { NextResponse } from "next/server";

import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";

export async function GET() {
  const runtimeEnvironment = getValidatedRuntimeEnvironment();

  return NextResponse.json({
    status: "ok",
    appEnv: runtimeEnvironment.appEnv,
    hasGeminiKey: Boolean(runtimeEnvironment.geminiApiKey),
    hasFirebaseWebConfig: Boolean(
      runtimeEnvironment.firebaseWebConfig.projectId,
    ),
  });
}

