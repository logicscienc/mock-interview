import { NextResponse } from "next/server";
import { skipSchema } from "@/lib/validation";
import { skipQuestion } from "@/lib/sessionService";
import { errorResponse } from "@/lib/apiError";

export async function POST(request, { params }) {
  const { id } = await params;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = skipSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "questionId is required" }, { status: 400 });
  }

  try {
    const result = await skipQuestion(id, parsed.data.questionId);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return errorResponse(error, "POST skip");
  }
}