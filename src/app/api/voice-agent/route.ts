import { NextResponse } from "next/server";
import { getGeminiReceptionistReply, GeminiMessage } from "@/lib/gemini";

type VoiceAgentRequest = {
  message?: string;
  history?: GeminiMessage[];
};

export async function POST(request: Request) {
  console.log("Voice agent API called");

  try {
    let body: VoiceAgentRequest;

    try {
      body = (await request.json()) as VoiceAgentRequest;
      console.log("Voice agent request body:", body);
    } catch (err) {
      console.error("Invalid JSON body:", err);

      return NextResponse.json(
        {
          error: "Invalid request JSON body",
          details: err instanceof Error ? err.message : "Unknown JSON error",
        },
        { status: 400 },
      );
    }

    if (!body.message || body.message.trim().length === 0) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 },
      );
    }

    const reply = await getGeminiReceptionistReply(
      body.message,
      body.history || [],
    );

    console.log("Voice agent reply:", reply);

    return NextResponse.json({ reply });
  } catch (error) {
    console.error("Voice agent API error:", error);

    return NextResponse.json(
      {
        error: "Failed to generate voice agent reply",
        details: error instanceof Error ? error.message : "Unknown error",
        stack:
          process.env.NODE_ENV === "development" && error instanceof Error
            ? error.stack
            : undefined,
      },
      { status: 500 },
    );
  }
}