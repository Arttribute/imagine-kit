// app/api/edges/route.ts
import dbConnect from "@/lib/dbConnect";
import Edge from "@/models/Edge";
import { NextResponse } from "next/server";
import { getSessionUserId, signInRequired } from "@/lib/configs/auth/session";
import { canEditWorlds, canReadWorld } from "@/lib/worldAccess";

/**
 * GET /api/edges - Get all edges
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const app_id = searchParams.get("appId");
  try {
    await dbConnect();
    if (!(await canReadWorld(app_id))) {
      return NextResponse.json({ error: "World not found" }, { status: 404 });
    }
    const edges = await Edge.find({ app_id }).sort({ createdAt: -1 });
    return NextResponse.json(edges, { status: 200 });
  } catch (error: any) {
    console.error("Error fetching edges:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

/**
 * POST /api/edges - Create a new edge
 */
export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return signInRequired();

  try {
    await dbConnect();
    const { edges } = await request.json(); // Destructure edges array from request

    if (!edges || !Array.isArray(edges)) {
      return new NextResponse("Invalid edges data", { status: 400 });
    }

    if (!(await canEditWorlds(edges.map((row) => row?.app_id), userId))) {
      return NextResponse.json({ error: "World not found" }, { status: 404 });
    }

    const savedEdges = await Promise.all(
      edges.map(async (edgeData) => {
        const { source, target, sourceHandle, targetHandle, app_id, color } =
          edgeData;

        // // Validate and save each edge
        // if (!source || !target || !sourceHandle || !targetHandle || !app_id) {
        //   const missingFields = Object.entries(edgeData);
        //   throw new Error("Missing required edge fields." + missingFields);
        // }

        return Edge.findOneAndUpdate(
          { source, target, sourceHandle, targetHandle, color, app_id },
          { source, target, sourceHandle, targetHandle, color, app_id },
          { upsert: true, new: true, runValidators: true }
        );
      })
    );

    return new NextResponse(JSON.stringify(savedEdges), { status: 200 });
  } catch (error: any) {
    console.error("Error creating edges:", error.message);
    return new NextResponse(error.message, { status: 500 });
  }
}

/**
 * DELETE /api/edges/:id - Delete an edge by ID
 */
export async function DELETE(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return signInRequired();

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "Edge ID is required" }, { status: 400 });
  }

  try {
    await dbConnect();
    const item = await Edge.findById(id).select("app_id");
    if (!item || !(await canEditWorlds([item.app_id.toString()], userId))) {
      return NextResponse.json({ error: "World not found" }, { status: 404 });
    }
    const deletedEdge = await Edge.findOneAndDelete({ _id: id, app_id: item.app_id });

    if (!deletedEdge) {
      return NextResponse.json({ error: "Edge not found" }, { status: 404 });
    }

    return NextResponse.json(
      { message: "Edge deleted successfully" },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error deleting edge:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
