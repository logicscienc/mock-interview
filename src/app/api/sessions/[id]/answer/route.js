import { NextResponse } from "next/server";
import { answerSchema } from "@/lib/validation";
import { saveAnswer } from "@/lib/sessionService";
import { errorResponse } from "@/lib/apiError";

export async function POST(request, { params }) {
  const { id } = await params;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = answerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0].message },
      { status: 400 }
    );
  }

  try {
    const result = await saveAnswer(
      id,
      parsed.data.questionId,
      parsed.data.transcript
    );
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return errorResponse(error, "POST answer");
  }
}