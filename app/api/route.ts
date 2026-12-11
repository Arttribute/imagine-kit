import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json({
    name: "Imagine Kit API",
    status: "ok",
    auth: "/api/auth/providers",
  });
}
