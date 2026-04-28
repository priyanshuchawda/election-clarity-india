import { NextResponse } from "next/server";

import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";

export const dynamic = "force-dynamic";

export async function GET() {
  getValidatedRuntimeEnvironment();

  return NextResponse.json({
    status: "ok",
  });
}
