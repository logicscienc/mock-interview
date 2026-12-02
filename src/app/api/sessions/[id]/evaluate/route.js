import { NextResponse } from "next/server";
import { evaluateSession } from "@/lib/evaluation/evaluate";
import { errorResponse } from "@/lib/apiError";

export const maxDuration = 60; // evaluation can take a while

export async function POST(request, { params }) {
  const { id } = await params;

  try {
    const result = await evaluateSession(id);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return errorResponse(error, "POST evaluate");
  }
}