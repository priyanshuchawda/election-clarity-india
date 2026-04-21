import { NextResponse } from "next/server";

import { buildAssistantReply } from "@/lib/ai/assistant";
import { parseAssistantRequest } from "@/lib/ai/schemas";

export async function POST(request: Request) {
  try {
    const payload = parseAssistantRequest(await request.json());
    const response = await buildAssistantReply(payload.question);

    return NextResponse.json(response);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Unable to process request.",
      },
      { status: 400 },
    );
  }
}

