// app/api/uicomponents/route.ts
import dbConnect from "@/lib/dbConnect";
import UIComponent from "@/models/UIComponent";
import { NextResponse } from "next/server";
import { getSessionUserId, signInRequired } from "@/lib/configs/auth/session";
import { canEditWorlds, canReadWorld } from "@/lib/worldAccess";

/**
 * GET /api/uicomponents - Get all UI components
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const app_id = searchParams.get("appId");
  try {
    await dbConnect();
    if (!(await canReadWorld(app_id))) {
      return NextResponse.json({ error: "World not found" }, { status: 404 });
    }
    const uiComponents = await UIComponent.find({ app_id }).sort({
      createdAt: -1,
    });
    return NextResponse.json(uiComponents, { status: 200 });
  } catch (error: any) {
    console.error("Error fetching UI components:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

/**
 * POST /api/uicomponents - Create a new UI component
 */
export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return signInRequired();

  try {
    await dbConnect();
    const { uiComponents } = await request.json(); // Destructure uiComponents array from request

    if (!uiComponents || !Array.isArray(uiComponents)) {
      return new NextResponse("Invalid UI components data", { status: 400 });
    }

    if (!(await canEditWorlds(uiComponents.map((row) => row?.app_id), userId))) {
      return NextResponse.json({ error: "World not found" }, { status: 404 });
    }

    const savedComponents = await Promise.all(
      uiComponents.map(async (component) => {
        const { component_id, type, label, position, app_id } = component;

        return UIComponent.findOneAndUpdate(
          { component_id, app_id },
          { component_id, type, label, position, app_id }, // Include type and label
          { upsert: true, new: true, runValidators: true }
        );
      })
    );

    return new NextResponse(JSON.stringify(savedComponents), { status: 200 });
  } catch (error: any) {
    console.error("Error creating UI component:", error.message);
    return new NextResponse(error.message, { status: 500 });
  }
}

/**
 * DELETE /api/uicomponents/:id - Delete a UI component by ID
 */
export async function DELETE(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return signInRequired();

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json(
      { error: "UI Component ID is required" },
      { status: 400 }
    );
  }

  try {
    await dbConnect();
    const item = await UIComponent.findById(id).select("app_id");
    if (!item || !(await canEditWorlds([item.app_id.toString()], userId))) {
      return NextResponse.json({ error: "World not found" }, { status: 404 });
    }
    const deletedUIComponent = await UIComponent.findOneAndDelete({ _id: id, app_id: item.app_id });

    if (!deletedUIComponent) {
      return NextResponse.json(
        { error: "UI Component not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { message: "UI Component deleted successfully" },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error deleting UI component:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
