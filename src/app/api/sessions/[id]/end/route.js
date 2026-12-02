import { NextResponse } from "next/server";
import { endSession } from "@/lib/sessionService";
import { errorResponse } from "@/lib/apiError";

export async function POST(request, { params }) {
  const { id } = await params;

  try {
    const result = await endSession(id);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return errorResponse(error, "POST end");
  }
}