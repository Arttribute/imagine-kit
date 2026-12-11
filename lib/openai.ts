import OpenAI from "openai";
import { NextResponse } from "next/server";
import { getSessionUserId, signInRequired } from "@/lib/configs/auth/session";

let client: OpenAI | undefined;

export function withOpenAI(
  handler: (request: Request, openai: OpenAI) => Promise<Response>
) {
  return async (request: Request) => {
    if (!(await getSessionUserId())) return signInRequired();

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "OpenAI is unavailable" }, { status: 503 });
    }

    client ??= new OpenAI({ apiKey });
    try {
      return await handler(request, client);
    } catch (error) {
      if (error instanceof OpenAI.APIError) {
        console.error("OpenAI request failed", error.status, error.code);
        return NextResponse.json(
          { error: "OpenAI request failed" },
          { status: error.status === 429 ? 429 : 502 }
        );
      }
      if (error instanceof SyntaxError) {
        return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
      }
      console.error("AI route failed", error instanceof Error ? error.name : "");
      return NextResponse.json({ error: "Could not process request" }, { status: 500 });
    }
  };
}
