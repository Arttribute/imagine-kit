import dbConnect from "@/lib/dbConnect";
import App from "@/models/App";
import { getSessionUserId, signInRequired } from "@/lib/configs/auth/session";
import { publicOwnerFields, visibleWorlds } from "@/lib/worldAccess";
import { worldDetails } from "@/lib/worldDetails";
import { isObjectIdOrHexString } from "mongoose";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("appId");
  if (!isObjectIdOrHexString(id)) {
    return NextResponse.json({ error: "Invalid world ID" }, { status: 400 });
  }
  const userId = await getSessionUserId();
  try {
    await dbConnect();
    const app = await App.findOne({ _id: id, ...visibleWorlds(userId) })
      .populate("owner", publicOwnerFields);
    if (!app) return NextResponse.json({ error: "World not found" }, { status: 404 });
    return NextResponse.json(app);
  } catch {
    return NextResponse.json({ error: "Could not load world" }, { status: 503 });
  }
}

export async function PUT(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return signInRequired();

  const id = new URL(request.url).searchParams.get("appId");
  if (!isObjectIdOrHexString(id)) {
    return NextResponse.json({ error: "Invalid world ID" }, { status: 400 });
  }
  try {
    const { detailsToUpdate } = await request.json();
    const details = worldDetails.partial().safeParse(detailsToUpdate);
    if (!details.success) {
      return NextResponse.json({ error: "Invalid world details" }, { status: 400 });
    }
    await dbConnect();
    const updatedApp = await App.findOneAndUpdate(
      { _id: id, owner: userId },
      { $set: details.data },
      { new: true, runValidators: true }
    );
    if (!updatedApp) return NextResponse.json({ error: "World not found" }, { status: 404 });
    return NextResponse.json(updatedApp);
  } catch {
    return NextResponse.json({ error: "Could not update world" }, { status: 500 });
  }
}
