import dbConnect from "@/lib/dbConnect";
import App from "@/models/App";
import { getSessionUserId, signInRequired } from "@/lib/configs/auth/session";
import { publicOwnerFields, visibleWorlds } from "@/lib/worldAccess";
import { worldDetails } from "@/lib/worldDetails";
import { isObjectIdOrHexString } from "mongoose";
import { NextResponse } from "next/server";

export async function GET() {
  const userId = await getSessionUserId();
  try {
    await dbConnect();
    const apps = await App.find(visibleWorlds(userId))
      .populate("owner", publicOwnerFields)
      .sort({ createdAt: -1 });
    return NextResponse.json(apps);
  } catch {
    return NextResponse.json({ error: "Could not load worlds" }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return signInRequired();

  try {
    const details = worldDetails.pick({ name: true, description: true, banner_url: true })
      .safeParse(await request.json());
    if (!details.success) {
      return NextResponse.json({ error: "Invalid world details" }, { status: 400 });
    }
    await dbConnect();
    const app = await App.create({ ...details.data, owner: userId });
    return NextResponse.json(app, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not create world" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return signInRequired();

  const id = new URL(request.url).searchParams.get("id");
  if (!isObjectIdOrHexString(id)) {
    return NextResponse.json({ error: "Invalid world ID" }, { status: 400 });
  }
  try {
    const details = worldDetails.partial().safeParse(await request.json());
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

export async function DELETE(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return signInRequired();

  const id = new URL(request.url).searchParams.get("id");
  if (!isObjectIdOrHexString(id)) {
    return NextResponse.json({ error: "Invalid world ID" }, { status: 400 });
  }
  try {
    await dbConnect();
    const deletedApp = await App.findOneAndDelete({ _id: id, owner: userId });
    if (!deletedApp) return NextResponse.json({ error: "World not found" }, { status: 404 });
    return NextResponse.json({ message: "App deleted successfully" });
  } catch {
    return NextResponse.json({ error: "Could not delete world" }, { status: 500 });
  }
}
