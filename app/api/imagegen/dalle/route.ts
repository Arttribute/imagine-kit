import { NextResponse } from "next/server";
import { withOpenAI } from "@/lib/openai";

export const maxDuration = 120;

export const POST = withOpenAI(async (request, openai) => {
  const { input } = await request.json();
  if (typeof input !== "string" || !input.trim()) {
    return NextResponse.json({ error: "An image prompt is required" }, { status: 400 });
  }

  const response = await openai.images.generate({
    model: "gpt-image-2",
    prompt: input,
    size: "1024x1024",
    output_format: "jpeg",
    output_compression: 85,
  });
  const image = response.data?.[0]?.b64_json;
  if (!image) {
    return NextResponse.json({ error: "OpenAI returned no image" }, { status: 502 });
  }
  return NextResponse.json(`data:image/jpeg;base64,${image}`);
});
