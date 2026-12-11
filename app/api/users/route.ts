import dbConnect from "@/lib/dbConnect";
import User from "@/models/User";
import { getSessionUserId, signInRequired } from "@/lib/configs/auth/session";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    await dbConnect();
    return NextResponse.json(await User.find().select("-email").sort({ createdAt: -1 }));
  } catch {
    return NextResponse.json({ error: "Could not load users" }, { status: 503 });
  }
}

export async function POST() {
  const userId = await getSessionUserId();
  if (!userId) return signInRequired();

  try {
    await dbConnect();
    const user = await User.findById(userId);
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
    return NextResponse.json(user);
  } catch {
    return NextResponse.json({ error: "Could not load user" }, { status: 503 });
  }
}
