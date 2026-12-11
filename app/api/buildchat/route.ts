// app/api/buildchat/route.ts
import dbConnect from "@/lib/dbConnect";
import BuildChatInteraction from "@/models/BuildChatInteraction";
import { NextResponse } from "next/server";
import { getSessionUserId, signInRequired } from "@/lib/configs/auth/session";
import { canEditWorlds } from "@/lib/worldAccess";

export const revalidate = 0;
/**
 * GET /api/buildchat - Get app user interactions
 */
export async function GET(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return signInRequired();

  const { searchParams } = new URL(request.url);
  const app_id = searchParams.get("appId");
  try {
    await dbConnect();
    if (!(await canEditWorlds([app_id], userId))) {
      return NextResponse.json({ error: "World not found" }, { status: 404 });
    }
    const interactions = await BuildChatInteraction.find({
      app_id,
      owner: userId,
    }).sort({ createdAt: 1 });
    return NextResponse.json(interactions, { status: 200 });
  } catch (error: any) {
    console.error("Error fetching interactions:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

/**
 * POST /api/buildchat - Create build chat interaction
 */
export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return signInRequired();

  try {
    await dbConnect();
    const { interactionData } = await request.json();
    if (!interactionData?.app_id) {
      return NextResponse.json(
        { error: "App ID is required" },
        { status: 400 }
      );
    }
    if (!(await canEditWorlds([interactionData.app_id], userId))) {
      return NextResponse.json({ error: "World not found" }, { status: 404 });
    }
    const interaction = new BuildChatInteraction({ ...interactionData, owner: userId });
    await interaction.save();
    return NextResponse.json(interaction, { status: 201 });
  } catch (error: any) {
    console.error("Error creating interaction:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
