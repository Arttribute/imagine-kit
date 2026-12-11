import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "./authOptions";

export async function getSessionUserId() {
  const session = await getServerSession(authOptions);
  return typeof session?.user?.id === "string" ? session.user.id : null;
}

export function signInRequired() {
  return NextResponse.json({ error: "Sign in to continue" }, { status: 401 });
}
